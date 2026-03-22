import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { TeacherService } from '../../../core/services/teacher.service';

@Component({
  selector: 'app-attendance-reports',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  template: `
    <div class="fade-in">
      <h2 class="mb-4 fw-bold">Attendance Reports</h2>
      
      <div class="card mb-4">
        <div class="card-body">
          <div class="row g-3">
            <div class="col-md-4">
              <label class="form-label fw-semibold">1. Select Subject</label>
              <select class="form-select" [(ngModel)]="selectedSubject" (change)="onSubjectChange()">
                <option value="">Choose Subject</option>
                <option *ngFor="let subject of subjects" [value]="subject._id">{{ subject.name }} ({{ subject.code }})</option>
              </select>
            </div>
            <div class="col-md-4">
              <label class="form-label fw-semibold">2. Select Class</label>
              <select class="form-select" [(ngModel)]="selectedClass" [disabled]="!selectedSubject">
                <option value="">Choose Class</option>
                <option *ngFor="let cls of availableClasses" [value]="cls._id">
                  {{ cls.name }} ({{ cls.semester }})
                </option>
              </select>
            </div>
            <div class="col-md-4">
              <label class="form-label">&nbsp;</label>
              <button class="btn btn-primary w-100" (click)="loadReport()" [disabled]="!selectedSubject || !selectedClass">
                Generate Report
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- Initial Placeholder -->
      <div class="card border-0 shadow-sm py-5 text-center" *ngIf="report.length === 0">
        <div class="card-body">
          <div class="mb-4">
            <i class="bi bi-file-earmark-text text-light" style="font-size: 4rem;"></i>
          </div>
          <h4 class="text-secondary fw-bold">No Report Generated</h4>
          <p class="text-muted mb-0">Please select a subject and class above, then click <strong>Generate Report</strong> to view student statistics.</p>
        </div>
      </div>

      <!-- Search and Report Results -->
      <div class="card shadow-sm border-0 overflow-hidden" *ngIf="report.length > 0">
        <div class="card-header bg-white py-3 border-0">
          <div class="row align-items-center">
            <div class="col-md-6">
              <h5 class="card-title mb-0 fw-bold">Student Statistics</h5>
            </div>
            <div class="col-md-6">
              <div class="input-group">
                <span class="input-group-text bg-light border-0"><i class="bi bi-search"></i></span>
                <input type="text" class="form-control bg-light border-0 shadow-none" 
                       placeholder="Search student by name..." [(ngModel)]="searchTerm">
              </div>
            </div>
          </div>
        </div>
        <div class="card-body p-0">
          <table class="table table-hover">
            <thead>
              <tr>
                <th>Roll No</th>
                <th>Name</th>
                <th>Total</th>
                <th>Present</th>
                <th>Absent</th>
                <th>Percentage</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let record of filteredReport">
                <td>{{ record.student?.rollNumber }}</td>
                <td>
                  <a [routerLink]="['/teacher/students', record.student?._id, 'attendance']" 
                     [queryParams]="{name: record.student?.userId?.name}"
                     class="text-primary text-decoration-none fw-medium"
                     style="cursor: pointer;">
                    {{ record.student?.userId?.name }}
                  </a>
                </td>
                <td>{{ record.total }}</td>
                <td><span class="badge bg-success">{{ record.present }}</span></td>
                <td><span class="badge bg-danger">{{ record.absent }}</span></td>
                <td>
                  <span class="badge" [ngClass]="getPercentageClass(record.percentage)">
                    {{ record.percentage }}%
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `
})
export class AttendanceReportsComponent implements OnInit {
  subjects: any[] = [];
  report: any[] = [];
  availableClasses: any[] = [];
  selectedSubject = '';
  selectedClass = '';
  searchTerm = '';

  constructor(private teacherService: TeacherService) { }

  ngOnInit(): void {
    this.teacherService.getMySubjects().subscribe({
      next: (res) => {
        this.subjects = res.subjects || [];
      }
    });
  }

  get filteredReport(): any[] {
    if (!this.searchTerm) return this.report;
    const term = this.searchTerm.toLowerCase();
    return this.report.filter(record => 
      record.student?.userId?.name?.toLowerCase().includes(term) ||
      record.student?.rollNumber?.toString().toLowerCase().includes(term)
    );
  }

  onSubjectChange(): void {
    this.selectedClass = '';
    const subject = this.subjects.find(s => s._id === this.selectedSubject);
    this.availableClasses = subject ? subject.classes : [];
    this.report = []; // Clear report when filters change
    this.searchTerm = '';
  }

  loadReport(): void {
    if (!this.selectedSubject || !this.selectedClass) return;

    this.teacherService.getAttendanceReport(this.selectedSubject, { classId: this.selectedClass }).subscribe({
      next: (res) => {
        this.report = res.report || [];
      }
    });
  }

  getPercentageClass(percentage: number | string | null | undefined): string {
    const p = Number(percentage);
    if (isNaN(p) || p == null) return 'bg-secondary';
    if (p >= 75) return 'bg-success';
    if (p >= 60) return 'bg-warning text-dark';
    return 'bg-danger';
  }
}
