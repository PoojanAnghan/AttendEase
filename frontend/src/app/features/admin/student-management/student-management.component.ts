import { Component, OnInit, ViewChild, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminService } from '../../../core/services/admin.service';
import { ActivatedRoute } from '@angular/router';
import { StudentFormComponent } from '../../../shared/components/student-form/student-form.component';
import { Subject, Subscription, from } from 'rxjs';
import { debounceTime, distinctUntilChanged, mergeMap, toArray, finalize } from 'rxjs/operators';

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
  courses: any[] = [];
  loading = true;
  showBulkUpdateModal = false;
  searchText = '';
  filterCourse = '';
  filterDivision = '';
  filterDepartment = '';
  filterYear = '';
  filterSemester = '';
  filterUnassigned = false;
  selectedStudents: Set<string> = new Set();
  selectAll = false;

  // Filter options
  allDepartments: any[] = [];
  filteredCoursesOptions: any[] = [];
  filteredDivisionsOptions: string[] = [];
  filteredYearsOptions: number[] = [];
  filteredSemestersOptions: number[] = [];

  bulkUpdateForm = {
    year: 1,
    semester: 1,
    division: '',
    classId: ''
  };

  availableBulkSemesters: number[] = [1, 2];

  onBulkYearChange(): void {
    const year = Number(this.bulkUpdateForm.year);
    // Logic: Year 1 -> 1,2; Year 2 -> 3,4; Year 3 -> 5,6; Year 4 -> 7,8
    const startSem = (year - 1) * 2 + 1;
    this.availableBulkSemesters = [startSem, startSem + 1];

    // Default to first available semester if current selection is invalid
    if (!this.availableBulkSemesters.includes(Number(this.bulkUpdateForm.semester))) {
      this.bulkUpdateForm.semester = this.availableBulkSemesters[0];
    }
  }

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
    if (this.selectedStudents.size === 0) return;

    const studentsToUpdate = Array.from(this.selectedStudents);

    // 1. Close modal and reset selection immediately
    this.showBulkUpdateModal = false;
    this.selectedStudents.clear();
    this.selectAll = false;

    // 2. Use a timeout to ensure modal is removed from DOM before showing loader
    setTimeout(() => {
      this.loading = true;

      const updatePayload: any = {
        year: this.bulkUpdateForm.year,
        semester: this.bulkUpdateForm.semester
      };

      if (this.bulkUpdateForm.division) {
        updatePayload.division = this.bulkUpdateForm.division;
      }

      if (this.bulkUpdateForm.classId) {
        updatePayload.class = this.bulkUpdateForm.classId;
      }

      from(studentsToUpdate).pipe(
        mergeMap(id => this.adminService.updateStudent(id, updatePayload), 5), // Concurrency Limit
        toArray(),
        finalize(() => {
          this.loading = false;
          this.loadData();
        })
      ).subscribe({
        next: () => console.log('Bulk update completed successfully'),
        error: (err: any) => {
          console.error('Bulk update error', err);
          this.loading = false;
          this.loadData();
        }
      });
    }, 300); // 300ms is standard for modal transitions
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
