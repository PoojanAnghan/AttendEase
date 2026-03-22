import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminService } from '../../../core/services/admin.service';
import { CourseFormComponent } from '../../../shared/components/course-form/course-form.component';
import { SubjectFormComponent } from '../../../shared/components/subject-form/subject-form.component';
import { PaginationComponent } from '../../../shared/components/pagination/pagination.component';
import { Pagination } from '../../../core/models/pagination.model';
import { ViewChild } from '@angular/core';
import { CourseOverviewModalComponent } from './components/course-overview-modal/course-overview-modal.component';

@Component({
    selector: 'app-course-management',
    standalone: true,
    imports: [CommonModule, FormsModule, CourseFormComponent, PaginationComponent, SubjectFormComponent, CourseOverviewModalComponent],

    templateUrl: './course-management.component.html',
    styleUrls: ['./course-management.component.css']
})
export class CourseManagementComponent implements OnInit {
    @ViewChild('subjectFormModal') subjectFormModal!: SubjectFormComponent;

    courses: any[] = [];
    filteredCourses: any[] = [];
    departments: any[] = [];
    deptFilter = '';
    searchQuery = '';
    isLoading = false;
    pagination?: Pagination;
    currentPage = 1;
    pageSize = 50;


    // For selecting multiple courses
    selectedCourses: string[] = [];
    selectAll = false;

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

    // View Details Modal State
    showViewModal = false;
    loadingView = false;
    viewingCourse: any = null;
    courseSummary: any = null;

    constructor(private adminService: AdminService) { }

    ngOnInit(): void {
        this.loadDepartments();
        this.loadCourses();
    }

    loadDepartments(): void {
        this.adminService.getAllDepartments({ activeOnly: true }).subscribe({
            next: (res: any) => {
                this.departments = res.departments || [];
            },
            error: (err: any) => console.error('Error loading departments:', err)
        });
    }

    loadCourses(): void {
        this.isLoading = true;
        const params: any = {};
        if (this.deptFilter) params.department = this.deptFilter;
        params.page = this.currentPage;
        params.limit = this.pageSize;

        this.adminService.getAllCourses(params).subscribe({
            next: (res: any) => {
                this.courses = res.courses || [];
                this.applySearchFilter();
                this.pagination = res.pagination;
                this.isLoading = false;
            },
            error: (err: any) => {
                console.error('Error loading courses:', err);
                this.isLoading = false;
            }
        });
    }

    applySearchFilter(): void {
        if (!this.searchQuery) {
            this.filteredCourses = [...this.courses];
        } else {
            const query = this.searchQuery.toLowerCase();
            this.filteredCourses = this.courses.filter(c => 
                c.name.toLowerCase().includes(query) || 
                c.code.toLowerCase().includes(query)
            );
        }
        this.updateSelectAllState();
    }

    applyFilter(): void {
        this.applySearchFilter();
        this.clearSelection();
    }

    onDepartmentFilterChange(): void {
        this.clearSelection();
        this.currentPage = 1;
        this.loadCourses();
    }

    onPageChange(page: number): void {
        this.currentPage = page;
        this.loadCourses();
    }


    // Selection Logic
    toggleSelection(courseId: string): void {
        const index = this.selectedCourses.indexOf(courseId);
        if (index > -1) {
            this.selectedCourses.splice(index, 1);
        } else {
            this.selectedCourses.push(courseId);
        }
        this.updateSelectAllState();
    }

    toggleSelectAll(): void {
        if (this.selectAll) {
            this.selectedCourses = this.filteredCourses.map(c => c._id);
        } else {
            this.selectedCourses = [];
        }
    }

    updateSelectAllState(): void {
        this.selectAll = this.filteredCourses.length > 0 &&
            this.selectedCourses.length === this.filteredCourses.length;
    }

    clearSelection(): void {
        this.selectedCourses = [];
        this.selectAll = false;
    }

    // Actions
    deleteCourse(id: string): void {
        const course = this.courses.find(c => c._id === id);
        const courseName = course?.name || course?.code || 'this course';

        this.openConfirmModal(
            'Delete Course',
            'Are you sure you want to delete this course?',
            [courseName],
            () => {
                this.adminService.deleteCourse(id).subscribe({
                    next: () => {
                        this.showToast(`Course "${courseName}" deleted successfully!`, 'success');
                        this.loadCourses();
                    },
                    error: (err: any) => {
                        console.error('Error deleting course:', err);
                        this.showToast(err.error?.message || 'Error deleting course', 'error');
                    }
                });
            }
        );
    }

    deleteSelected(): void {
        if (this.selectedCourses.length === 0) {
            this.showToast('Please select courses to delete', 'error');
            return;
        }

        const count = this.selectedCourses.length;
        const selectedNames = this.courses
            .filter(c => this.selectedCourses.includes(c._id))
            .map(c => c.name || c.code);

        this.openConfirmModal(
            'Delete Courses',
            `Are you sure you want to delete ${count} course(s)?`,
            selectedNames,
            () => {
                let deletedCount = 0;
                let errorCount = 0;
                const total = this.selectedCourses.length;

                this.selectedCourses.forEach(id => {
                    this.adminService.deleteCourse(id).subscribe({
                        next: () => {
                            deletedCount++;
                            if (deletedCount + errorCount === total) {
                                this.loadCourses();
                                if (errorCount > 0) {
                                    this.showToast(`Deleted ${deletedCount} course(s). Failed to delete ${errorCount}.`, 'error');
                                } else {
                                    this.showToast(`${deletedCount} course(s) deleted successfully!`, 'success');
                                }
                            }
                        },
                        error: () => {
                            errorCount++;
                            if (deletedCount + errorCount === total) {
                                this.loadCourses();
                                this.showToast(`Deleted ${deletedCount} course(s). Failed to delete ${errorCount}.`, 'error');
                            }
                        }
                    });
                });
            }
        );
    }

    // --- View Details Logic ---
    openViewModal(course: any): void {
        this.viewingCourse = course;
        this.showViewModal = true;
        this.loadCourseSummary(course._id);
    }

    loadCourseSummary(courseId: string = this.viewingCourse?._id): void {
        if (!courseId) return;
        this.loadingView = true;
        this.adminService.getCourseSummary(courseId).subscribe({
            next: (res: any) => {
                this.courseSummary = res;
                this.loadingView = false;
            },
            error: (err: any) => {
                console.error('Error loading course summary:', err);
                this.showToast('Failed to load course details', 'error');
                this.loadingView = false;
            }
        });
    }

    closeViewModal(): void {
        this.showViewModal = false;
        this.viewingCourse = null;
        this.courseSummary = null;
    }

    openAddSubjectModal(): void {
        if (this.viewingCourse && this.subjectFormModal) {
            this.subjectFormModal.openWithCourse(this.viewingCourse._id);
        }
    }

    deleteSubjectFromCourse(subjectId: string, subjectName: string): void {
        this.openConfirmModal(
            'Remove Subject',
            'Are you sure you want to remove this subject from the course? This action cannot be undone.',
            [subjectName],
            () => {
                this.adminService.deleteSubject(subjectId).subscribe({
                    next: () => {
                        this.showToast(`Subject "${subjectName}" removed successfully`, 'success');
                        this.loadCourseSummary(); // Refresh modal
                    },
                    error: (err: any) => {
                        console.error('Error removing subject:', err);
                        this.showToast(err.error?.message || 'Failed to remove subject', 'error');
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
