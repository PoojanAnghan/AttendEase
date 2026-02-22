import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TeacherService } from '../../../core/services/teacher.service';

@Component({
  selector: 'app-attendance-reports',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="fade-in">
      <h2 class="mb-4 fw-bold">Attendance Reports</h2>
      
      <div class="card mb-4">
        <div class="card-body">
          <div class="row g-3">
            <div class="col-md-6">
              <label>Select Subject</label>
              <select class="form-select" [(ngModel)]="selectedSubject">
                <option value="">Choose Subject</option>
                <option *ngFor="let subject of subjects" [value]="subject._id">{{ subject.name }}</option>
              </select>
            </div>
            <div class="col-md-6">
              <label>&nbsp;</label>
              <button class="btn btn-primary w-100" (click)="loadReport()" [disabled]="!selectedSubject">
                Generate Report
              </button>
            </div>
          </div>
        </div>
      </div>

      <div class="card" *ngIf="report.length > 0">
        <div class="card-body">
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
              <tr *ngFor="let record of report">
                <td>{{ record.student?.rollNumber }}</td>
                <td>{{ record.student?.userId?.name }}</td>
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
  selectedSubject = '';

  constructor(private teacherService: TeacherService) { }

  ngOnInit(): void {
    this.teacherService.getMySubjects().subscribe({
      next: (res) => {
        this.subjects = res.subjects || [];
      }
    });
  }

  loadReport(): void {
    this.teacherService.getAttendanceReport(this.selectedSubject).subscribe({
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
