import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-teacher-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <div class="wrapper">
      <nav class="sidebar">
        <div class="sidebar-header p-4">
          <h4 class="text-white fw-bold">
            <i class="bi bi-clipboard-check me-2"></i>AttendEase
          </h4>
          <p class="text-white-50 mb-0 small">Teacher Panel</p>
        </div>
        <ul class="nav flex-column">
          <li class="nav-item">
            <a class="nav-link" routerLink="/teacher/dashboard" routerLinkActive="active">
              <i class="bi bi-speedometer2 me-2"></i>Dashboard
            </a>
          </li>
          <li class="nav-item">
            <a class="nav-link" routerLink="/teacher/profile" routerLinkActive="active">
              <i class="bi bi-person-circle me-2"></i>Profile
            </a>
          </li>
          <li class="nav-item">
            <a class="nav-link" routerLink="/teacher/mark-attendance" routerLinkActive="active">
              <i class="bi bi-clipboard2-check me-2"></i>Mark Attendance
            </a>
          </li>
          <li class="nav-item">
            <a class="nav-link" routerLink="/teacher/filled-attendance" routerLinkActive="active">
              <i class="bi bi-list-check me-2"></i>Filled Attendance
            </a>
          </li>
          <li class="nav-item">
            <a class="nav-link" routerLink="/teacher/lectures" routerLinkActive="active">
              <i class="bi bi-calendar-week me-2"></i>My Lectures
            </a>
          </li>
        </ul>
      </nav>

      <div class="main-content">
        <nav class="navbar navbar-expand-lg navbar-light bg-white border-bottom">
          <div class="container-fluid">
            <div class="ms-auto" *ngIf="user$ | async as user">
              <button class="btn btn-link dropdown-toggle" type="button" data-bs-toggle="dropdown">
                <i class="bi bi-person-circle fs-4"></i> {{ user.name }}
              </button>
              <ul class="dropdown-menu dropdown-menu-end">
                <li><a class="dropdown-item" routerLink="/teacher/profile"><i class="bi bi-person me-2"></i>My Profile</a></li>
                <li><hr class="dropdown-divider"></li>
                <li><a class="dropdown-item" (click)="logout()"><i class="bi bi-box-arrow-right me-2"></i>Logout</a></li>
              </ul>
            </div>
          </div>
        </nav>
        <div class="content-wrapper p-4">
          <router-outlet></router-outlet>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .wrapper { display: flex; min-height: 100vh; }
    .sidebar { width: 260px; position: fixed; top: 0; left: 0; height: 100vh; overflow-y: auto; background-color: #0f172a; }
    .main-content { flex: 1; margin-left: 260px; background-color: #f8f9fc; }
    .content-wrapper { min-height: calc(100vh - 73px); }
  `]
})
export class TeacherDashboardComponent {
  user$ = this.authService.currentUser$;

  constructor(private authService: AuthService) { }

  logout(): void {
    this.authService.logout();
  }
}
