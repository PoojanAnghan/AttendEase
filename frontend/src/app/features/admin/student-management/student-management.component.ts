import { Component, OnInit, ViewChild, OnDestroy, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminService } from '../../../core/services/admin.service';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { StudentFormComponent } from '../../../shared/components/student-form/student-form.component';
import { PaginationComponent } from '../../../shared/components/pagination/pagination.component';
import { Pagination } from '../../../core/models/pagination.model';

import { Subject, Subscription } from 'rxjs';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';

@Component({
  selector: 'app-student-management',
  standalone: true,
  imports: [CommonModule, FormsModule, StudentFormComponent, PaginationComponent, RouterModule],

  templateUrl: './student-management.component.html',
  styleUrls: ['./student-management.component.css']
})
export class StudentManagementComponent implements OnInit, OnDestroy {
  @ViewChild('studentFormModal') studentFormModal!: StudentFormComponent;
  @ViewChild('fileInput') fileInput!: ElementRef;

  students: any[] = [];
  // filteredStudents is now just a reference to students for template compatibility, 
  // or we can remove it if we update template. Let's keep it sync for now.
  filteredStudents: any[] = [];
  classes: any[] = [];
  courses: any[] = [];
  loading = true;
  pagination?: Pagination;
  currentPage = 1;
  pageSize = 50;
  searchText = '';
  filterCourse = '';
  filterDivision = '';
  filterDepartment = '';
  filterYear = '';
  filterSemester = '';
  filterUnassigned = false;
  selectedStudents: Set<string> = new Set();
  selectAll = false;


  // Confirm modal state
  showConfirmModal = false;
  confirmTitle = '';
  confirmMessage = '';
  confirmDetails: string[] = [];
  private confirmCallback: (() => void) | null = null;

  // Toast notification state
  toastVisible = false;
  toastMessage = '';
  toastType: 'success' | 'error' = 'success';
  private toastTimer: any;

  // Filter options
  allDepartments: any[] = [];
  filteredCoursesOptions: any[] = [];
  filteredDivisionsOptions: string[] = [];
  filteredYearsOptions: number[] = [];
  filteredSemestersOptions: number[] = [];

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
    this.loadDepartments();
    this.loadCourses();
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
        this.updateFilterOptions();
      }
    });
  }

  loadDepartments(): void {
    this.adminService.getAllDepartments().subscribe({
      next: (res) => {
        this.allDepartments = res.departments || [];
        this.updateFilterOptions();
      }
    });
  }

  loadCourses(): void {
    this.adminService.getAllCourses().subscribe({
      next: (res) => {
        this.courses = res.courses || [];
        this.updateFilterOptions();
      }
    });
  }

  loadData(): void {
    this.loading = true;

    const params: any = {};
    if (this.searchText) params.search = this.searchText;
    if (this.filterCourse) params.courseId = this.filterCourse;
    if (this.filterDivision) params.division = this.filterDivision;
    if (this.filterDepartment) params.department = this.filterDepartment;
    if (this.filterYear) params.year = this.filterYear;
    if (this.filterSemester) params.semester = this.filterSemester;
    if (this.filterUnassigned) params.unassigned = 'true';
    params.page = this.currentPage;
    params.limit = this.pageSize;

    this.adminService.getAllStudents(params).subscribe({
      next: (response) => {
        this.students = response.students || [];
        this.filteredStudents = this.students; // Sync for template
        this.pagination = response.pagination;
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

  updateFilterOptions(): void {
    // 1. Courses (Filtered by Dept)
    if (!this.filterDepartment) {
      this.filteredCoursesOptions = this.courses;
    } else {
      this.filteredCoursesOptions = this.courses.filter(c =>
        (c.department?._id || c.department) === this.filterDepartment
      );
    }

    // Filter available classes based on current selections to derive options
    let list = this.classes;
    if (this.filterDepartment) {
      list = list.filter(c => (c.department?._id || c.department) === this.filterDepartment);
    }
    if (this.filterCourse) {
      list = list.filter(c => (c.course?._id || c.course) === this.filterCourse);
    }

    // 2. Divisions (Filtered by Dept + Course)
    this.filteredDivisionsOptions = [...new Set(list.map(c => c.division).filter(d => !!d))].sort();

    // 3. Years (Filtered by Dept + Course + Division)
    // Note: If Division is 'none', we don't filter list by division, 
    // showing all years available for that Dept/Course
    if (this.filterDivision && this.filterDivision !== 'none') {
      list = list.filter(c => c.division === this.filterDivision);
    }
    this.filteredYearsOptions = [...new Set(list.map(c => c.year).filter(y => !!y))].sort((a, b) => a - b);

    // 4. Semesters (Filtered by Dept + Course + Division + Year)
    if (this.filterYear && this.filterYear !== 'none') {
      list = list.filter(c => c.year === Number(this.filterYear));
    }
    this.filteredSemestersOptions = [...new Set(list.map(c => c.semester).filter(s => !!s))].sort((a, b) => a - b);
  }

  onFilterChange(level: string): void {
    if (level === 'dept') {
      this.filterCourse = '';
      this.filterDivision = '';
      this.filterYear = '';
      this.filterSemester = '';
    } else if (level === 'course') {
      this.filterDivision = '';
      this.filterYear = '';
      this.filterSemester = '';
    } else if (level === 'division') {
      this.filterYear = '';
      this.filterSemester = '';
    } else if (level === 'year') {
      this.filterSemester = '';
    }

    this.updateFilterOptions();
    this.currentPage = 1; // Reset to page 1 on filter change
    this.loadData();
  }

  onPageChange(page: number): void {
    this.currentPage = page;
    this.loadData();
  }

  // Renamed to match the fact that it triggers a reload now
  applyFilters(): void {
    this.loadData();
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
      this.showToast('Please select students to delete', 'error');
      return;
    }

    const count = this.selectedStudents.size;
    const selectedNames = this.students
      .filter(s => this.selectedStudents.has(s._id))
      .map(s => s.userId?.name || s.rollNumber);

    this.openConfirmModal(
      'Delete Students',
      `Are you sure you want to delete ${count} student(s)?`,
      selectedNames,
      () => {
        let deletedCount = 0;
        let errorCount = 0;
        const totalToDelete = count;

        Array.from(this.selectedStudents).forEach(id => {
          this.adminService.deleteStudent(id).subscribe({
            next: () => {
              deletedCount++;
              if (deletedCount + errorCount === totalToDelete) {
                this.selectedStudents.clear();
                this.selectAll = false;
                this.loadData();
                if (errorCount === 0) {
                  this.showToast(`${deletedCount} student(s) deleted successfully!`, 'success');
                } else {
                  this.showToast(`${deletedCount} deleted, ${errorCount} failed`, 'error');
                }
              }
            },
            error: (err) => {
              console.error(err);
              errorCount++;
              if (deletedCount + errorCount === totalToDelete) {
                this.selectedStudents.clear();
                this.selectAll = false;
                this.loadData();
                this.showToast(`${deletedCount} deleted, ${errorCount} failed`, 'error');
              }
            }
          });
        });
      }
    );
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
    const student = this.students.find(s => s._id === id);
    const name = student?.userId?.name || student?.rollNumber || 'this student';

    this.openConfirmModal(
      'Delete Student',
      `Are you sure you want to delete this student?`,
      [name],
      () => {
        this.adminService.deleteStudent(id).subscribe({
          next: () => {
            this.loadData();
            this.showToast(`Student "${name}" deleted successfully!`, 'success');
          },
          error: (err) => {
            console.error(err);
            this.showToast(err.error?.message || 'Error deleting student', 'error');
          }
        });
      }
    );
  }

  // --- Confirm Modal ---
  openConfirmModal(title: string, message: string, details: string[], callback: () => void): void {
    this.confirmTitle = title;
    this.confirmMessage = message;
    this.confirmDetails = details;
    this.confirmCallback = callback;
    this.showConfirmModal = true;
  }

  onConfirm(): void {
    this.showConfirmModal = false;
    if (this.confirmCallback) this.confirmCallback();
  }

  onCancelConfirm(): void {
    this.showConfirmModal = false;
    this.confirmCallback = null;
  }

  // --- Toast ---
  showToast(message: string, type: 'success' | 'error'): void {
    this.toastMessage = message;
    this.toastType = type;
    this.toastVisible = true;
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => this.toastVisible = false, 3500);
  }

  dismissToast(): void {
    this.toastVisible = false;
    if (this.toastTimer) clearTimeout(this.toastTimer);
  }

  // --- CSV Import/Export ---

  triggerImport(): void {
    this.fileInput.nativeElement.click();
  }

  onFileSelected(event: any): void {
    const file = event.target.files[0];
    if (file) {
      if (file.type !== 'text/csv' && !file.name.endsWith('.csv')) {
        this.showToast('Please select a valid CSV file', 'error');
        return;
      }

      const reader = new FileReader();
      reader.onload = (e: any) => {
        const csvData = e.target.result;
        this.importCsv(csvData);
      };
      reader.readAsText(file);
      
      // Reset input so the same file can be selected again
      event.target.value = '';
    }
  }

  importCsv(csvData: string): void {
    this.loading = true;
    this.adminService.importStudents(csvData).subscribe({
      next: (res) => {
        this.loadData();
        if (res.results.failed.length > 0) {
          this.showToast(`Imported ${res.results.success.length} students. ${res.results.failed.length} failed.`, 'error');
        } else {
          this.showToast(`Successfully imported ${res.results.success.length} students!`, 'success');
        }
      },
      error: (err) => {
        this.loading = false;
        this.showToast(err.error?.message || 'Error importing students', 'error');
      }
    });
  }

  exportCsv(): void {
    this.adminService.exportStudents().subscribe({
      next: (blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `students_${new Date().toISOString().split('T')[0]}.csv`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
      },
      error: (err) => {
        this.showToast('Error exporting students', 'error');
      }
    });
  }
}
