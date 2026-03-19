import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../../core/services/auth.service';
import { InstituteOwnerService } from '../../../core/services/institute-owner.service';

@Component({
    selector: 'app-institute-owner-dashboard',
    standalone: true,
    imports: [CommonModule, RouterModule, FormsModule],
    templateUrl: './institute-owner-dashboard.component.html',
    styleUrls: ['./institute-owner-dashboard.component.css']
})
export class InstituteOwnerDashboardComponent implements OnInit {
    user$ = this.authService.currentUser$;
    sidebarOpen = false;

    stats: any = {};
    institute: any = null;
    admins: any[] = [];
    showCreateAdminModal = false;

    newAdmin = { name: '', email: '', password: '', phone: '' };
    showAdminPassword = false;

    constructor(
        private authService: AuthService,
        private ownerService: InstituteOwnerService,
        private router: Router
    ) { }

    ngOnInit(): void {
        this.loadDashboard();
        this.loadInstitute();
        this.loadAdmins();
    }

    toggleSidebar(): void {
        this.sidebarOpen = !this.sidebarOpen;
    }

    closeSidebar(): void {
        this.sidebarOpen = false;
    }

    loadDashboard(): void {
        this.ownerService.getDashboardStats().subscribe({
            next: (res) => this.stats = res.stats,
            error: (err) => console.error('Failed to load stats', err),
        });
    }

    loadInstitute(): void {
        this.ownerService.getMyInstitute().subscribe({
            next: (res) => this.institute = res.institute,
            error: (err) => console.error('Failed to load institute', err),
        });
    }

    loadAdmins(): void {
        this.ownerService.getAllAdmins().subscribe({
            next: (res) => this.admins = res.admins,
            error: (err) => console.error('Failed to load admins', err),
        });
    }

    createAdmin(): void {
        this.ownerService.createAdmin(this.newAdmin).subscribe({
            next: () => {
                this.showCreateAdminModal = false;
                this.newAdmin = { name: '', email: '', password: '', phone: '' };
                this.showAdminPassword = false;
                this.loadAdmins();
                this.loadDashboard();
            },
            error: (err) => alert(err.error?.message || 'Failed to create admin'),
        });
    }

    toggleAdminPasswordVisibility(): void {
        this.showAdminPassword = !this.showAdminPassword;
    }

    deactivateAdmin(id: string): void {
        if (confirm('Are you sure you want to deactivate this admin?')) {
            this.ownerService.deactivateAdmin(id).subscribe({
                next: () => {
                    this.loadAdmins();
                    this.loadDashboard();
                },
                error: (err) => alert(err.error?.message || 'Failed to deactivate admin'),
            });
        }
    }

    reactivateAdmin(id: string): void {
        if (confirm('Are you sure you want to reactivate this admin?')) {
            this.ownerService.reactivateAdmin(id).subscribe({
                next: () => {
                    this.loadAdmins();
                    this.loadDashboard();
                },
                error: (err) => alert(err.error?.message || 'Failed to reactivate admin'),
            });
        }
    }

    logout(): void {
        this.authService.logout();
    }
}
