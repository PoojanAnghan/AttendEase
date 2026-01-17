import { Component, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { AdminService } from '../../../core/services/admin.service';
import { StudentFormComponent } from '../../../shared/components/student-form/student-form.component';

@Component({
  selector: 'app-dashboard-home',
  standalone: true,
  imports: [CommonModule, RouterModule, StudentFormComponent],
  templateUrl: './dashboard-home.component.html',
  styleUrls: ['./dashboard-home.component.css']
})
export class DashboardHomeComponent implements OnInit {
  @ViewChild('studentFormModal') studentFormModal!: StudentFormComponent;

  stats = {
    totalStudents: 0,
    totalTeachers: 0,
    totalClasses: 0,
    totalSubjects: 0,
    attendancePercentage: 0
  };
  loading = true;

  constructor(private adminService: AdminService) { }

  ngOnInit(): void {
    this.loadDashboardData();
  }

  openAddStudentModal(): void {
    this.studentFormModal.open();
  }

  loadDashboardData(): void {
    this.loading = true;

    // Load all stats using subscriptions
    let completed = 0;
    const checkComplete = () => {
      completed++;
      if (completed === 5) this.loading = false;
    };

    this.adminService.getAllStudents().subscribe({
      next: (students) => { this.stats.totalStudents = students.count || 0; checkComplete(); },
      error: () => checkComplete()
    });
    this.adminService.getAllTeachers().subscribe({
      next: (teachers) => { this.stats.totalTeachers = teachers.count || 0; checkComplete(); },
      error: () => checkComplete()
    });
    this.adminService.getAllClasses().subscribe({
      next: (classes) => { this.stats.totalClasses = classes.count || 0; checkComplete(); },
      error: () => checkComplete()
    });
    this.adminService.getAllSubjects().subscribe({
      next: (subjects) => { this.stats.totalSubjects = subjects.count || 0; checkComplete(); },
      error: () => checkComplete()
    });
    this.adminService.getAttendanceStats().subscribe({
      next: (attendance) => { this.stats.attendancePercentage = attendance.stats?.percentage || 0; checkComplete(); },
      error: () => checkComplete()
    });
  }
}
