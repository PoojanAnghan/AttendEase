import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminService } from '../../../core/services/admin.service';

@Component({
    selector: 'app-department-form',
    standalone: true,
    imports: [CommonModule, FormsModule],
    templateUrl: './department-form.component.html',
    styleUrls: ['./department-form.component.css']
})
export class DepartmentFormComponent implements OnInit {
    @Output() save = new EventEmitter<void>();
    @Output() cancel = new EventEmitter<void>();

    showModal = false;
    isEdit = false;
    currentDepartmentId = '';
    originalName = '';

    // Toast notification state
    toastVisible = false;
    toastMessage = '';
    toastType: 'success' | 'error' = 'success';
    private toastTimer: any;

    departmentForm = {
        name: '',
        code: '',
        description: '',
        isActive: true
    };

    get canEditCode(): boolean {
        if (!this.isEdit) return true;
        return this.departmentForm.name !== this.originalName;
    }

    constructor(private adminService: AdminService) { }

    ngOnInit(): void { }

    open(dept?: any): void {
        this.showModal = true;
        if (dept) {
            this.isEdit = true;
            this.currentDepartmentId = dept._id;
            this.populateForm(dept);
        } else {
            this.isEdit = false;
            this.resetForm();
        }
    }

    close(): void {
        this.showModal = false;
        this.cancel.emit();
    }

    populateForm(dept: any): void {
        this.originalName = dept.name || '';
        this.departmentForm = {
            name: dept.name || '',
            code: dept.code || '',
            description: dept.description || '',
            isActive: dept.isActive !== undefined ? dept.isActive : true
        };
    }

    resetForm(): void {
        this.originalName = '';
        this.departmentForm = {
            name: '',
            code: '',
            description: '',
            isActive: true
        };
    }

    saveDepartment(): void {
        if (!this.departmentForm.name || !this.departmentForm.code) {
            this.showToast('Please fill in Name and Code', 'error');
            return;
        }

        if (this.isEdit) {
            this.adminService.updateDepartment(this.currentDepartmentId, this.departmentForm).subscribe({
                next: () => {
                    this.showModal = false;
                    this.save.emit();
                    this.showToast(`Department "${this.departmentForm.name}" updated successfully!`, 'success');
                },
                error: (err: any) => {
                    console.error(err);
                    this.showToast(err.error?.message || 'Error updating department', 'error');
                }
            });
        } else {
            this.adminService.createDepartment(this.departmentForm).subscribe({
                next: () => {
                    this.showModal = false;
                    this.save.emit();
                    this.showToast(`Department "${this.departmentForm.name}" created successfully!`, 'success');
                },
                error: (err: any) => {
                    console.error(err);
                    this.showToast(err.error?.message || 'Error creating department', 'error');
                }
            });
        }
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
