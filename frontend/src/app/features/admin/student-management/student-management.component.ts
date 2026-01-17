import { Component, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminService } from '../../../core/services/admin.service';
import { ActivatedRoute } from '@angular/router';
import { StudentFormComponent } from '../../../shared/components/student-form/student-form.component';

@Component({
  selector: 'app-student-management',
  standalone: true,
  imports: [CommonModule, FormsModule, StudentFormComponent],
  templateUrl: './student-management.component.html',
  styleUrls: ['./student-management.component.css']
})
export class StudentManagementComponent implements OnInit {
  @ViewChild('studentFormModal') studentFormModal!: StudentFormComponent;

  students: any[] = [];
  filteredStudents: any[] = [];
  classes: any[] = [];
  loading = true;
  // showModal = false; // Moved to child
  showBulkUpdateModal = false;
  // isEdit = false; // Moved to child
  // currentStudentId = ''; // Moved to child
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

  // studentForm removed

  constructor(private adminService: AdminService) { }

  ngOnInit(): void {
    this.loadData();
  }

  loadData(): void {
    this.loading = true;
    let studentsLoaded = false;
    let classesLoaded = false;

    this.adminService.getAllStudents().subscribe({
      next: (students) => {
        this.students = students.students || [];
        this.filteredStudents = [...this.students];
        studentsLoaded = true;
        if (classesLoaded) {
          this.loading = false;
          this.applyFilters();
        }
      }
    });

    this.adminService.getAllClasses().subscribe({
      next: (classes) => {
        this.classes = classes.classes || [];
        classesLoaded = true;
        if (studentsLoaded) {
          this.loading = false;
          this.applyFilters();
        }
      }
    });
  }

  applyFilters(): void {
    this.filteredStudents = this.students.filter(student => {
      const matchesSearch = !this.searchText ||
        student.userId?.name?.toLowerCase().includes(this.searchText.toLowerCase()) ||
        student.userId?.email?.toLowerCase().includes(this.searchText.toLowerCase()) ||
        student.rollNumber?.toLowerCase().includes(this.searchText.toLowerCase());

      const matchesClass = !this.filterClass || student.class?._id === this.filterClass;
      const matchesDepartment = !this.filterDepartment || student.department === this.filterDepartment;
      const matchesYear = !this.filterYear || student.year === parseInt(this.filterYear);
      const matchesSemester = !this.filterSemester || student.semester === parseInt(this.filterSemester);

      return matchesSearch && matchesClass && matchesDepartment && matchesYear && matchesSemester;
    });
  }

  getDepartments(): string[] {
    const departments = this.students.map(s => s.department).filter(Boolean);
    return [...new Set(departments)];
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
