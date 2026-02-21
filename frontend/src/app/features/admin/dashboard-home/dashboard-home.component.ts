import { Component, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { AdminService } from '../../../core/services/admin.service';
import { AuthService } from '../../../core/services/auth.service';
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
    totalDepartments: 0,
    totalCourses: 0,
    attendancePercentage: 0
  };
  loading = true;
  userName = '';
  greeting = '';

  // Department-wise student breakdown
  departmentBreakdown: { name: string; count: number; percentage: number }[] = [];
  allStudents: any[] = [];

  constructor(
    private adminService: AdminService,
    private authService: AuthService
  ) { }

  ngOnInit(): void {
    this.setGreeting();
    this.authService.currentUser$.subscribe(user => {
      if (user) {
        this.userName = user.name?.split(' ')[0] || 'Admin';
      }
    });
    this.loadDashboardData();
  }

  setGreeting(): void {
    const hour = new Date().getHours();
    if (hour < 12) this.greeting = 'Good Morning';
    else if (hour < 17) this.greeting = 'Good Afternoon';
    else this.greeting = 'Good Evening';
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

    let completed = 0;
    const total = 7;
    const checkComplete = () => {
      completed++;
      if (completed === total) {
        this.loading = false;
        this.computeDepartmentBreakdown();
      }
    };

    this.adminService.getAllStudents().subscribe({
      next: (res) => {
        this.stats.totalStudents = res.count || 0;
        this.allStudents = res.students || [];
        checkComplete();
      },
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
    this.adminService.getAllDepartments().subscribe({
      next: (res) => {
        const depts = res.departments || res.data || res || [];
        this.stats.totalDepartments = Array.isArray(depts) ? depts.length : 0;
        checkComplete();
      },
      error: () => checkComplete()
    });
    this.adminService.getAllCourses().subscribe({
      next: (res) => {
        const courses = res.courses || res.data || res || [];
        this.stats.totalCourses = Array.isArray(courses) ? courses.length : 0;
        checkComplete();
      },
      error: () => checkComplete()
    });
  }

  computeDepartmentBreakdown(): void {
    if (!this.allStudents.length) return;
    const deptMap = new Map<string, number>();
    this.allStudents.forEach(s => {
      const deptName = s.department?.name || s.departmentId?.name || 'Unassigned';
      deptMap.set(deptName, (deptMap.get(deptName) || 0) + 1);
    });
    const total = this.allStudents.length;
    this.departmentBreakdown = Array.from(deptMap.entries())
      .map(([name, count]) => ({ name, count, percentage: Math.round((count / total) * 100) }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);
  }
}
