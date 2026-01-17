import { Component, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { AdminService } from '../../../core/services/admin.service';
import { StudentFormComponent } from '../../../shared/components/student-form/student-form.component';
import { TeacherFormComponent } from '../../../shared/components/teacher-form/teacher-form.component';
import { ClassFormComponent } from '../../../shared/components/class-form/class-form.component';
import { SubjectFormComponent } from '../../../shared/components/subject-form/subject-form.component';

@Component({
  selector: 'app-dashboard-home',
  standalone: true,
  imports: [CommonModule, RouterModule, StudentFormComponent, TeacherFormComponent, ClassFormComponent, SubjectFormComponent],
  templateUrl: './dashboard-home.component.html',
  styleUrls: ['./dashboard-home.component.css']
})
export class DashboardHomeComponent implements OnInit {
  @ViewChild('studentFormModal') studentFormModal!: StudentFormComponent;
  @ViewChild('teacherFormModal') teacherFormModal!: TeacherFormComponent;
  @ViewChild('classFormModal') classFormModal!: ClassFormComponent;
  @ViewChild('subjectFormModal') subjectFormModal!: SubjectFormComponent;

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

  openAddTeacherModal(): void {
    this.teacherFormModal.open();
  }

  openAddClassModal(): void {
    this.classFormModal.open();
  }

  openAddSubjectModal(): void {
    this.subjectFormModal.open();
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
