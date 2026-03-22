import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { StudentService } from '../../../core/services/student.service';

@Component({
  selector: 'app-student-home',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="fade-in">
      <h2 class="mb-4 fw-bold">Student Dashboard</h2>
      
      <div class="row g-4">
        <div class="col-md-4">
          <div class="card dashboard-card success text-center">
            <div class="card-body">
              <i class="bi bi-check-circle fs-1 text-success"></i>
              <h3 class="mt-3 mb-0 fw-bold">{{ stats.overall?.present || 0 }}</h3>
              <p class="text-muted mb-0">Present Lectures</p>
            </div>
          </div>
        </div>
        <div class="col-md-4">
          <div class="card dashboard-card danger text-center">
            <div class="card-body">
              <i class="bi bi-x-circle fs-1 text-danger"></i>
              <h3 class="mt-3 mb-0 fw-bold">{{ stats.overall?.absent || 0 }}</h3>
              <p class="text-muted mb-0">Absent Lectures</p>
            </div>
          </div>
        </div>
        <div class="col-md-4">
          <div class="card dashboard-card info text-center">
            <div class="card-body">
              <i class="bi bi-percent fs-1 text-info"></i>
              <h3 class="mt-3 mb-0 fw-bold">{{ stats.overall?.percentage || 0 }}%</h3>
              <p class="text-muted mb-0">Attendance</p>
            </div>
          </div>
        </div>
      </div>

      <div class="card mt-4">
        <div class="card-header bg-white">
          <h5 class="mb-0 fw-bold">Attendance Overview</h5>
        </div>
        <div class="card-body">
          <div class="row">
            <div class="col-md-6">
              <h6 class="text-muted mb-3">Overall Statistics</h6>
              <div class="mb-3">
                <div class="d-flex justify-content-between mb-1">
                  <span>Total Lectures</span>
                  <strong>{{ stats.overall?.total || 0 }}</strong>
                </div>
                <div class="progress" style="height: 25px;">
                  <div class="progress-bar bg-success" [style.width.%]="stats.overall?.percentage || 0">
                    {{ stats.overall?.percentage || 0 }}%
                  </div>
                </div>
              </div>
              <div class="alert alert-info">
                <strong>Note:</strong> Minimum 75% attendance required for exam eligibility.
              </div>
            </div>
            <div class="col-md-6">
              <h6 class="text-muted mb-3">Attendance Breakdown</h6>
              <ul class="list-group">
                <li class="list-group-item d-flex justify-content-between">
                  <span><i class="bi bi-check-circle text-success me-2"></i>Present</span>
                  <span class="badge bg-success">{{ stats.overall?.present || 0 }}</span>
                </li>
                <li class="list-group-item d-flex justify-content-between">
                  <span><i class="bi bi-x-circle text-danger me-2"></i>Absent</span>
                  <span class="badge bg-danger">{{ stats.overall?.absent || 0 }}</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  `
})
export class StudentHomeComponent implements OnInit {
  stats: any = {
    overall: null
  };

  constructor(private studentService: StudentService) {}

  ngOnInit(): void {
    this.studentService.getAttendanceStats().subscribe({
      next: (res) => {
        this.stats = res;
      }
    });
  }
}
