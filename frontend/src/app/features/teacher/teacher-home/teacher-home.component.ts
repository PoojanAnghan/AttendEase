import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TeacherService } from '../../../core/services/teacher.service';

@Component({
  selector: 'app-teacher-home',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="fade-in">
      <h2 class="mb-4 fw-bold">Teacher Dashboard</h2>
      
      <div class="row g-4">
        <div class="col-md-6">
          <div class="card dashboard-card success">
            <div class="card-body">
              <h5 class="fw-bold"><i class="bi bi-book me-2"></i>My Subjects</h5>
              <h2 class="display-4 fw-bold">{{ subjects.length }}</h2>
            </div>
          </div>
        </div>
        <div class="col-md-6">
          <div class="card dashboard-card info">
            <div class="card-body">
              <h5 class="fw-bold"><i class="bi bi-calendar-check me-2"></i>Today's Classes</h5>
              <h2 class="display-4 fw-bold">{{ subjects.length }}</h2>
            </div>
          </div>
        </div>
      </div>

      <div class="card mt-4">
        <div class="card-header bg-white">
          <h5 class="mb-0 fw-bold">My Subjects</h5>
        </div>
        <div class="card-body">
          <div class="list-group">
            <div class="list-group-item" *ngFor="let subject of subjects">
              <div class="d-flex justify-content-between align-items-center">
                <div>
                  <h6 class="mb-1 fw-bold">{{ subject.name }}</h6>
                  <small class="text-muted">{{ subject.code }} - {{ subject.class?.name }}</small>
                </div>
                <span class="badge bg-primary">{{ subject.credits }} Credits</span>
              </div>
            </div>
            <div *ngIf="subjects.length === 0" class="text-center text-muted py-3">
              No subjects assigned yet
            </div>
          </div>
        </div>
      </div>
    </div>
  `
})
export class TeacherHomeComponent implements OnInit {
  subjects: any[] = [];

  constructor(private teacherService: TeacherService) {}

  ngOnInit(): void {
    this.teacherService.getMySubjects().subscribe({
      next: (res) => {
        this.subjects = res.subjects || [];
      }
    });
  }
}
