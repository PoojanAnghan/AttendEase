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
    searchTerm = '';
    showAdminPassword = false;

    get filteredAdmins(): any[] {
        if (!this.searchTerm) return this.admins;
        const term = this.searchTerm.toLowerCase();
        return this.admins.filter(admin => 
            (admin.name && admin.name.toLowerCase().includes(term)) ||
            (admin.email && admin.email.toLowerCase().includes(term)) ||
            (admin.phone && admin.phone.includes(term))
        );
    }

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
        this.showAdminPassword = false;
        this.showModal = true;
    }

    openEditModal(admin: any): void {
        this.newAdmin = {
            name: admin.name || '',
            email: admin.email || '',
            password: '',
            phone: admin.phone || '—'
        };
        this.error = '';
        this.success = '';
        this.isEditMode = true;
        this.editAdminId = admin._id;
        this.showAdminPassword = false;
        this.showModal = true;
    }

    closeModal(): void {
        this.showModal = false;
        this.error = '';
        this.success = '';
        this.showAdminPassword = false;
    }

    toggleAdminPasswordVisibility(): void {
        this.showAdminPassword = !this.showAdminPassword;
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
        this.adminActionId = id;
        this.confirmActionType = 'deactivate';
        this.confirmTitle = 'Deactivate Admin';
        this.confirmMessage = 'Are you sure you want to deactivate this admin? They will lose access to the system.';
        this.confirmButtonClass = 'btn-warning';
        this.confirmButtonText = 'Deactivate';
        this.showConfirmModal = true;
    }

    // Generic Confirmation Modal State
    showConfirmModal = false;
    confirmTitle = '';
    confirmMessage = '';
    confirmButtonClass = 'btn-danger';
    confirmButtonText = 'Confirm';
    adminActionId: string | null = null;
    confirmActionType: 'delete' | 'deactivate' | 'reactivate' | null = null;

    reactivateAdmin(id: string): void {
        this.adminActionId = id;
        this.confirmActionType = 'reactivate';
        this.confirmTitle = 'Reactivate Admin';
        this.confirmMessage = 'Are you sure you want to reactivate this admin? They will regain access to the system.';
        this.confirmButtonClass = 'btn-success';
        this.confirmButtonText = 'Reactivate';
        this.showConfirmModal = true;
    }

    deleteAdmin(id: string): void {
        this.adminActionId = id;
        this.confirmActionType = 'delete';
        this.confirmTitle = 'Delete Admin';
        this.confirmMessage = 'Are you sure you want to PERMANENTLY delete this admin? This action cannot be undone.';
        this.confirmButtonClass = 'btn-danger';
        this.confirmButtonText = 'Delete Permanently';
        this.showConfirmModal = true;
    }

    closeConfirmModal(): void {
        this.showConfirmModal = false;
        this.adminActionId = null;
        this.confirmActionType = null;
    }

    executeConfirmAction(): void {
        if (!this.adminActionId || !this.confirmActionType) return;

        const id = this.adminActionId;
        const action = this.confirmActionType;

        const handleSuccess = (msg: string) => {
            this.success = msg;
            this.loadAdmins();
            this.closeConfirmModal();
            setTimeout(() => this.success = '', 3000);
        };

        const handleError = (err: any, defaultMsg: string) => {
            this.error = err.error?.message || defaultMsg;
            this.closeConfirmModal();
        };

        if (action === 'delete') {
            this.ownerService.deleteAdmin(id).subscribe({
                next: () => handleSuccess('Admin deleted permanently'),
                error: (err) => handleError(err, 'Failed to delete admin')
            });
        } else if (action === 'deactivate') {
            this.ownerService.deactivateAdmin(id).subscribe({
                next: () => handleSuccess('Admin deactivated'),
                error: (err) => handleError(err, 'Failed to deactivate admin')
            });
        } else if (action === 'reactivate') {
            this.ownerService.reactivateAdmin(id).subscribe({
                next: () => handleSuccess('Admin reactivated'),
                error: (err) => handleError(err, 'Failed to reactivate admin')
            });
        }
    }
}
