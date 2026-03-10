import { Component, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminService } from '../../../core/services/admin.service';
import { SubjectFormComponent } from '../../../shared/components/subject-form/subject-form.component';
import { PaginationComponent } from '../../../shared/components/pagination/pagination.component';
import { Pagination } from '../../../core/models/pagination.model';


@Component({
  selector: 'app-subject-management',
  standalone: true,
  imports: [CommonModule, FormsModule, SubjectFormComponent, PaginationComponent],

  templateUrl: './subject-management.component.html',
  styleUrls: ['./subject-management.component.css']
})
export class SubjectManagementComponent implements OnInit {
  @ViewChild('subjectFormModal') subjectFormModal!: SubjectFormComponent;

  subjects: any[] = [];
  filteredSubjects: any[] = [];
  classes: any[] = [];
  loading = true;
  pagination?: Pagination;
  currentPage = 1;
  pageSize = 50;
  showBulkUpdateModal = false;
  searchText = '';
  filterDepartment = '';
  filterCourse = '';
  filterSemester = '';
  selectedSubjects: Set<string> = new Set();
  selectAll = false;
  showBulkClassDropdown = false;


  filteredBulkClasses: any[] = [];

  // Confirm modal state
  showConfirmModal = false;
  confirmTitle = '';
  confirmMessage = '';
  confirmDetails: string[] = [];
  confirmCallback: (() => void) | null = null;

  // Toast notification state
  toastVisible = false;
  toastMessage = '';
  toastType: 'success' | 'error' = 'success';
  private toastTimer: any;

  // subjectForm removed

  bulkUpdateForm = {
    department: '',
    classes: [] as string[],
    credits: null as number | null,
    semester: '' as string | number
  };

  constructor(private adminService: AdminService) { }

  ngOnInit(): void {
    this.loadClasses();
    this.loadSubjects();
  }

  loadClasses(): void {
    this.adminService.getAllClasses().subscribe({
      next: (classes) => {
        this.classes = classes.classes || [];
      }
    });
  }

  loadSubjects(): void {
    this.loading = true;

    const params: any = {};
    if (this.searchText) params.search = this.searchText;
    if (this.filterDepartment) params.department = this.filterDepartment;
    if (this.filterCourse) params.course = this.filterCourse;
    if (this.filterSemester) params.semester = this.filterSemester;
    params.page = this.currentPage;
    params.limit = this.pageSize;

    this.adminService.getAllSubjects(params).subscribe({
      next: (res) => {
        this.subjects = res.subjects || [];
        this.filteredSubjects = [...this.subjects];
        this.pagination = res.pagination;
        this.loading = false;
      }
    });
  }

  loadData(): void {
    this.loadSubjects();
  }

  onBulkDepartmentChange(): void {
    const dept = this.bulkUpdateForm.department;

    if (dept) {
      this.filteredBulkClasses = this.classes.filter(c => c.department?.name === dept);
      this.bulkUpdateForm.classes = this.bulkUpdateForm.classes.filter(id =>
        this.filteredBulkClasses.some(c => c._id === id)
      );
    } else {
      this.filteredBulkClasses = [...this.classes];
    }
  }

  // Toggle class selection (with auto department logic)
  toggleBulkClassSelection(classId: string, clsDepartmentName?: string): void {
    const index = this.bulkUpdateForm.classes.indexOf(classId);

    if (index > -1) {
      this.bulkUpdateForm.classes.splice(index, 1);
      if (this.bulkUpdateForm.classes.length === 0) {
        this.bulkUpdateForm.department = '';
        this.filteredBulkClasses = [...this.classes];
      }
    } else {
      this.bulkUpdateForm.classes.push(classId);

      // Auto-set department if none selected
      if (!this.bulkUpdateForm.department && clsDepartmentName) {
        this.bulkUpdateForm.department = clsDepartmentName;
        this.filteredBulkClasses = this.classes.filter(c => c.department?.name === clsDepartmentName);
      }
    }
  }

  applyFilters(): void {
    this.currentPage = 1;
    this.loadSubjects();
  }

  onPageChange(page: number): void {
    this.currentPage = page;
    this.loadSubjects();
  }


  getCourses(): string[] {
    const courses = this.subjects.map(s => s.course?.name).filter(Boolean);
    return [...new Set(courses)];
  }

  getDepartments(): string[] {
    const departments = this.subjects.map(s => s.department?.name).filter(Boolean);
    return [...new Set(departments)];
  }

  // toggleClassSelection removed (moved to child)
  // isClassSelected removed
  // getSelectedClassNames removed (moved to child for form, kept if needed for table display?) 

  // Checking if getSelectedClassNames is used for table display... no, table iterates classes.
  // Wait, `getSelectedClassNames` in component was used for the form dropdown text.
  // `getSelectedClassNames` takes an `isBulk` arg. If used for bulk update form, we need to keep `isBulk` part or separate it.

  // Let's check `bulkUpdateForm` usage. `bulkUpdateSubjects` uses `bulkUpdateForm`.
  // The original methods handled both subjectForm and bulkUpdateForm.
  // We need to keep the logic for `bulkUpdateForm` if we are not moving bulk update to shared component (which we are not).

  toggleClassSelection(classId: string, isBulk: boolean = false): void {
    const classesArray = this.bulkUpdateForm.classes; // Only for bulk now
    if (!isBulk) return; // subjectForm handled by child

    const index = classesArray.indexOf(classId);

    if (index > -1) {
      classesArray.splice(index, 1);
    } else {
      classesArray.push(classId);
    }
  }

  isClassSelected(classId: string, isBulk: boolean = false): boolean {
    if (!isBulk) return false;
    return this.bulkUpdateForm.classes.includes(classId);
  }

  getSelectedClassNames(isBulk: boolean = false): string {
    if (!isBulk) return '';
    const classesArray = this.bulkUpdateForm.classes;
    if (classesArray.length === 0) return 'Select Classes';
    if (classesArray.length === 1) {
      const cls = this.classes.find(c => c._id === classesArray[0]);
      return cls ? (cls.className || cls.name) : '1 class selected';
    }
    return `${classesArray.length} classes selected`;
  }

  toggleSelectAll(): void {
    if (this.selectAll) {
      this.filteredSubjects.forEach(s => this.selectedSubjects.add(s._id));
    } else {
      this.selectedSubjects.clear();
    }
  }

  toggleSelection(subjectId: string): void {
    if (this.selectedSubjects.has(subjectId)) {
      this.selectedSubjects.delete(subjectId);
    } else {
      this.selectedSubjects.add(subjectId);
    }
    this.selectAll = this.selectedSubjects.size === this.filteredSubjects.length;
  }

  deleteSelected(): void {
    if (this.selectedSubjects.size === 0) {
      this.showToast('Please select subjects to delete', 'error');
      return;
    }

    const count = this.selectedSubjects.size;
    const selectedNames = this.subjects
      .filter(s => this.selectedSubjects.has(s._id))
      .map(s => s.name || s.code);

    this.openConfirmModal(
      'Delete Subjects',
      `Are you sure you want to delete ${count} subject(s)?`,
      selectedNames,
      () => {
        let deletedCount = 0;
        const totalToDelete = this.selectedSubjects.size;

        Array.from(this.selectedSubjects).forEach(id => {
          this.adminService.deleteSubject(id).subscribe({
            next: () => {
              deletedCount++;
              if (deletedCount === totalToDelete) {
                this.showToast(`${deletedCount} subject(s) deleted successfully!`, 'success');
                this.selectedSubjects.clear();
                this.selectAll = false;
                this.loadData();
              }
            },
            error: (err) => {
              console.error(err);
              deletedCount++;
              if (deletedCount === totalToDelete) {
                this.showToast('Some subjects could not be deleted', 'error');
                this.selectedSubjects.clear();
                this.selectAll = false;
                this.loadData();
              }
            }
          });
        });
      }
    );
  }

  openAddModal(): void {
    this.subjectFormModal.open();
  }

  openEditModal(subject: any): void {
    this.subjectFormModal.open(subject);
  }

  // resetForm removed

  // saveSubject removed

  deleteSubject(id: string): void {
    const subject = this.subjects.find(s => s._id === id);
    const subjectName = subject?.name || subject?.code || 'this subject';

    this.openConfirmModal(
      'Delete Subject',
      `Are you sure you want to delete this subject?`,
      [subjectName],
      () => {
        this.adminService.deleteSubject(id).subscribe({
          next: () => {
            this.showToast(`Subject "${subjectName}" deleted successfully!`, 'success');
            this.loadData();
          },
          error: (err) => {
            console.error(err);
            this.showToast(err.error?.message || 'Error deleting subject', 'error');
          }
        });
      }
    );
  }

  openBulkUpdateModal(): void {
    this.bulkUpdateForm = {
      department: '',
      classes: [],
      credits: null,
      semester: ''
    };
    this.filteredBulkClasses = [...this.classes]; // show all classes initially
    this.showBulkUpdateModal = true;
  }

  bulkUpdateSubjects(): void {
    if (this.selectedSubjects.size === 0) {
      this.showToast('Please select subjects to update', 'error');
      return;
    }

    const updateData: any = {};
    if (this.bulkUpdateForm.department) updateData.department = this.bulkUpdateForm.department;
    if (this.bulkUpdateForm.classes && this.bulkUpdateForm.classes.length > 0) updateData.classes = this.bulkUpdateForm.classes;
    if (this.bulkUpdateForm.credits !== null) updateData.credits = this.bulkUpdateForm.credits;
    if (this.bulkUpdateForm.semester) updateData.semester = Number(this.bulkUpdateForm.semester);

    if (Object.keys(updateData).length === 0) {
      this.showToast('Please fill at least one field to update', 'error');
      return;
    }

    const count = this.selectedSubjects.size;
    const selectedNames = this.subjects
      .filter(s => this.selectedSubjects.has(s._id))
      .map(s => s.name || s.code);

    this.openConfirmModal(
      'Update Subjects',
      `Are you sure you want to update ${count} subject(s)?`,
      selectedNames,
      () => {
        let updatedCount = 0;
        const totalToUpdate = this.selectedSubjects.size;

        Array.from(this.selectedSubjects).forEach(id => {
          this.adminService.updateSubject(id, updateData).subscribe({
            next: () => {
              updatedCount++;
              if (updatedCount === totalToUpdate) {
                this.showToast(`${updatedCount} subject(s) updated successfully!`, 'success');
                this.selectedSubjects.clear();
                this.selectAll = false;
                this.showBulkUpdateModal = false;
                this.loadData();
              }
            },
            error: (err) => {
              console.error(err);
              updatedCount++;
              if (updatedCount === totalToUpdate) {
                this.showToast('Error updating some subjects', 'error');
                this.showBulkUpdateModal = false;
              }
            }
          });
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
