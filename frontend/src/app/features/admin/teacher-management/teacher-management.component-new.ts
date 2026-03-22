import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminService } from '../../../core/services/admin.service';

@Component({
  selector: 'app-teacher-management',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './teacher-management.component.html',
  styleUrls: ['./teacher-management.component.css']
})
export class TeacherManagementComponent implements OnInit {
  teachers: any[] = [];
  loading = true;
  showModal = false;
  isEdit = false;
  currentTeacherId = '';
  
  teacherForm = {
    name: '',
    email: '',
    password: '',
    phone: '',
    employeeId: '',
    department: '',
    qualification: '',
    specialization: ''
  };

  constructor(private adminService: AdminService) {}

  ngOnInit(): void {
    this.loadTeachers();
  }

  loadTeachers(): void {
    this.loading = true;
    this.adminService.getAllTeachers().subscribe({
      next: (res) => {
        this.teachers = res.teachers || [];
        this.loading = false;
      }
    });
  }

  openAddModal(): void {
    this.isEdit = false;
    this.resetForm();
    this.showModal = true;
  }

  openEditModal(teacher: any): void {
    this.isEdit = true;
    this.currentTeacherId = teacher._id;
    this.teacherForm = {
      name: teacher.userId?.name || '',
      email: teacher.userId?.email || '',
      password: teacher.plainPassword || '',
      phone: teacher.userId?.phone || '',
      employeeId: teacher.employeeId || '',
      department: teacher.department || '',
      qualification: teacher.qualification || '',
      specialization: teacher.specialization || ''
    };
    this.showModal = true;
  }

  resetForm(): void {
    this.teacherForm = {
      name: '',
      email: '',
      password: '',
      phone: '',
      employeeId: '',
      department: '',
      qualification: '',
      specialization: ''
    };
  }

  saveTeacher(): void {
    if (this.isEdit) {
      this.adminService.updateTeacher(this.currentTeacherId, this.teacherForm).subscribe({
        next: () => {
          this.showModal = false;
          this.loadTeachers();
        },
        error: (err) => console.error(err)
      });
    } else {
      this.adminService.createTeacher(this.teacherForm).subscribe({
        next: () => {
          this.showModal = false;
          this.loadTeachers();
        },
        error: (err) => console.error(err)
      });
    }
  }

  deleteTeacher(id: string): void {
    if (confirm('Delete this teacher?')) {
      this.adminService.deleteTeacher(id).subscribe({
        next: () => this.loadTeachers(),
        error: (err) => console.error(err)
      });
    }
  }
}
