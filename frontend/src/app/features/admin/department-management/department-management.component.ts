import { Component, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminService } from '../../../core/services/admin.service';
import { DepartmentFormComponent } from '../../../shared/components/department-form/department-form.component';

@Component({
    selector: 'app-department-management',
    standalone: true,
    imports: [CommonModule, FormsModule, DepartmentFormComponent],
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
        this.adminService.getAllDepartments().subscribe({
            next: (res) => {
                this.departments = res.departments;
                this.applyFilters();
                this.loading = false;
            },
            error: (err: any) => {
                console.error('Error loading departments:', err);
                this.loading = false;
            }
        });
    }

    applyFilters(): void {
        this.filteredDepartments = this.departments.filter(dept => {
            const matchSearch = (dept.name.toLowerCase().includes(this.searchText.toLowerCase()) ||
                dept.code.toLowerCase().includes(this.searchText.toLowerCase()) ||
                (dept.description && dept.description.toLowerCase().includes(this.searchText.toLowerCase())));

            let matchStatus = true;
            if (this.filterStatus === 'active') matchStatus = dept.isActive;
            if (this.filterStatus === 'inactive') matchStatus = !dept.isActive;

            return matchSearch && matchStatus;
        });
        this.clearSelection();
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
