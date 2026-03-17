import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { InstituteOwnerService } from '../../../core/services/institute-owner.service';

@Component({
    selector: 'app-admin-management',
    standalone: true,
    imports: [CommonModule, FormsModule],
    templateUrl: './admin-management.component.html',
    styleUrls: ['./admin-management.component.css']
})
export class AdminManagementComponent implements OnInit {
    admins: any[] = [];
    loading = true;
    showModal = false;
    isEditMode = false;
    editAdminId = '';
    error = '';
    success = '';

    newAdmin = {
        name: '',
        email: '',
        password: '',
        phone: ''
    };

    constructor(private ownerService: InstituteOwnerService) { }

    ngOnInit(): void {
        this.loadAdmins();
    }

    loadAdmins(): void {
        this.loading = true;
        this.ownerService.getAllAdmins().subscribe({
            next: (res) => {
                this.admins = res.admins || [];
                this.loading = false;
            },
            error: (err) => {
                this.error = err.error?.message || 'Failed to load admins';
                this.loading = false;
            }
        });
    }

    openModal(): void {
        this.newAdmin = { name: '', email: '', password: '', phone: '' };
        this.error = '';
        this.success = '';
        this.isEditMode = false;
        this.editAdminId = '';
        this.showModal = true;
    }

    openEditModal(admin: any): void {
        this.newAdmin = {
            name: admin.name || '',
            email: admin.email || '',
            password: '',
            phone: admin.phone || ''
        };
        this.error = '';
        this.success = '';
        this.isEditMode = true;
        this.editAdminId = admin._id;
        this.showModal = true;
    }

    closeModal(): void {
        this.showModal = false;
        this.error = '';
        this.success = '';
    }

    createAdmin(): void {
        this.error = '';
        this.success = '';

        if (!this.newAdmin.name || !this.newAdmin.email) {
            this.error = 'Name and Email are required';
            return;
        }

        if (this.newAdmin.phone && !/^[0-9]{10}$/.test(this.newAdmin.phone)) {
            this.error = 'Phone number must be exactly 10 digits';
            return;
        }

        if (this.isEditMode) {
            const updateData: any = { name: this.newAdmin.name, phone: this.newAdmin.phone };
            if (this.newAdmin.password) updateData.password = this.newAdmin.password;
            this.ownerService.updateAdmin(this.editAdminId, updateData).subscribe({
                next: () => {
                    this.success = 'Admin updated successfully';
                    this.showModal = false;
                    this.loadAdmins();
                    setTimeout(() => this.success = '', 3000);
                },
                error: (err: any) => {
                    this.error = err.error?.message || 'Failed to update admin';
                }
            });
            return;
        }

        this.ownerService.createAdmin(this.newAdmin).subscribe({
            next: () => {
                this.success = 'Admin created successfully';
                this.showModal = false;
                this.loadAdmins();
                setTimeout(() => this.success = '', 3000);
            },
            error: (err: any) => {
                this.error = err.error?.message || 'Failed to create admin';
            }
        });
    }

    deactivateAdmin(id: string): void {
        if (confirm('Are you sure you want to deactivate this admin?')) {
            this.ownerService.deactivateAdmin(id).subscribe({
                next: () => {
                    this.success = 'Admin deactivated';
                    this.loadAdmins();
                    setTimeout(() => this.success = '', 3000);
                },
                error: (err) => {
                    this.error = err.error?.message || 'Failed to deactivate';
                }
            });
        }
    }

    // Delete Confirmation Modal State
    showConfirmModal = false;
    confirmTitle = '';
    confirmMessage = '';
    adminToDeleteId: string | null = null;

    reactivateAdmin(id: string): void {
        if (confirm('Are you sure you want to reactivate this admin?')) {
            this.ownerService.reactivateAdmin(id).subscribe({
                next: () => {
                    this.success = 'Admin reactivated';
                    this.loadAdmins();
                    setTimeout(() => this.success = '', 3000);
                },
                error: (err) => {
                    this.error = err.error?.message || 'Failed to reactivate';
                }
            });
        }
    }

    deleteAdmin(id: string): void {
        this.adminToDeleteId = id;
        this.confirmTitle = 'Delete Admin';
        this.confirmMessage = 'Are you sure you want to PERMANENTLY delete this admin? This action cannot be undone.';
        this.showConfirmModal = true;
    }

    closeConfirmModal(): void {
        this.showConfirmModal = false;
        this.adminToDeleteId = null;
    }

    deleteAdminConfirmed(): void {
        if (this.adminToDeleteId) {
            this.ownerService.deleteAdmin(this.adminToDeleteId).subscribe({
                next: () => {
                    this.success = 'Admin deleted permanently';
                    this.loadAdmins();
                    this.closeConfirmModal();
                    setTimeout(() => this.success = '', 3000);
                },
                error: (err) => {
                    this.error = err.error?.message || 'Failed to delete admin';
                    this.closeConfirmModal();
                }
            });
        }
    }
}
