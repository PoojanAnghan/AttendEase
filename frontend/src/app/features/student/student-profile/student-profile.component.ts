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
  isEditing = false;
  
  editForm = {
    name: '',
    email: '',
    phone: '',
    parentPhone: ''
  };

  constructor(
    private authService: AuthService,
    private studentService: StudentService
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
      this.studentService.getMyProfile().subscribe({
        next: (response: any) => {
          this.profile = response.student;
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
      parentPhone: this.profile?.parentPhone || ''
    };
  }

  toggleEdit(): void {
    this.isEditing = !this.isEditing;
    if (!this.isEditing) {
      this.populateEditForm(); // Reset form if cancelled
    }
  }

  saveProfile(): void {
    this.studentService.updateMyProfile(this.editForm).subscribe({
      next: (response: any) => {
        this.profile = response.student;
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
