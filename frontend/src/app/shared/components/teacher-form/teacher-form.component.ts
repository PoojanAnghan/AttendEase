import { Component, EventEmitter, Input, OnInit, Output, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, NgForm } from '@angular/forms';
import { AdminService } from '../../../core/services/admin.service';

@Component({
  selector: 'app-teacher-form',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './teacher-form.component.html',
  styleUrls: ['./teacher-form.component.css']
})
export class TeacherFormComponent implements OnInit {
  @ViewChild('teacherNgForm') teacherNgForm!: NgForm;
  @Output() save = new EventEmitter<void>();
  @Output() cancel = new EventEmitter<void>();

  showModal = false;
  isEdit = false;
  currentTeacherId = '';
  departments: any[] = [];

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

  constructor(private adminService: AdminService) { }

  ngOnInit(): void {
    this.loadDepartments();
  }

  loadDepartments(): void {
    this.adminService.getAllDepartments().subscribe({
      next: (res) => {
        this.departments = res.departments || [];
      },
      error: (err) => console.error('Error loading departments:', err)
    });
  }

  open(teacher?: any): void {
    this.showModal = true;
    this.loadDepartments(); // Reload to ensure up-to-date
    if (teacher) {
      this.isEdit = true;
      this.currentTeacherId = teacher._id;
      this.populateForm(teacher);
    } else {
      this.isEdit = false;
      this.resetForm();
    }
  }

  close(): void {
    this.showModal = false;
    this.cancel.emit();
  }

  populateForm(teacher: any): void {
    const deptId = typeof teacher.department === 'object' ? teacher.department._id : teacher.department;
    this.teacherForm = {
      name: teacher.userId?.name || '',
      email: teacher.userId?.email || '',
      password: teacher.plainPassword || '',
      phone: teacher.userId?.phone || '',
      employeeId: teacher.employeeId || '',
      department: deptId || '',
      qualification: teacher.qualification || '',
      specialization: teacher.specialization || ''
    };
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
    if (this.teacherNgForm.invalid) {
      this.teacherNgForm.form.markAllAsTouched();
      return;
    }

    if (this.isEdit) {
      this.adminService.updateTeacher(this.currentTeacherId, this.teacherForm).subscribe({
        next: () => {
          this.showModal = false;
          this.save.emit();
          alert('Teacher updated successfully!');
        },
        error: (err) => {
          console.error('Error updating teacher:', err);
          alert(err.error?.message || 'Error updating teacher');
        }
      });
    } else {
      this.adminService.createTeacher(this.teacherForm).subscribe({
        next: () => {
          this.showModal = false;
          this.save.emit();
          alert('Teacher created successfully!');
        },
        error: (err) => {
          console.error('Error creating teacher:', err);
          alert(err.error?.message || 'Error creating teacher');
        }
      });
    }
  }
}
