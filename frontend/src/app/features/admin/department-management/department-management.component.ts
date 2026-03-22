import { Component, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminService } from '../../../core/services/admin.service';
import { DepartmentFormComponent } from '../../../shared/components/department-form/department-form.component';
import { CourseFormComponent } from '../../../shared/components/course-form/course-form.component';
import { PaginationComponent } from '../../../shared/components/pagination/pagination.component';
import { Pagination } from '../../../core/models/pagination.model';


@Component({
    selector: 'app-department-management',
    standalone: true,
    imports: [CommonModule, FormsModule, DepartmentFormComponent, PaginationComponent, CourseFormComponent],

    templateUrl: './department-management.component.html',
    styleUrls: ['./department-management.component.css']
})
export class DepartmentManagementComponent implements OnInit {
    @ViewChild('departmentFormModal') departmentForm!: DepartmentFormComponent;

    departments: any[] = [];
    filteredDepartments: any[] = [];
    searchText = '';
    filterStatus = ''; // '' (all), 'active', 'inactive'
    loading = false;
    pagination?: Pagination;
    currentPage = 1;
    pageSize = 50;


    // Selection
    selectedDepartments: Set<string> = new Set();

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
        this.loadDepartments();
    }

    loadDepartments(): void {
        this.loading = true;
        const params: any = {};
        if (this.searchText) params.search = this.searchText;
        if (this.filterStatus) params.status = this.filterStatus;
        params.page = this.currentPage;
        params.limit = this.pageSize;

        this.adminService.getAllDepartments(params).subscribe({
            next: (res) => {
                this.departments = res.departments || [];
                this.filteredDepartments = [...this.departments];
                this.pagination = res.pagination;
                this.loading = false;
            },
            error: (err: any) => {
                console.error('Error loading departments:', err);
                this.loading = false;
            }
        });
    }

    applyFilters(): void {
        this.currentPage = 1;
        this.loadDepartments();
    }

    onPageChange(page: number): void {
        this.currentPage = page;
        this.loadDepartments();
    }


    // Modal Actions
    openAddModal(): void {
        this.departmentForm.open();
    }

    openEditModal(dept: any): void {
        this.departmentForm.open(dept);
    }

    // Selection Logic
    toggleSelection(deptId: string): void {
        if (this.selectedDepartments.has(deptId)) {
            this.selectedDepartments.delete(deptId);
        } else {
            this.selectedDepartments.add(deptId);
        }
    }

    clearSelection(): void {
        this.selectedDepartments.clear();
    }

    deleteDepartment(id: string): void {
        const dept = this.departments.find(d => d._id === id);
        const deptName = dept?.name || 'this department';

        this.openConfirmModal(
            'Delete Department',
            'Are you sure you want to delete this department?',
            [deptName],
            () => {
                this.adminService.deleteDepartment(id).subscribe({
                    next: () => {
                        this.showToast(`Department "${deptName}" deleted successfully!`, 'success');
                        this.loadDepartments();
                    },
                    error: (err: any) => {
                        console.error('Error deleting department:', err);
                        this.showToast(err.error?.message || 'Error deleting department', 'error');
                    }
                });
            }
        );
    }

    deleteSelected(): void {
        if (this.selectedDepartments.size === 0) {
            this.showToast('Please select departments to delete', 'error');
            return;
        }

        const count = this.selectedDepartments.size;
        const selectedNames = this.departments
            .filter(d => this.selectedDepartments.has(d._id))
            .map(d => d.name);

        this.openConfirmModal(
            'Delete Departments',
            `Are you sure you want to delete ${count} department(s)?`,
            selectedNames,
            () => {
                let deletedCount = 0;
                let errorCount = 0;
                const total = this.selectedDepartments.size;
                const idsToDelete = Array.from(this.selectedDepartments);

                idsToDelete.forEach(id => {
                    this.adminService.deleteDepartment(id).subscribe({
                        next: () => {
                            deletedCount++;
                            if (deletedCount + errorCount === total) {
                                this.loadDepartments();
                                if (errorCount > 0) {
                                    this.showToast(`Deleted ${deletedCount} department(s). Failed to delete ${errorCount}.`, 'error');
                                } else {
                                    this.showToast(`${deletedCount} department(s) deleted successfully!`, 'success');
                                }
                            }
                        },
                        error: (err: any) => {
                            errorCount++;
                            if (deletedCount + errorCount === total) {
                                this.loadDepartments();
                                this.showToast(`Deleted ${deletedCount} department(s). Failed to delete ${errorCount}.`, 'error');
                            }
                        }
                    });
                });
            }
        );
    }

    toggleStatus(department: any): void {
        const update = { isActive: !department.isActive };
        this.adminService.updateDepartment(department._id, update).subscribe({
            next: () => {
                this.loadDepartments();
                this.showToast(`Department "${department.name}" ${update.isActive ? 'activated' : 'deactivated'} successfully!`, 'success');
            },
            error: (err: any) => {
                console.error('Error updating status:', err);
                this.showToast('Failed to update status', 'error');
            }
        });
    }

    // --- View Modal ---
    showViewModal = false;
    loadingView = false;
    viewingDepartment: any = null;
    departmentCourses: any[] = [];

    // Course Form Lazy Loading State
    showCourseForm = false;
    courseFormComponentInstance!: CourseFormComponent;

    @ViewChild('courseFormModal') set courseFormObj(form: CourseFormComponent) {
        if (form && !this.courseFormComponentInstance) {
            this.courseFormComponentInstance = form;
            if (this.showCourseForm) {
                setTimeout(() => {
                    form.open();
                    form.courseForm.department = this.viewingDepartment?._id;
                });
            }
        }
    }

    openAddCourseForm(): void {
        this.showCourseForm = true;
        if (this.courseFormComponentInstance) {
            this.courseFormComponentInstance.open();
            this.courseFormComponentInstance.courseForm.department = this.viewingDepartment?._id;
        }
    }

    onCourseAdded(): void {
        if (this.viewingDepartment) {
            this.loadingView = true;
            this.adminService.getDepartmentSummary(this.viewingDepartment._id).subscribe({
                next: (res) => {
                    this.departmentCourses = res.summary || [];
                    this.loadingView = false;
                },
                error: (err: any) => {
                    console.error('Error reloading department summary:', err);
                    this.loadingView = false;
                }
            });
        }
    }

    openViewModal(dept: any): void {
        this.viewingDepartment = dept;
        this.showViewModal = true;
        this.loadingView = true;
        this.departmentCourses = [];

        this.adminService.getDepartmentSummary(dept._id).subscribe({
            next: (res) => {
                this.departmentCourses = res.summary || [];
                this.loadingView = false;
            },
            error: (err: any) => {
                console.error('Error loading department summary:', err);
                this.showToast('Failed to load department details', 'error');
                this.loadingView = false;
            }
        });
    }

    closeViewModal(): void {
        this.showViewModal = false;
        this.viewingDepartment = null;
        this.departmentCourses = [];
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
