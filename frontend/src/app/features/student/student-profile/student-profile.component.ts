import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../../core/services/auth.service';
import { StudentService } from '../../../core/services/student.service';

@Component({
  selector: 'app-student-profile',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './student-profile.component.html',
  styleUrls: ['./student-profile.component.css']
})
export class StudentProfileComponent implements OnInit {
  profile: any = null;
  loading = true;
  saving = false;
  showCurrentPassword = false;
  showNewPassword = false;
  showConfirmPassword = false;

  passwordMode = false;
  passwordForm = {
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  };

  // Toast notification state
  toastVisible = false;
  toastMessage = '';
  toastType: 'success' | 'error' = 'success';
  private toastTimeout: any;

  constructor(
    private authService: AuthService,
    private studentService: StudentService
  ) { }

  ngOnInit(): void {
    this.loadProfile();
  }

  loadProfile(): void {
    this.loading = true;
    this.studentService.getMyProfile().subscribe({
      next: (response: any) => {
        this.profile = response.student;
        this.loading = false;

        const currentUser = this.authService.getCurrentUser();
        if (currentUser) {
          currentUser.profile = this.profile;
          localStorage.setItem('user', JSON.stringify(currentUser));
        }
      },
      error: (err) => {
        console.error('Failed to fetch profile from API, falling back to local storage', err);
        const currentUser = this.authService.getCurrentUser();
        if (currentUser && currentUser.profile) {
          this.profile = currentUser.profile;
        }
        this.loading = false;
      }
    });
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
        this.loadProfile();
      },
      error: (err) => {
        this.saving = false;
        this.showToast(err.error?.message || 'Failed to change password', 'error');
      }
    });
  }

  // --- Toast ---
  showToast(message: string, type: 'success' | 'error'): void {
    this.toastMessage = message;
    this.toastType = type;
    this.toastVisible = true;
    clearTimeout(this.toastTimeout);
    this.toastTimeout = setTimeout(() => this.dismissToast(), 4000);
  }

  dismissToast(): void {
    this.toastVisible = false;
    clearTimeout(this.toastTimeout);
  }
}
