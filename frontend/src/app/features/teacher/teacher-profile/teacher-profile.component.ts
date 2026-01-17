import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../../core/services/auth.service';
import { TeacherService } from '../../../core/services/teacher.service';

@Component({
  selector: 'app-teacher-profile',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './teacher-profile.component.html',
  styleUrls: ['./teacher-profile.component.css']
})
export class TeacherProfileComponent implements OnInit {
  profile: any = null;
  loading = true;
  isEditing = false;
  
  editForm = {
    name: '',
    email: '',
    phone: '',
    department: '',
    qualification: ''
  };

  constructor(
    private authService: AuthService,
    private teacherService: TeacherService
  ) {}

  ngOnInit(): void {
    this.loadProfile();
  }

  loadProfile(): void {
    this.loading = true;
    const currentUser = this.authService.getCurrentUser();
    
    if (currentUser && currentUser.profile) {
      this.profile = currentUser.profile;
      this.populateEditForm();
      this.loading = false;
    } else {
      // If profile not in localStorage, fetch from API
      this.teacherService.getMyProfile().subscribe({
        next: (response: any) => {
          this.profile = response.teacher;
          this.populateEditForm();
          this.loading = false;
        },
        error: (err) => {
          console.error(err);
          this.loading = false;
        }
      });
    }
  }

  populateEditForm(): void {
    this.editForm = {
      name: this.profile?.name || '',
      email: this.profile?.email || '',
      phone: this.profile?.phone || '',
      department: this.profile?.department || '',
      qualification: this.profile?.qualification || ''
    };
  }

  toggleEdit(): void {
    this.isEditing = !this.isEditing;
    if (!this.isEditing) {
      this.populateEditForm(); // Reset form if cancelled
    }
  }

  saveProfile(): void {
    this.teacherService.updateMyProfile(this.editForm).subscribe({
      next: (response: any) => {
        this.profile = response.teacher;
        this.isEditing = false;
        alert('Profile updated successfully!');
      },
      error: (err) => {
        console.error(err);
        alert('Error updating profile');
      }
    });
  }
}
