import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../../core/services/auth.service';

@Component({
    selector: 'app-admin-profile',
    standalone: true,
    imports: [CommonModule, FormsModule],
    templateUrl: './admin-profile.component.html',
    styleUrl: './admin-profile.component.css'
})
export class AdminProfileComponent implements OnInit {
    user: any = null;
    editMode = false;
    passwordMode = false;
    saving = false;
    showCurrentPassword = false;
    showNewPassword = false;
    showConfirmPassword = false;

    editForm = { name: '', phone: '' };
    passwordForm = { currentPassword: '', newPassword: '', confirmPassword: '' };

    // Toast
    toastVisible = false;
    toastMessage = '';
    toastType: 'success' | 'error' = 'success';
    private toastTimeout: any;

    constructor(private authService: AuthService) { }

    ngOnInit(): void {
        this.authService.currentUser$.subscribe(user => {
            if (user) {
                this.user = user;
                this.editForm.name = user.name || '';
                this.editForm.phone = user.phone || '';
            }
        });
    }

    toggleEdit(): void {
        this.editMode = !this.editMode;
        if (this.editMode) {
            this.editForm.name = this.user.name || '';
            this.editForm.phone = this.user.phone || '';
        }
    }

    togglePasswordMode(): void {
        this.passwordMode = !this.passwordMode;
        this.passwordForm = { currentPassword: '', newPassword: '', confirmPassword: '' };
        this.showCurrentPassword = false;
        this.showNewPassword = false;
        this.showConfirmPassword = false;
    }

    toggleCurrentPasswordVisibility(): void {
        this.showCurrentPassword = !this.showCurrentPassword;
    }

    toggleNewPasswordVisibility(): void {
        this.showNewPassword = !this.showNewPassword;
    }

    toggleConfirmPasswordVisibility(): void {
        this.showConfirmPassword = !this.showConfirmPassword;
    }

    saveProfile(): void {
        if (!this.editForm.name.trim()) {
            this.showToast('Name is required', 'error');
            return;
        }
        this.saving = true;
        this.authService.updateProfile({
            name: this.editForm.name.trim(),
            phone: this.editForm.phone.trim()
        }).subscribe({
            next: () => {
                this.saving = false;
                this.editMode = false;
                this.showToast('Profile updated successfully', 'success');
            },
            error: (err) => {
                this.saving = false;
                this.showToast(err.error?.message || 'Failed to update profile', 'error');
            }
        });
    }

    changePassword(): void {
        if (!this.passwordForm.currentPassword || !this.passwordForm.newPassword) {
            this.showToast('All password fields are required', 'error');
            return;
        }
        if (this.passwordForm.newPassword.length < 6) {
            this.showToast('New password must be at least 6 characters', 'error');
            return;
        }
        if (this.passwordForm.newPassword !== this.passwordForm.confirmPassword) {
            this.showToast('New passwords do not match', 'error');
            return;
        }
        this.saving = true;
        this.authService.updateProfile({
            currentPassword: this.passwordForm.currentPassword,
            newPassword: this.passwordForm.newPassword
        }).subscribe({
            next: () => {
                this.saving = false;
                this.passwordMode = false;
                this.passwordForm = { currentPassword: '', newPassword: '', confirmPassword: '' };
                this.showToast('Password changed successfully', 'success');
            },
            error: (err) => {
                this.saving = false;
                this.showToast(err.error?.message || 'Failed to change password', 'error');
            }
        });
    }

    showToast(message: string, type: 'success' | 'error'): void {
        this.toastMessage = message;
        this.toastType = type;
        this.toastVisible = true;
        clearTimeout(this.toastTimeout);
        this.toastTimeout = setTimeout(() => this.dismissToast(), 4000);
    }

    dismissToast(): void {
        this.toastVisible = false;
    }
}
