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

    // Actions
    deleteDepartment(id: string): void {
        if (confirm('Are you sure you want to delete this department?')) {
            this.adminService.deleteDepartment(id).subscribe({
                next: () => {
                    this.loadDepartments();
                    alert('Department deleted successfully');
                },
                error: (err: any) => {
                    console.error('Error deleting department:', err);
                    alert(err.error?.message || 'Error deleting department');
                }
            });
        }
    }

    deleteSelected(): void {
        if (confirm(`Are you sure you want to delete ${this.selectedDepartments.size} departments?`)) {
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
                            alert(`Deleted ${deletedCount} departments.`);
                        }
                    },
                    error: (err: any) => {
                        errorCount++;
                        if (deletedCount + errorCount === total) {
                            this.loadDepartments();
                            alert(`Deleted ${deletedCount} departments. Failed to delete ${errorCount}.`);
                        }
                    }
                });
            });
        }
    }

    toggleStatus(department: any): void {
        const update = { isActive: !department.isActive };
        this.adminService.updateDepartment(department._id, update).subscribe({
            next: () => {
                this.loadDepartments();
            },
            error: (err: any) => {
                console.error('Error updating status:', err);
                alert('Failed to update status');
            }
        });
    }
}
