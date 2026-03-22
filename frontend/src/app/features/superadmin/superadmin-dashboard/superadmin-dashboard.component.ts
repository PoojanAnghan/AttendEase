import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../../core/services/auth.service';
import { SuperAdminService } from '../../../core/services/superadmin.service';
import { Subject, Subscription } from 'rxjs';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';

@Component({
    selector: 'app-superadmin-dashboard',
    standalone: true,
    imports: [CommonModule, RouterModule, FormsModule],
    templateUrl: './superadmin-dashboard.component.html',
    styleUrls: ['./superadmin-dashboard.component.css']
})
export class SuperadminDashboardComponent implements OnInit, OnDestroy {
    user$ = this.authService.currentUser$;
    sidebarOpen = false;

    stats: any = {};
    institutes: any[] = [];
    showCreateModal = false;
    showOwnerModal = false;
    showEditModal = false;
    selectedInstituteId = '';

    editingInstitute: any = { _id: '', name: '', code: '', address: '', email: '', phone: '' };

    newInstitute = { name: '', code: '', address: '', email: '', phone: '' };
    newOwner = { name: '', email: '', password: '', phone: '' };
    showOwnerPassword = false;
    creatingNewInstitute = false;

    searchQuery: string = '';
    statusFilter: string = 'All';
    private searchSubject = new Subject<string>();
    private searchSubscription!: Subscription;

    constructor(
        private authService: AuthService,
        private superAdminService: SuperAdminService,
        private router: Router
    ) { }

    ngOnInit(): void {
        this.loadDashboard();
        this.loadInstitutes();

        this.searchSubscription = this.searchSubject.pipe(
            debounceTime(400),
            distinctUntilChanged()
        ).subscribe(() => {
            this.loadInstitutes();
        });
    }

    ngOnDestroy(): void {
        if (this.searchSubscription) {
            this.searchSubscription.unsubscribe();
        }
    }

    onSearchChange(): void {
        this.searchSubject.next(this.searchQuery);
    }

    onFilterChange(): void {
        this.loadInstitutes();
    }

    toggleSidebar(): void {
        this.sidebarOpen = !this.sidebarOpen;
    }

    closeSidebar(): void {
        this.sidebarOpen = false;
    }

    loadDashboard(): void {
        this.superAdminService.getDashboardStats().subscribe({
            next: (res) => this.stats = res.stats,
            error: (err) => console.error('Failed to load stats', err),
        });
    }

    loadInstitutes(): void {
        const params = {
            search: this.searchQuery,
            status: this.statusFilter
        };

        this.superAdminService.getAllInstitutes(params).subscribe({
            next: (res) => this.institutes = res.institutes,
            error: (err) => console.error('Failed to load institutes', err),
        });
    }

    openCreateModal(): void {
        this.newInstitute = { name: '', code: '', address: '', email: '', phone: '' };
        this.showCreateModal = true;
    }

    closeCreateModal(): void {
        this.showCreateModal = false;
        this.newInstitute = { name: '', code: '', address: '', email: '', phone: '' };
    }

    closeOwnerModal(): void {
        this.showOwnerModal = false;
        this.newOwner = { name: '', email: '', password: '', phone: '' };
        this.showOwnerPassword = false;
    }

    closeEditModal(): void {
        this.showEditModal = false;
        this.editingInstitute = { _id: '', name: '', code: '', address: '', email: '', phone: '' };
    }

    openOwnerModalForNewInstitute(): void {
        this.showCreateModal = false;
        this.creatingNewInstitute = true;
        this.showOwnerModal = true;
    }

    createInstituteAndOwner(): void {
        const payload = { ...this.newInstitute, owner: this.newOwner };
        this.superAdminService.createInstitute(payload).subscribe({
            next: () => {
                this.showOwnerModal = false;
                this.newInstitute = { name: '', code: '', address: '', email: '', phone: '' };
                this.newOwner = { name: '', email: '', password: '', phone: '' };
                this.loadInstitutes();
                this.loadDashboard();
            },
            error: (err) => alert(err.error?.message || 'Failed to create institute and owner'),
        });
    }

    openEditModal(institute: any): void {
        this.editingInstitute = { ...institute };
        this.showEditModal = true;
    }

    updateInstitute(): void {
        this.superAdminService.updateInstitute(this.editingInstitute._id, this.editingInstitute).subscribe({
            next: () => {
                this.showEditModal = false;
                this.editingInstitute = { _id: '', name: '', code: '', address: '', email: '', phone: '' };
                this.loadInstitutes();
                this.loadDashboard();
            },
            error: (err) => alert(err.error?.message || 'Failed to update institute'),
        });
    }

    openOwnerModal(instituteId: string): void {
        this.selectedInstituteId = instituteId;
        this.creatingNewInstitute = false;
        this.newOwner = { name: '', email: '', password: '', phone: '' };
        this.showOwnerPassword = false;
        this.showOwnerModal = true;
    }

    toggleOwnerPasswordVisibility(): void {
        this.showOwnerPassword = !this.showOwnerPassword;
    }

    submitOwnerForm(): void {
        if (this.creatingNewInstitute) {
            this.createInstituteAndOwner();
        } else {
            this.createOwner();
        }
    }

    createOwner(): void {
        this.superAdminService.createInstituteOwner(this.selectedInstituteId, this.newOwner).subscribe({
            next: () => {
                this.showOwnerModal = false;
                this.newOwner = { name: '', email: '', password: '', phone: '' };
                this.loadInstitutes();
            },
            error: (err) => alert(err.error?.message || 'Failed to create owner'),
        });
    }

    deactivateInstitute(id: string): void {
        if (confirm('Are you sure you want to deactivate this institute? All its users will be deactivated.')) {
            this.superAdminService.deactivateInstitute(id).subscribe({
                next: () => {
                    this.loadInstitutes();
                    this.loadDashboard();
                },
                error: (err) => alert(err.error?.message || 'Failed to deactivate'),
            });
        }
    }

    reactivateInstitute(id: string): void {
        if (confirm('Reactivate this institute and all its users?')) {
            this.superAdminService.reactivateInstitute(id).subscribe({
                next: () => {
                    this.loadInstitutes();
                    this.loadDashboard();
                },
                error: (err) => alert(err.error?.message || 'Failed to reactivate'),
            });
        }
    }

    deleteInstitute(id: string): void {
        if (confirm('DANGER: Are you sure you want to permanently delete this institute and ALL its associated data? This action cannot be undone.')) {
            const doubleCheck = prompt('Type "DELETE" to confirm permanent deletion:');
            if (doubleCheck === 'DELETE') {
                this.superAdminService.deleteInstitute(id).subscribe({
                    next: () => {
                        this.loadInstitutes();
                        this.loadDashboard();
                    },
                    error: (err) => alert(err.error?.message || 'Failed to delete institute'),
                });
            }
        }
    }

    logout(): void {
        this.authService.logout();
    }
}
