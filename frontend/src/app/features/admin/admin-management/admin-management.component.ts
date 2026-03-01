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
        this.showModal = true;
    }

    closeModal(): void {
        this.showModal = false;
    }

    createAdmin(): void {
        if (!this.newAdmin.name || !this.newAdmin.email) {
            this.error = 'Name and Email are required';
            return;
        }

        this.ownerService.createAdmin(this.newAdmin).subscribe({
            next: () => {
                this.success = 'Admin created successfully';
                this.showModal = false;
                this.loadAdmins();
                setTimeout(() => this.success = '', 3000);
            },
            error: (err) => {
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
}
