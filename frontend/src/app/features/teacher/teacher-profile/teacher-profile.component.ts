import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TeacherService } from '../../../core/services/teacher.service';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-teacher-profile',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './teacher-profile.component.html',
  styleUrl: './teacher-profile.component.css'
})
export class TeacherProfileComponent implements OnInit {
  profile: any = null;
  loading: boolean = true;
  saving: boolean = false;
  showCurrentPassword = false;
  showNewPassword = false;
  showConfirmPassword = false;

  isEditing: boolean = false;
  passwordMode: boolean = false;

  editForm: any = {
    name: '',
    email: '',
    phone: '',
    department: '',
    qualification: ''
  };

  passwordForm = { currentPassword: '', newPassword: '', confirmPassword: '' };

  // Toast
  toastVisible = false;
  toastMessage = '';
  toastType: 'success' | 'error' = 'success';
  private toastTimeout: any;

  constructor(
    private teacherService: TeacherService,
    private authService: AuthService
  ) { }

  ngOnInit(): void {
    this.loadProfile();
  }

  loadProfile(): void {
    this.loading = true;

    // Always fetch latest from API to ensure populated fields like department are correct
    this.teacherService.getMyProfile().subscribe({
      next: (response: any) => {
        this.profile = response.teacher;
        this.populateEditForm();
        this.loading = false;

        // Optionally update the cached user profile if needed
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
          this.populateEditForm();
        }
        this.loading = false;
      }
    });
  }

  populateEditForm(): void {
    let deptValue = this.formatDepartment(this.profile?.department);
    this.editForm = {
      name: this.profile?.userId?.name || this.profile?.name || '',
      email: this.profile?.userId?.email || this.profile?.email || '',
      phone: this.profile?.phone || '',
      department: deptValue === 'Not assigned' ? '' : deptValue,
      qualification: this.profile?.qualification || ''
    };
  }

  formatDepartment(departments: any): string {
    if (!departments || (Array.isArray(departments) && departments.length === 0)) return 'Not assigned';
    if (Array.isArray(departments)) {
      return departments.map(d => d.name || d).join(', ');
    }
    return departments.name || departments || 'Not assigned';
  }

  toggleEdit(): void {
    this.isEditing = !this.isEditing;
    if (!this.isEditing) {
      this.populateEditForm();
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
    this.saving = true;
    this.teacherService.updateMyProfile(this.editForm).subscribe({
      next: (response: any) => {
        this.profile = response.teacher;
        this.isEditing = false;
        this.saving = false;
        this.showToast('Profile updated successfully', 'success');

        // Update user name in local storage if changed
        const currentUser = this.authService.getCurrentUser();
        if (currentUser) {
          currentUser.name = this.editForm.name;
          currentUser.profile = this.profile;
          localStorage.setItem('user', JSON.stringify(currentUser));
        }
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

        // Re-fetch profile to get the newly mapped empty passwords or hash updates
        this.loadProfile();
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
    clearTimeout(this.toastTimeout);
  }
}
