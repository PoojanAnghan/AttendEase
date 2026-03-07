import { Component, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminService } from '../../../core/services/admin.service';
import { TeacherFormComponent } from '../../../shared/components/teacher-form/teacher-form.component';
import { PaginationComponent } from '../../../shared/components/pagination/pagination.component';
import { Pagination } from '../../../core/models/pagination.model';


@Component({
  selector: 'app-teacher-management',
  standalone: true,
  imports: [CommonModule, FormsModule, TeacherFormComponent, PaginationComponent],

  templateUrl: './teacher-management.component.html',
  styleUrls: ['./teacher-management.component.css']
})
export class TeacherManagementComponent implements OnInit {
  @ViewChild('teacherFormModal') teacherFormModal!: TeacherFormComponent;

  teachers: any[] = [];
  filteredTeachers: any[] = [];
  classes: any[] = [];
  filteredClassesForSubject: any[] = [];
  subjects: any[] = [];
  filteredSubjects: any[] = [];
  assignments: any[] = [];
  loading = true;
  pagination?: Pagination;
  currentPage = 1;
  pageSize = 50;
  // showModal = false;
  showAssignmentModal = false;
  // isEdit = false;
  // currentTeacherId = '';
  currentTeacher: any = null;
  searchText = '';
  filterDepartment = '';
  selectedTeachers: Set<string> = new Set();
  selectAll = false;
  selectedClassDetails: any = null;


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

  // teacherForm removed

  TIME_SLOTS = [
    '08:00-09:00', '09:00-10:00', '10:00-11:00', '11:00-12:00',
    '12:00-13:00', '13:00-14:00', '14:00-15:00', '15:00-16:00',
    '16:00-17:00', '17:00-18:00'
  ];

  assignmentForm = {
    teacherId: '',
    subjectId: '',
    classId: '',
    year: 1,
    semester: 1,
    academicYear: '2025-2026',
    date: '',
    timeSlot: ''
  };

  constructor(private adminService: AdminService) { }

  ngOnInit(): void {
    this.loadData();
  }

  loadData(): void {
    this.loading = true;
    let completed = 0;
    const checkComplete = () => {
      completed++;
      if (completed === 4) {
        this.filteredTeachers = [...this.teachers];
        this.loading = false;
        // The applyFilters() call here was causing a recursive loop.
        // The filtering logic should happen after all data is loaded,
        // but not by calling loadData() again.
        // The initial filtering of teachers is handled by the params in getAllTeachers.
        // If additional client-side filtering is needed, it should be done here.
      }
    };

    const params: any = {};
    if (this.searchText) params.search = this.searchText;
    if (this.filterDepartment) params.department = this.filterDepartment;
    params.page = this.currentPage;
    params.limit = this.pageSize;

    this.adminService.getAllTeachers(params).subscribe({
      next: (res) => {
        this.teachers = res.teachers || [];
        this.pagination = res.pagination;
        checkComplete();
      },
      error: () => checkComplete()
    });
    this.adminService.getAllClasses().subscribe({
      next: (classes) => { this.classes = classes.classes || []; checkComplete(); },
      error: () => checkComplete()
    });
    this.adminService.getAllSubjects().subscribe({
      next: (subjects) => { this.subjects = subjects.subjects || []; checkComplete(); },
      error: () => checkComplete()
    });
    this.adminService.getAllTeacherAssignments().subscribe({
      next: (assignments) => { this.assignments = assignments.assignments || []; checkComplete(); },
      error: () => checkComplete()
    });
  }

  getTeacherDepartments(teacher: any): any[] {
    if (!teacher.department) return [];
    return Array.isArray(teacher.department) ? teacher.department : [teacher.department];
  }

  getTeacherCourses(teacher: any): any[] {
    if (!teacher.course) return [];
    return Array.isArray(teacher.course) ? teacher.course : [teacher.course];
  }

  loadTeachers(): void {
    this.loadData();
  }

  getTeacherAssignments(teacherId: string): any[] {
    return this.assignments.filter(a => a.teacherId?._id === teacherId);
  }

  openAssignmentModal(teacher: any): void {
    this.currentTeacher = teacher;
    this.assignmentForm.teacherId = teacher._id;
    this.filteredClassesForSubject = [...this.classes]; // Show all classes initially

    // Filter subjects based on teacher's departments
    const teacherDepts = this.getTeacherDepartments(teacher);

    if (teacherDepts.length > 0) {
      // Create Set of department IDs for efficient lookup
      const teacherDeptIds = new Set(teacherDepts.map(d => typeof d === 'object' ? d._id : d));

      this.filteredSubjects = this.subjects.filter(s => {
        const subjectDeptId = typeof s.department === 'object' ? s.department._id : s.department;
        return teacherDeptIds.has(subjectDeptId);
      });
    } else {
      this.filteredSubjects = [];
    }

    this.showAssignmentModal = true;
  }

  saveAssignment(): void {
    if (!this.assignmentForm.subjectId || !this.assignmentForm.classId) {
      this.showToast('Please select both a subject and a class.', 'error');
      return;
    }
    if (!this.assignmentForm.date || !this.assignmentForm.timeSlot) {
      this.showToast('Please select a date and time slot for the lecture.', 'error');
      return;
    }
    this.adminService.createTeacherAssignment(this.assignmentForm).subscribe({
      next: () => {
        this.showAssignmentModal = false;
        this.resetAssignmentForm();
        this.loadData();
        this.showToast('Assignment created successfully!', 'success');
      },
      error: (err) => {
        this.showToast(err.error?.message || 'Error creating assignment', 'error');
      }
    });
  }

  deleteAssignment(assignmentId: string): void {
    const assignment = this.assignments.find(a => a._id === assignmentId);
    const subjectName = assignment?.subjectId?.name || 'this assignment';

    this.openConfirmModal(
      'Delete Assignment',
      `Are you sure you want to delete this assignment?`,
      [subjectName],
      () => {
        this.adminService.deleteTeacherAssignment(assignmentId).subscribe({
          next: () => {
            this.loadData();
            this.showToast('Assignment deleted successfully!', 'success');
          },
          error: (err) => {
            console.error(err);
            this.showToast(err.error?.message || 'Error deleting assignment', 'error');
          }
        });
      }
    );
  }

  resetAssignmentForm(): void {
    this.assignmentForm = {
      teacherId: '',
      subjectId: '',
      classId: '',
      year: 1,
      semester: 1,
      academicYear: '2025-2026',
      date: '',
      timeSlot: ''
    };
    this.filteredClassesForSubject = [...this.classes];
    this.filteredSubjects = [];
    this.selectedClassDetails = null;
  }

  onSubjectChange(): void {
    // When subject is selected, filter classes to show only the classes that subject belongs to
    if (this.assignmentForm.subjectId) {
      const selectedSubject = this.subjects.find(s => s._id === this.assignmentForm.subjectId);
      if (selectedSubject && selectedSubject.classes && selectedSubject.classes.length > 0) {
        // Filter classes to show only the ones this subject belongs to
        const subjectClassIds = selectedSubject.classes.map((c: any) => c._id || c);
        this.filteredClassesForSubject = this.classes.filter(
          c => subjectClassIds.includes(c._id)
        );

        // Auto-select the class if only one is available
        if (this.filteredClassesForSubject.length === 1) {
          this.assignmentForm.classId = this.filteredClassesForSubject[0]._id;
          this.onClassChange();
        } else {
          this.assignmentForm.classId = ''; // Reset if multiple or none
          this.selectedClassDetails = null;
        }
      } else {
        // If subject has no class, show all classes
        this.filteredClassesForSubject = [...this.classes];
        this.assignmentForm.classId = '';
        this.selectedClassDetails = null;
      }
    } else {
      // No subject selected, show all classes
      this.filteredClassesForSubject = [...this.classes];
      this.assignmentForm.classId = '';
      this.selectedClassDetails = null;
    }
  }

  onClassChange(): void {
    // When class is selected, auto-fill year, semester, and academic year
    if (this.assignmentForm.classId) {
      const selectedClass = this.classes.find(c => c._id === this.assignmentForm.classId);
      if (selectedClass) {
        this.assignmentForm.year = selectedClass.year;
        this.assignmentForm.semester = selectedClass.semester;
        this.assignmentForm.academicYear = selectedClass.academicYear;
        this.selectedClassDetails = selectedClass;
      }
    } else {
      this.selectedClassDetails = null;
    }
  }

  applyFilters(): void {
    this.currentPage = 1;
    this.loadData();
  }

  onPageChange(page: number): void {
    this.currentPage = page;
    this.loadData();
  }


  getDepartments(): string[] {
    const departments = this.teachers.flatMap(t =>
      this.getTeacherDepartments(t).map((d: any) => d.name)
    ).filter(Boolean);
    return [...new Set(departments)];
  }

  toggleSelectAll(): void {
    this.selectAll = !this.selectAll;
    if (this.selectAll) {
      this.filteredTeachers.forEach(t => this.selectedTeachers.add(t._id));
    } else {
      this.selectedTeachers.clear();
    }
  }

  toggleSelection(teacherId: string): void {
    if (this.selectedTeachers.has(teacherId)) {
      this.selectedTeachers.delete(teacherId);
    } else {
      this.selectedTeachers.add(teacherId);
    }
    this.selectAll = this.selectedTeachers.size === this.filteredTeachers.length;
  }

  isSelected(teacherId: string): boolean {
    return this.selectedTeachers.has(teacherId);
  }

  deleteSelected(): void {
    if (this.selectedTeachers.size === 0) {
      this.showToast('Please select teachers to delete', 'error');
      return;
    }

    const count = this.selectedTeachers.size;
    const selectedNames = this.teachers
      .filter(t => this.selectedTeachers.has(t._id))
      .map(t => t.userId?.name || t.employeeId);

    this.openConfirmModal(
      'Delete Teachers',
      `Are you sure you want to delete ${count} teacher(s)?`,
      selectedNames,
      () => {
        let deletedCount = 0;
        let errorCount = 0;
        const totalToDelete = count;

        Array.from(this.selectedTeachers).forEach(id => {
          this.adminService.deleteTeacher(id).subscribe({
            next: () => {
              deletedCount++;
              if (deletedCount + errorCount === totalToDelete) {
                this.selectedTeachers.clear();
                this.selectAll = false;
                this.loadTeachers();
                if (errorCount === 0) {
                  this.showToast(`${deletedCount} teacher(s) deleted successfully!`, 'success');
                } else {
                  this.showToast(`${deletedCount} deleted, ${errorCount} failed`, 'error');
                }
              }
            },
            error: (err) => {
              console.error(err);
              errorCount++;
              if (deletedCount + errorCount === totalToDelete) {
                this.selectedTeachers.clear();
                this.selectAll = false;
                this.loadTeachers();
                this.showToast(`${deletedCount} deleted, ${errorCount} failed`, 'error');
              }
            }
          });
        });
      }
    );
  }

  openAddModal(): void {
    this.teacherFormModal.open();
  }

  openEditModal(teacher: any): void {
    this.teacherFormModal.open(teacher);
  }

  // resetForm removed

  // saveTeacher removed

  deleteTeacher(id: string): void {
    const teacher = this.teachers.find(t => t._id === id);
    const name = teacher?.userId?.name || teacher?.employeeId || 'this teacher';

    this.openConfirmModal(
      'Delete Teacher',
      `Are you sure you want to delete this teacher?`,
      [name],
      () => {
        this.adminService.deleteTeacher(id).subscribe({
          next: () => {
            this.loadTeachers();
            this.showToast('Teacher deleted successfully!', 'success');
          },
          error: (err) => {
            console.error(err);
            this.showToast(err.error?.message || 'Error deleting teacher', 'error');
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
}
