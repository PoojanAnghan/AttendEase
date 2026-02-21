import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminService } from '../../../core/services/admin.service';
import { CourseFormComponent } from '../../../shared/components/course-form/course-form.component';

@Component({
    selector: 'app-course-management',
    standalone: true,
    imports: [CommonModule, FormsModule, CourseFormComponent],
    templateUrl: './course-management.component.html',
    styleUrls: ['./course-management.component.css']
})
export class CourseManagementComponent implements OnInit {
    courses: any[] = [];
    filteredCourses: any[] = [];
    deptFilter = '';
    searchQuery = '';
    isLoading = false;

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

    constructor(private adminService: AdminService) { }

    ngOnInit(): void {
        this.loadCourses();
    }

    loadCourses(): void {
        this.isLoading = true;
        this.adminService.getAllCourses().subscribe({
            next: (res) => {
                this.courses = res.courses;
                this.applyFilter();
                this.isLoading = false;
            },
            error: (err) => {
                console.error('Error loading courses:', err);
                this.isLoading = false;
            }
        });
    }

    applyFilter(): void {
        this.filteredCourses = this.courses.filter(course => {
            const matchSearch = (course.name.toLowerCase().includes(this.searchQuery.toLowerCase()) ||
                course.code.toLowerCase().includes(this.searchQuery.toLowerCase()));
            const matchDept = this.deptFilter ? (course.department?._id === this.deptFilter || course.department?.name === this.deptFilter) : true;
            return matchSearch && matchDept;
        });
        this.clearSelection();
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
                    error: (err) => {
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
