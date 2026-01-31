import { Component, OnInit, ViewChild, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminService } from '../../../core/services/admin.service';
import { ActivatedRoute } from '@angular/router';
import { StudentFormComponent } from '../../../shared/components/student-form/student-form.component';
import { Subject, Subscription } from 'rxjs';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';

@Component({
  selector: 'app-student-management',
  standalone: true,
  imports: [CommonModule, FormsModule, StudentFormComponent],
  templateUrl: './student-management.component.html',
  styleUrls: ['./student-management.component.css']
})
export class StudentManagementComponent implements OnInit, OnDestroy {
  @ViewChild('studentFormModal') studentFormModal!: StudentFormComponent;

  students: any[] = [];
  // filteredStudents is now just a reference to students for template compatibility, 
  // or we can remove it if we update template. Let's keep it sync for now.
  filteredStudents: any[] = [];
  classes: any[] = [];
  loading = true;
  showBulkUpdateModal = false;
  searchText = '';
  filterClass = '';
  filterDepartment = '';
  filterYear = '';
  filterSemester = '';
  selectedStudents: Set<string> = new Set();
  selectAll = false;

  bulkUpdateForm = {
    year: 1,
    semester: 1
  };

  private searchSubject = new Subject<string>();
  private searchSubscription!: Subscription;

  constructor(private adminService: AdminService) { }

  ngOnInit(): void {
    // Debounce search
    this.searchSubscription = this.searchSubject.pipe(
      debounceTime(500),
      distinctUntilChanged()
    ).subscribe(() => {
      this.loadData();
    });

    this.loadClasses();
    this.loadData();
  }

  ngOnDestroy(): void {
    if (this.searchSubscription) {
      this.searchSubscription.unsubscribe();
    }
  }

  onSearch(): void {
    this.searchSubject.next(this.searchText);
  }

  loadClasses(): void {
    this.adminService.getAllClasses().subscribe({
      next: (classes) => {
        this.classes = classes.classes || [];
      }
    });
  }

  loadData(): void {
    this.loading = true;

    const params: any = {};
    if (this.searchText) params.search = this.searchText;
    if (this.filterClass) params.classId = this.filterClass;
    if (this.filterDepartment) params.department = this.filterDepartment;
    if (this.filterYear) params.year = this.filterYear;
    if (this.filterSemester) params.semester = this.filterSemester;

    this.adminService.getAllStudents(params).subscribe({
      next: (response) => {
        this.students = response.students || [];
        this.filteredStudents = this.students; // Sync for template
        this.loading = false;

        // Reset selection if data changes significantly? 
        // For now, keep selection logic simple (might select invisible items if we don't clear).
        // It's safer to clear selection on filter change to avoid acting on unseen data.
        this.selectedStudents.clear();
        this.selectAll = false;
      },
      error: (err) => {
        console.error('Error loading students', err);
        this.loading = false;
      }
    });
  }

  // Renamed to match the fact that it triggers a reload now
  applyFilters(): void {
    this.loadData();
  }

  getDepartments(): any[] {
    const departmentsMap = new Map();
    this.classes.forEach(c => {
      if (c.department && c.department._id) {
        if (!departmentsMap.has(c.department._id)) {
          departmentsMap.set(c.department._id, {
            _id: c.department._id,
            name: c.department.name
          });
        }
      }
    });

    return Array.from(departmentsMap.values());
  }

  toggleSelectAll(): void {
    this.selectAll = !this.selectAll;
    if (this.selectAll) {
      this.filteredStudents.forEach(s => this.selectedStudents.add(s._id));
    } else {
      this.selectedStudents.clear();
    }
  }

  toggleSelection(studentId: string): void {
    if (this.selectedStudents.has(studentId)) {
      this.selectedStudents.delete(studentId);
    } else {
      this.selectedStudents.add(studentId);
    }
    this.selectAll = this.selectedStudents.size === this.filteredStudents.length;
  }

  isSelected(studentId: string): boolean {
    return this.selectedStudents.has(studentId);
  }

  deleteSelected(): void {
    if (this.selectedStudents.size === 0) {
      alert('Please select students to delete');
      return;
    }

    if (confirm(`Delete ${this.selectedStudents.size} selected student(s)?`)) {
      let deletedCount = 0;
      const totalToDelete = this.selectedStudents.size;

      Array.from(this.selectedStudents).forEach(id => {
        this.adminService.deleteStudent(id).subscribe({
          next: () => {
            deletedCount++;
            if (deletedCount === totalToDelete) {
              this.selectedStudents.clear();
              this.selectAll = false;
              this.loadData();
            }
          },
          error: (err) => {
            console.error(err);
            deletedCount++;
            if (deletedCount === totalToDelete) {
              this.selectedStudents.clear();
              this.selectAll = false;
              this.loadData();
            }
          }
        });
      });
    }
  }

  openBulkUpdateModal(): void {
    if (this.selectedStudents.size === 0) {
      alert('Please select students to update');
      return;
    }
    this.showBulkUpdateModal = true;
  }

  bulkUpdateSemester(): void {
    let updatedCount = 0;
    const totalToUpdate = this.selectedStudents.size;

    Array.from(this.selectedStudents).forEach(id => {
      this.adminService.updateStudent(id, {
        year: this.bulkUpdateForm.year,
        semester: this.bulkUpdateForm.semester
      }).subscribe({
        next: () => {
          updatedCount++;
          if (updatedCount === totalToUpdate) {
            this.showBulkUpdateModal = false;
            this.selectedStudents.clear();
            this.selectAll = false;
            this.loadData();
            alert('Students updated successfully!');
          }
        },
        error: (err) => {
          console.error(err);
          updatedCount++;
          if (updatedCount === totalToUpdate) {
            alert('Some students could not be updated');
          }
        }
      });
    });
  }

  openAddModal(): void {
    // this.isEdit = false;
    // this.resetForm();
    // this.showModal = true;
    this.studentFormModal.open();
  }

  openEditModal(student: any): void {
    // this.isEdit = true;
    // this.currentStudentId = student._id;
    // ...
    // this.showModal = true;
    this.studentFormModal.open(student);
  }

  // resetForm removed

  // saveStudent removed

  deleteStudent(id: string): void {
    if (confirm('Are you sure you want to delete this student?')) {
      this.adminService.deleteStudent(id).subscribe({
        next: () => this.loadData(),
        error: (err) => console.error(err)
      });
    }
  }
}
