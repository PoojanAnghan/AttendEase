import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { roleGuard } from './core/guards/role.guard';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./features/landing/landing.component').then(m => m.LandingComponent)
  },
  {
    path: 'login',
    loadComponent: () => import('./features/auth/login/login.component').then(m => m.LoginComponent)
  },
  {
    path: 'login/admin',
    loadComponent: () => import('./features/auth/login/login.component').then(m => m.LoginComponent)
  },
  {
    path: 'login/faculty',
    loadComponent: () => import('./features/auth/login/login.component').then(m => m.LoginComponent)
  },
  {
    path: 'login/student',
    loadComponent: () => import('./features/auth/login/login.component').then(m => m.LoginComponent)
  },
  {
    path: 'superadmin',
    canActivate: [authGuard, roleGuard],
    data: { role: 'superadmin' },
    children: [
      {
        path: '',
        redirectTo: 'dashboard',
        pathMatch: 'full'
      },
      {
        path: 'dashboard',
        loadComponent: () => import('./features/superadmin/superadmin-dashboard/superadmin-dashboard.component').then(m => m.SuperadminDashboardComponent),
      },
      {
        path: 'institutes/:id/overview',
        loadComponent: () => import('./features/superadmin/institute-overview/institute-overview.component').then(m => m.InstituteOverviewComponent),
      },
    ],
  },

  {
    path: 'admin',
    canActivate: [authGuard, roleGuard],
    data: { role: 'admin' },
    loadComponent: () => import('./features/admin/admin-dashboard/admin-dashboard.component').then(m => m.AdminDashboardComponent),
    children: [
      {
        path: '',
        redirectTo: 'dashboard',
        pathMatch: 'full'
      },
      {
        path: 'dashboard',
        loadComponent: () => import('./features/admin/dashboard-home/dashboard-home.component').then(m => m.DashboardHomeComponent)
      },
      {
        path: 'admins',
        loadComponent: () => import('./features/admin/admin-management/admin-management.component').then(m => m.AdminManagementComponent)
      },
      {
        path: 'students',
        loadComponent: () => import('./features/admin/student-management/student-management.component').then(m => m.StudentManagementComponent)
      },
      {
        path: 'students/:id/attendance',
        loadComponent: () => import('./features/admin/student-attendance-view/student-attendance-view.component').then(m => m.StudentAttendanceViewComponent)
      },
      {
        path: 'teachers',
        loadComponent: () => import('./features/admin/teacher-management/teacher-management.component').then(m => m.TeacherManagementComponent)
      },
      {
        path: 'classes',
        loadComponent: () => import('./features/admin/class-management/class-management.component').then(m => m.ClassManagementComponent)
      },
      {
        path: 'subjects',
        loadComponent: () => import('./features/admin/subject-management/subject-management.component').then(m => m.SubjectManagementComponent)
      },
      {
        path: 'departments',
        loadComponent: () => import('./features/admin/department-management/department-management.component').then(m => m.DepartmentManagementComponent)
      },
      {
        path: 'courses',
        loadComponent: () => import('./features/admin/course-management/course-management.component').then(m => m.CourseManagementComponent)
      },
      {
        path: 'promotion',
        loadComponent: () => import('./features/admin/student-promotion/student-promotion.component').then(m => m.StudentPromotionComponent)
      },
      {
        path: 'promotion-history',
        loadComponent: () => import('./features/admin/promotion-history/promotion-history.component').then(m => m.PromotionHistoryComponent)
      },
      {
        path: 'profile',
        loadComponent: () => import('./features/admin/admin-profile/admin-profile.component').then(m => m.AdminProfileComponent)
      }
    ]
  },
  {
    path: 'teacher',
    canActivate: [authGuard, roleGuard],
    data: { role: 'teacher' },
    loadComponent: () => import('./features/teacher/teacher-dashboard/teacher-dashboard.component').then(m => m.TeacherDashboardComponent),
    children: [
      {
        path: '',
        redirectTo: 'dashboard',
        pathMatch: 'full'
      },
      {
        path: 'dashboard',
        loadComponent: () => import('./features/teacher/teacher-home/teacher-home.component').then(m => m.TeacherHomeComponent)
      },
      {
        path: 'profile',
        loadComponent: () => import('./features/teacher/teacher-profile/teacher-profile.component').then(m => m.TeacherProfileComponent)
      },
      {
        path: 'attendance',
        loadComponent: () => import('./features/teacher/mark-attendance/mark-attendance.component').then(m => m.MarkAttendanceComponent)
      },
      {
        path: 'filled-attendance',
        loadComponent: () => import('./features/teacher/filled-attendance/filled-attendance.component').then(m => m.FilledAttendanceComponent)
      },
      {
        path: 'lectures',
        loadComponent: () => import('./features/teacher/lecture-scheduling/lecture-scheduling.component').then(m => m.LectureSchedulingComponent)
      },
      {
        path: 'lectures/:id/mark-attendance',
        loadComponent: () => import('./features/teacher/mark-lecture-attendance/mark-lecture-attendance.component').then(m => m.MarkLectureAttendanceComponent)
      },
      {
        path: 'mark-attendance',
        loadComponent: () => import('./features/teacher/attendance-lectures/attendance-lectures.component').then(m => m.AttendanceLecturesComponent)
      },
      {
        path: 'reports',
        loadComponent: () => import('./features/teacher/attendance-reports/attendance-reports.component').then(m => m.AttendanceReportsComponent)
      },
      {
        path: 'students/:id/attendance',
        loadComponent: () => import('./features/teacher/student-attendance-view/student-attendance-view.component').then(m => m.TeacherStudentAttendanceViewComponent)
      }
    ]
  },
  {
    path: 'student',
    canActivate: [authGuard, roleGuard],
    data: { role: 'student' },
    loadComponent: () => import('./features/student/student-dashboard/student-dashboard.component').then(m => m.StudentDashboardComponent),
    children: [
      {
        path: '',
        redirectTo: 'dashboard',
        pathMatch: 'full'
      },
      {
        path: 'dashboard',
        loadComponent: () => import('./features/student/student-home/student-home.component').then(m => m.StudentHomeComponent)
      },
      {
        path: 'profile',
        loadComponent: () => import('./features/student/student-profile/student-profile.component').then(m => m.StudentProfileComponent)
      },
      {
        path: 'attendance',
        loadComponent: () => import('./features/student/view-attendance/view-attendance.component').then(m => m.ViewAttendanceComponent)
      },
      {
        path: 'lectures',
        loadComponent: () => import('./features/student/student-lectures/student-lectures.component').then(m => m.StudentLecturesComponent)
      }
    ]
  },
  {
    path: '**',
    redirectTo: '/login'
  }
];
