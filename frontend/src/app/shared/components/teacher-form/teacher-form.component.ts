import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminService } from '../../../core/services/admin.service';

@Component({
  selector: 'app-teacher-form',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './teacher-form.component.html',
  styleUrls: ['./teacher-form.component.css']
})
export class TeacherFormComponent implements OnInit {
  @Output() save = new EventEmitter<void>();
  @Output() cancel = new EventEmitter<void>();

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

  ngOnInit(): void {}

  open(teacher?: any): void {
    this.showModal = true;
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
    if (!this.teacherForm.name || !this.teacherForm.email) {
      alert('Please fill in Name and Email fields');
      return;
    }

    if (!this.isEdit && !this.teacherForm.department) {
      alert('Please select a department');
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
