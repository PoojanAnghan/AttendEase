import { Component, OnInit, ViewChild, ElementRef } from '@angular/core';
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
  @ViewChild('fileInput') fileInput!: ElementRef;

  teachers: any[] = [];
  filteredTeachers: any[] = [];
  classes: any[] = [];
  filteredClassesForSubject: any[] = [];
  subjects: any[] = [];
  filteredSubjects: any[] = [];
  currentTeacherAssignments: any[] = [];
  assignmentsLoading = false;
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
  filterCourse = '';
  allDepartments: any[] = [];
  allCourses: any[] = [];
  filteredCoursesByDept: any[] = [];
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

  assignmentForm = {
    teacherId: '',
    courseId: '',
    semester: '',
    classId: '',
    subjectId: ''
  };

  assignCoursesFiltered: any[] = [];
  assignSemestersFiltered: number[] = [];
  assignClassesFiltered: any[] = [];
  assignSubjectsFiltered: any[] = [];

  // Lectures modal state
  showLecturesModal = false;
  lecturesTeacher: any = null;
  lecturesForTeacher: any[] = [];

  constructor(private adminService: AdminService) { }

  ngOnInit(): void {
    this.loadData();
  }

  loadData(): void {
    this.loading = true;
    let completed = 0;
    const checkComplete = () => {
      completed++;
      if (completed === 3) {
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
    if (this.filterCourse) params.course = this.filterCourse;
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
    this.adminService.getAllClasses({ limit: 1000 }).subscribe({
      next: (classes) => { this.classes = classes.classes || []; checkComplete(); },
      error: () => checkComplete()
    });
    this.adminService.getAllSubjects({ limit: 1000 }).subscribe({
      next: (subjects) => { this.subjects = subjects.subjects || []; checkComplete(); },
      error: () => checkComplete()
    });
    // Assignments are fetched on-demand when a teacher's modal is opened

    // Fetch all for filters
    this.adminService.getAllDepartments().subscribe({
      next: (res) => {
        this.allDepartments = res.departments || [];
      }
    });
    this.adminService.getAllCourses().subscribe({
      next: (res) => {
        this.allCourses = res.courses || [];
        this.updateFilteredCourses();
      }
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
    return this.currentTeacherAssignments.filter(a => a.teacherId?._id === teacherId);
  }

  openLecturesModal(teacher: any): void {
    this.lecturesTeacher = teacher;
    this.lecturesForTeacher = [];
    this.loading = true;
    
    this.adminService.getTeacherLectures(teacher._id).subscribe({
      next: (res) => {
        this.lecturesForTeacher = res.lectures || [];
        this.loading = false;
        this.showLecturesModal = true;
      },
      error: () => {
        this.loading = false;
        this.showToast('Error fetching lectures.', 'error');
      }
    });
  }

  getLectureStatus(lecture: any): 'Completed' | 'Ongoing' | 'Upcoming' {
    if (lecture.isCompleted) return 'Completed';
    
    const lectureDate = new Date(lecture.date);
    const now = new Date();
    
    const d1 = new Date(lectureDate.getFullYear(), lectureDate.getMonth(), lectureDate.getDate());
    const d2 = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    
    if (d1 > d2) return 'Upcoming';
    
    // If today and not completed, mark as Ongoing (assuming they can still mark attendance)
    return 'Ongoing'; 
  }

  getLectureStatusClass(status: string): string {
    switch (status) {
      case 'Upcoming': return 'bg-info text-dark';
      case 'Ongoing': return 'bg-success text-white';
      case 'Completed': return 'bg-primary text-white';
      default: return 'bg-secondary';
    }
  }

  openAssignmentModal(teacher: any): void {
    this.currentTeacher = teacher;
    this.resetAssignmentForm();
    this.assignmentForm.teacherId = teacher._id;

    // Filter courses directly from teacher's assigned courses
    const teacherCourses = this.getTeacherCourses(teacher);
    const teacherCourseIds = new Set(teacherCourses.map((c: any) => typeof c === 'object' ? c._id : c));
    this.assignCoursesFiltered = this.allCourses.filter(c => teacherCourseIds.has(c._id));

    // Auto-select course if teacher has only one
    if (this.assignCoursesFiltered.length === 1) {
      this.assignmentForm.courseId = this.assignCoursesFiltered[0]._id;
      this.onAssignCourseChange();
    }

    // Fetch assignments only for this teacher (on-demand, not pre-loaded)
    this.assignmentsLoading = true;
    this.currentTeacherAssignments = [];
    this.adminService.getAllTeacherAssignments({ teacherId: teacher._id, limit: 100 }).subscribe({
      next: (res) => {
        this.currentTeacherAssignments = res.assignments || [];
        this.assignmentsLoading = false;
      },
      error: () => { this.assignmentsLoading = false; }
    });

    this.showAssignmentModal = true;
  }

  saveAssignment(): void {
    if (!this.assignmentForm.subjectId || !this.assignmentForm.classId) {
      this.showToast('Please select all required fields.', 'error');
      return;
    }

    // Client-side duplicate check (against already-loaded teacher assignments)
    const isDuplicate = this.currentTeacherAssignments.some(
      a => (a.subjectId?._id === this.assignmentForm.subjectId || a.subjectId === this.assignmentForm.subjectId) &&
        (a.classId?._id === this.assignmentForm.classId || a.classId === this.assignmentForm.classId)
    );

    if (isDuplicate) {
      this.showToast('This teacher is already assigned to this subject in the selected class.', 'error');
      return;
    }

    const payload = {
      teacherId: this.assignmentForm.teacherId,
      subjectId: this.assignmentForm.subjectId,
      classId: this.assignmentForm.classId
    };

    this.adminService.createTeacherAssignment(payload).subscribe({
      next: () => {
        // Refresh only this teacher's assignments, not the whole page
        this.adminService.getAllTeacherAssignments({ teacherId: this.assignmentForm.teacherId, limit: 100 }).subscribe({
          next: (res) => { this.currentTeacherAssignments = res.assignments || []; }
        });
        this.resetAssignmentForm();
        this.showToast('Assignment created successfully!', 'success');
      },
      error: (err) => {
        this.showToast(err.error?.message || 'Error creating assignment', 'error');
      }
    });
  }

  deleteAssignment(assignmentId: string): void {
    const assignment = this.currentTeacherAssignments.find((a: any) => a._id === assignmentId);
    const subjectName = assignment?.subjectId?.name || 'this assignment';

    this.openConfirmModal(
      'Delete Assignment',
      `Are you sure you want to delete this assignment?`,
      [subjectName],
      () => {
        this.adminService.deleteTeacherAssignment(assignmentId).subscribe({
          next: () => {
            // Refresh only this teacher's assignments
            this.adminService.getAllTeacherAssignments({ teacherId: this.currentTeacher._id, limit: 100 }).subscribe({
              next: (res) => { this.currentTeacherAssignments = res.assignments || []; }
            });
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
    const teacherId = this.assignmentForm.teacherId;
    this.assignmentForm = {
      teacherId,
      courseId: '',
      semester: '',
      classId: '',
      subjectId: ''
    };
    this.assignCoursesFiltered = [];
    this.assignSemestersFiltered = [];
    this.assignClassesFiltered = [];
    this.assignSubjectsFiltered = [];
  }

  onAssignCourseChange(): void {
    this.assignmentForm.semester = '';
    this.assignmentForm.classId = '';
    this.assignmentForm.subjectId = '';
    this.assignSemestersFiltered = [];
    this.assignClassesFiltered = [];
    this.assignSubjectsFiltered = [];

    if (this.assignmentForm.courseId) {
      // Find the selected course to get total semesters
      const selectedCourse = this.allCourses.find(c => c._id === this.assignmentForm.courseId);
      if (selectedCourse && selectedCourse.semesters) {
        this.assignSemestersFiltered = Array.from({ length: selectedCourse.semesters }, (_, i) => i + 1);
      }
    }
  }

  onAssignSemesterChange(): void {
    this.assignmentForm.classId = '';
    this.assignmentForm.subjectId = '';
    this.assignClassesFiltered = [];
    this.assignSubjectsFiltered = [];

    if (this.assignmentForm.courseId && this.assignmentForm.semester) {
      this.assignClassesFiltered = this.classes.filter(c => {
        const classCourseId = typeof c.course === 'object' ? c.course._id : c.course;
        return classCourseId === this.assignmentForm.courseId && Number(c.semester) === Number(this.assignmentForm.semester);
      });
    }
  }

  onAssignClassChange(): void {
    this.assignmentForm.subjectId = '';

    if (this.assignmentForm.classId) {
      const selectedClass = this.classes.find(c => c._id === this.assignmentForm.classId);
      if (!selectedClass) {
        this.assignSubjectsFiltered = [];
        return;
      }

      const classCourseId = typeof selectedClass.course === 'object' ? selectedClass.course._id : selectedClass.course;
      const classSem = selectedClass.semester;

      // Fetch assignments for THIS class from backend to see what subjects are already taken
      this.adminService.getAllTeacherAssignments({ classId: this.assignmentForm.classId, limit: 100 }).subscribe({
        next: (res) => {
          const classAssignments = res.assignments || [];
          const alreadyAssigned = new Set(
            classAssignments.map((a: any) => typeof a.subjectId === 'object' ? a.subjectId._id : a.subjectId)
          );

          this.assignSubjectsFiltered = this.subjects.filter(s => {
            const subjectCourseId = typeof s.course === 'object' ? s.course._id : s.course;
            const matchesCourse = subjectCourseId === classCourseId;
            const matchesSem = Number(s.semester) === Number(classSem);
            const notAssigned = !alreadyAssigned.has(s._id);
            return matchesCourse && matchesSem && notAssigned && s.isActive !== false;
          });
        },
        error: () => {
          this.assignSubjectsFiltered = [];
        }
      });
    } else {
      this.assignSubjectsFiltered = [];
    }
  }

  onDepartmentChange(): void {
    this.filterCourse = '';
    this.updateFilteredCourses();
    this.applyFilters();
  }

  updateFilteredCourses(): void {
    if (!this.filterDepartment) {
      this.filteredCoursesByDept = [...this.allCourses];
      return;
    }

    // Filter courses by selected department name or ID
    this.filteredCoursesByDept = this.allCourses.filter(course => {
      const dept = course.department;
      if (!dept) return false;

      const deptId = typeof dept === 'object' ? dept._id : dept;
      const deptName = typeof dept === 'object' ? dept.name : '';

      return deptId === this.filterDepartment || deptName === this.filterDepartment;
    });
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
    this.adminService.importTeachers(csvData).subscribe({
      next: (res) => {
        this.loadTeachers();
        if (res.results.failed.length > 0) {
          this.showToast(`Imported ${res.results.success.length} teachers. ${res.results.failed.length} failed.`, 'error');
        } else {
          this.showToast(`Successfully imported ${res.results.success.length} teachers!`, 'success');
        }
      },
      error: (err) => {
        this.loading = false;
        this.showToast(err.error?.message || 'Error importing teachers', 'error');
      }
    });
  }

  exportCsv(): void {
    this.adminService.exportTeachers().subscribe({
      next: (blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `teachers_${new Date().toISOString().split('T')[0]}.csv`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
      },
      error: (err) => {
        this.showToast('Error exporting teachers', 'error');
      }
    });
  }
}
