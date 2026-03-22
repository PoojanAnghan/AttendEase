import { Component, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminService } from '../../../core/services/admin.service';
import { ClassFormComponent } from '../../../shared/components/class-form/class-form.component';
import { PaginationComponent } from '../../../shared/components/pagination/pagination.component';
import { Pagination } from '../../../core/models/pagination.model';
import { StudentFormComponent } from '../../../shared/components/student-form/student-form.component';
import { TeacherFormComponent } from '../../../shared/components/teacher-form/teacher-form.component';
import { SubjectFormComponent } from '../../../shared/components/subject-form/subject-form.component';


import { RouterModule } from '@angular/router';

@Component({
  selector: 'app-class-management',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, ClassFormComponent, PaginationComponent, StudentFormComponent, TeacherFormComponent, SubjectFormComponent],

  templateUrl: './class-management.component.html',
  styleUrls: ['./class-management.component.css']
})
export class ClassManagementComponent implements OnInit {
  @ViewChild('classFormModal') classFormModal!: ClassFormComponent;
  @ViewChild('studentFormModal') studentFormModal!: StudentFormComponent;
  @ViewChild('teacherFormModal') teacherFormModal!: TeacherFormComponent;
  @ViewChild('subjectFormModal') subjectFormModal!: SubjectFormComponent;

  classes: any[] = [];
  filteredClasses: any[] = [];
  loading = true;
  pagination?: Pagination;
  currentPage = 1;
  pageSize = 50;
  showBulkUpdateModal = false;
  showStudentsModal = false;
  currentClass: any = null;
  classStudents: any[] = [];
  classSubjects: any[] = [];
  classTeachers: any[] = [];
  activeTab: 'students' | 'subjects' | 'teachers' = 'students';
  searchText = '';
  filterYear = '';
  selectedClasses: Set<string> = new Set();
  selectAll = false;
  showInactive = true;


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

  bulkAllowedSemesters: number[] = [];
  academicYears: string[] = [];
  courses: any[] = [];

  bulkUpdateForm = {
    course: '',
    department: '',
    year: null as number | null,
    semester: null as number | null,
    academicYear: ''
  };

  constructor(private adminService: AdminService) { }

  ngOnInit(): void {
    this.loadClasses();
    this.loadCourses();

    const currentYear = new Date().getFullYear();
    for (let i = currentYear - 5; i <= currentYear + 5; i++) {
      this.academicYears.push(`${i}-${i + 1}`);
    }
  }

  loadCourses(): void {
    this.adminService.getAllCourses(true).subscribe({
      next: (res) => {
        this.courses = res.courses || [];
      },
      error: (err) => console.error('Error loading courses:', err)
    });
  }

  onBulkYearChange(year: number | null): void {
    const map: Record<number, number[]> = {
      1: [1, 2],
      2: [3, 4],
      3: [5, 6],
      4: [7, 8],
    };

    if (year === null) {
      // Restore initial allowed semesters based on selected classes
      this.populateInitialSemesters();
      this.bulkUpdateForm.semester = null;
      return;
    }

    this.bulkAllowedSemesters = map[year] || [];
    this.bulkUpdateForm.semester = this.bulkAllowedSemesters[0];
  }

  onBulkCourseChange(): void {
    const courseId = this.bulkUpdateForm.course;
    if (!courseId) {
      this.bulkUpdateForm.department = '';
      return;
    }

    const selectedCourse = this.courses.find(c => c._id === courseId);
    if (selectedCourse) {
      const dept = selectedCourse.department;
      this.bulkUpdateForm.department = typeof dept === 'object' ? dept._id : dept;
    }
  }

  // Helper to get display name for the department input
  getBulkDepartmentName(): string {
    if (!this.bulkUpdateForm.course) return 'Keep current department';
    const course = this.courses.find(c => c._id === this.bulkUpdateForm.course);
    if (course) {
      const dept = course.department;
      return typeof dept === 'object' ? dept.name : 'Unknown Department';
    }
    return 'Keep current department';
  }


  loadClasses(): void {
    this.loading = true;
    const params: any = {};
    if (this.showInactive) params.includeInactive = 'true';
    if (this.searchText) params.search = this.searchText;
    if (this.filterYear) params.year = this.filterYear;
    params.page = this.currentPage;
    params.limit = this.pageSize;

    this.adminService.getAllClasses(params).subscribe({
      next: (res) => {
        this.classes = res.classes || [];
        this.filteredClasses = [...this.classes];
        this.pagination = res.pagination;
        this.loading = false;
      },
      error: (err) => {
        console.error('Error loading classes:', err);
        this.loading = false;
      }
    });
  }

  applyFilters(): void {
    this.currentPage = 1;
    this.loadClasses();
  }

  onPageChange(page: number): void {
    this.currentPage = page;
    this.loadClasses();
  }


  getYears(): number[] {
    const years = this.classes.map(c => c.year).filter(Boolean);
    return [...new Set(years)].sort();
  }

  toggleSelectAll(): void {
    if (this.selectAll) {
      this.filteredClasses.forEach(c => this.selectedClasses.add(c._id));
    } else {
      this.selectedClasses.clear();
    }
  }

  toggleSelection(classId: string): void {
    if (this.selectedClasses.has(classId)) {
      this.selectedClasses.delete(classId);
    } else {
      this.selectedClasses.add(classId);
    }
    this.selectAll = this.selectedClasses.size === this.filteredClasses.length;
  }

  toggleClassStatus(cls: any): void {
    const newStatus = !cls.isActive;
    const action = newStatus ? 'activate' : 'deactivate';
    const className = cls.name || cls.className;

    this.openConfirmModal(
      `${newStatus ? 'Activate' : 'Deactivate'} Class`,
      `Are you sure you want to ${action} this class?`,
      [className],
      () => {
        this.adminService.updateClassStatus(cls._id, newStatus).subscribe({
          next: () => {
            this.loadClasses();
            this.showToast(`Class "${className}" ${action}d successfully!`, 'success');
          },
          error: (err) => {
            console.error(err);
            this.showToast(err.error?.message || `Error ${action.slice(0, -1)}ing class`, 'error');
          }
        });
      }
    );
  }

  deleteSelected(): void {
    if (this.selectedClasses.size === 0) {
      this.showToast('Please select classes to delete', 'error');
      return;
    }

    const count = this.selectedClasses.size;
    const selectedNames = this.classes
      .filter(c => this.selectedClasses.has(c._id))
      .map(c => c.name || c.className);

    this.openConfirmModal(
      'Delete Classes',
      `Are you sure you want to delete ${count} class(es)?`,
      selectedNames,
      () => {
        let deletedCount = 0;
        let errorCount = 0;
        const totalToDelete = count;

        Array.from(this.selectedClasses).forEach(id => {
          this.adminService.deleteClass(id).subscribe({
            next: () => {
              deletedCount++;
              if (deletedCount + errorCount === totalToDelete) {
                this.selectedClasses.clear();
                this.selectAll = false;
                this.loadClasses();
                if (errorCount === 0) {
                  this.showToast(`${deletedCount} class(es) deleted successfully!`, 'success');
                } else {
                  this.showToast(`${deletedCount} deleted, ${errorCount} failed`, 'error');
                }
              }
            },
            error: (err) => {
              console.error(err);
              errorCount++;
              if (deletedCount + errorCount === totalToDelete) {
                this.selectedClasses.clear();
                this.selectAll = false;
                this.loadClasses();
                this.showToast(`${deletedCount} deleted, ${errorCount} failed`, 'error');
              }
            }
          });
        });
      }
    );
  }

  openAddModal(): void {
    this.classFormModal.open();
  }

  openEditModal(cls: any): void {
    this.classFormModal.open(cls);
  }

  editCurrentClass(): void {
    this.showStudentsModal = false;
    this.openEditModal(this.currentClass);
  }

  deleteClass(id: string): void {
    const cls = this.classes.find(c => c._id === id);
    const className = cls?.name || cls?.className || 'this class';

    this.openConfirmModal(
      'Delete Class',
      'Are you sure you want to permanently delete this class?',
      [className],
      () => {
        this.adminService.deleteClass(id).subscribe({
          next: () => {
            this.loadClasses();
            this.showToast(`Class "${className}" deleted successfully!`, 'success');
          },
          error: (err) => {
            console.error(err);
            this.showToast(err.error?.message || 'Error deleting class', 'error');
          }
        });
      }
    );
  }

  openBulkUpdateModal(): void {
    this.bulkUpdateForm = {
      course: '',
      department: '',
      year: null,
      semester: null,
      academicYear: ''
    };

    // Populate allowed semesters based on selected classes' current years
    this.populateInitialSemesters();
    this.showBulkUpdateModal = true;
  }

  populateInitialSemesters(): void {
    const selectedClassIds = Array.from(this.selectedClasses);
    const selectedClassObjects = this.classes.filter(c => selectedClassIds.includes(c._id));

    if (selectedClassObjects.length === 0) {
      this.bulkAllowedSemesters = [];
      return;
    }

    // Get unique years from selected classes
    const years = [...new Set(selectedClassObjects.map(c => c.year).filter(Boolean))];

    const map: Record<number, number[]> = {
      1: [1, 2],
      2: [3, 4],
      3: [5, 6],
      4: [7, 8],
    };

    if (years.length === 1) {
      // All selected classes have the same year - show semesters for that year
      this.bulkAllowedSemesters = map[years[0]] || [];
    } else if (years.length > 1) {
      // Multiple years selected - show all possible semesters
      this.bulkAllowedSemesters = [1, 2, 3, 4, 5, 6, 7, 8];
    } else {
      // No valid years found
      this.bulkAllowedSemesters = [];
    }
  }


  bulkUpdateClasses(): void {
    if (this.selectedClasses.size === 0) {
      this.showToast('Please select classes to update', 'error');
      return;
    }

    // Year–semester validation
    if (this.bulkUpdateForm.year !== null && this.bulkUpdateForm.semester !== null) {
      const map: Record<number, number[]> = {
        1: [1, 2],
        2: [3, 4],
        3: [5, 6],
        4: [7, 8],
      };
      const allowedForYear = map[this.bulkUpdateForm.year] || [];
      if (!allowedForYear.includes(this.bulkUpdateForm.semester)) {
        this.showToast('Selected semester does not match selected year', 'error');
        return;
      }
    } else if (this.bulkUpdateForm.year === null && this.bulkUpdateForm.semester !== null) {
      const selectedClassIds = Array.from(this.selectedClasses);
      const selectedClassObjects = this.classes.filter(c => selectedClassIds.includes(c._id));

      const map: Record<number, number[]> = {
        1: [1, 2],
        2: [3, 4],
        3: [5, 6],
        4: [7, 8],
      };

      const incompatibleClasses = selectedClassObjects.filter(cls => {
        const allowedForClassYear = map[cls.year] || [];
        return !allowedForClassYear.includes(this.bulkUpdateForm.semester!);
      });

      if (incompatibleClasses.length > 0) {
        this.showToast(`Cannot update semester to ${this.bulkUpdateForm.semester} for classes in year ${incompatibleClasses[0].year}. Please select a compatible semester or update the year as well.`, 'error');
        return;
      }
    }

    const updateData: any = {};

    if (this.bulkUpdateForm.course) {
      updateData.course = this.bulkUpdateForm.course;
      if (this.bulkUpdateForm.department) {
        updateData.department = this.bulkUpdateForm.department;
      }
    }

    if (this.bulkUpdateForm.year !== null)
      updateData.year = this.bulkUpdateForm.year;

    if (this.bulkUpdateForm.semester !== null)
      updateData.semester = this.bulkUpdateForm.semester;

    if (this.bulkUpdateForm.academicYear)
      updateData.academicYear = this.bulkUpdateForm.academicYear;

    if (Object.keys(updateData).length === 0) {
      this.showToast('Please fill at least one field to update', 'error');
      return;
    }

    const count = this.selectedClasses.size;
    const selectedNames = this.classes
      .filter(c => this.selectedClasses.has(c._id))
      .map(c => c.name || c.className);

    this.openConfirmModal(
      'Update Classes',
      `Are you sure you want to update ${count} class(es)?`,
      selectedNames,
      () => {
        let updatedCount = 0;
        let errorCount = 0;
        const total = count;

        Array.from(this.selectedClasses).forEach(id => {
          this.adminService.updateClass(id, updateData).subscribe({
            next: () => {
              updatedCount++;
              if (updatedCount + errorCount === total) {
                this.selectedClasses.clear();
                this.selectAll = false;
                this.showBulkUpdateModal = false;
                this.loadClasses();
                if (errorCount === 0) {
                  this.showToast(`${updatedCount} class(es) updated successfully!`, 'success');
                } else {
                  this.showToast(`${updatedCount} updated, ${errorCount} failed`, 'error');
                }
              }
            },
            error: () => {
              errorCount++;
              if (updatedCount + errorCount === total) {
                this.showBulkUpdateModal = false;
                this.loadClasses();
                this.showToast(`${updatedCount} updated, ${errorCount} failed`, 'error');
              }
            }
          });
        });
      }
    );
  }


  showAssignForm = false;
  allTeachers: any[] = [];
  classAssignments: any[] = [];
  newAssignment = { teacherId: '', subjectId: '' };

  toggleAssignForm(): void {
      this.showAssignForm = !this.showAssignForm;
      if (this.showAssignForm && this.allTeachers.length === 0) {
          this.adminService.getAllTeachers({ limit: 1000 }).subscribe({
              next: (res) => this.allTeachers = res.teachers || []
          });
      }
  }

  saveAssignment(): void {
      const payload = {
          teacherId: this.newAssignment.teacherId,
          subjectId: this.newAssignment.subjectId,
          classId: this.currentClass._id
      };
      this.adminService.createTeacherAssignment(payload).subscribe({
          next: () => {
              this.showToast('Teacher assigned successfully', 'success');
              this.newAssignment = { teacherId: '', subjectId: '' };
              this.showAssignForm = false;
              this.refreshClassDetails();
          },
          error: (err) => {
              console.error('Error assigning teacher:', err);
              this.showToast(err.error?.message || 'Failed to assign teacher', 'error');
          }
      });
  }

  removeAssignment(teacherId: string, subjectId: string): void {
      const assignmentsToDelete = this.classAssignments.filter((a: any) => {
          const tId = a.teacherId?._id || a.teacherId;
          const sId = a.subjectId?._id || a.subjectId;
          return String(tId) === String(teacherId) && String(sId) === String(subjectId);
      });

      if (assignmentsToDelete.length > 0) {
          if (confirm('Are you sure you want to remove this assignment?')) {
              let deletedCount = 0;
              let errorCount = 0;
              assignmentsToDelete.forEach((assignment) => {
                  this.adminService.deleteTeacherAssignment(assignment._id).subscribe({
                      next: () => {
                          deletedCount++;
                          if (deletedCount + errorCount === assignmentsToDelete.length) {
                              this.showToast('Assignment removed', 'success');
                              this.refreshClassDetails();
                          }
                      },
                      error: (err) => {
                          errorCount++;
                          this.showToast(err.error?.message || 'Failed to remove', 'error');
                          if (deletedCount + errorCount === assignmentsToDelete.length) {
                              this.refreshClassDetails();
                          }
                      }
                  });
              });
          }
      } else {
          this.showToast('Assignment record not found', 'error');
      }
  }

  viewClassStudents(classData: any): void {
    this.currentClass = classData;
    this.showStudentsModal = true;
    this.activeTab = 'students';
    this.classStudents = [];
    this.classSubjects = [];
    this.classTeachers = [];
    this.showAssignForm = false;
    this.classAssignments = [];

    this.refreshClassDetails();
  }

  refreshClassDetails(): void {
    if (this.currentClass) {
      this.adminService.getClassMembers(this.currentClass._id).subscribe({
        next: (res) => {
          this.classStudents = res.students || [];
          this.classSubjects = res.subjects || [];
          this.classTeachers = res.teachers || [];
        },
        error: (err) => {
          console.error('Error reloading class members:', err);
        }
      });
      // Also fetch assignments for precise deletion mapping
      this.adminService.getAllTeacherAssignments({ classId: this.currentClass._id, limit: 1000 }).subscribe({
        next: (res) => this.classAssignments = res.assignments || [],
        error: (err) => console.error('Error fetching assignments:', err)
      });
    }
  }

  getAssignedTeacherForSubject(subjectId: string): string {
    const teacher = this.classTeachers.find(t => 
       t.assignedSubjects?.some((sub: any) => (sub._id || sub) === subjectId)
    );
    return teacher ? teacher.userId?.name : 'Not Assigned';
  }

  editStudent(student: any): void {
    this.showStudentsModal = false;
    this.studentFormModal.open(student);
  }

  editTeacher(teacher: any): void {
    this.showStudentsModal = false;
    this.teacherFormModal.open(teacher);
  }

  editSubject(subject: any): void {
    this.showStudentsModal = false;
    this.subjectFormModal.open(subject);
  }

  onEditSave(): void {
    this.showStudentsModal = true;
    this.refreshClassDetails();
  }

  onEditCancel(): void {
    this.showStudentsModal = true;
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
