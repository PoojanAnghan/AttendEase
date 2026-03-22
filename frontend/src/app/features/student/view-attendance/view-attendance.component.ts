import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { StudentService } from '../../../core/services/student.service';
import { PaginationComponent } from '../../../shared/components/pagination/pagination.component';
import { Pagination } from '../../../core/models/pagination.model';

@Component({
  selector: 'app-view-attendance',
  standalone: true,
  imports: [CommonModule, FormsModule, PaginationComponent],
  template: `
    <div class="fade-in">
      <h2 class="mb-4 fw-bold">My Attendance</h2>
      
      <div class="card mb-4 shadow-sm border-0">
        <div class="card-body">
          <div class="row g-3 align-items-center">
            <div class="col-md-4">
              <label class="form-label fw-semibold text-muted small text-uppercase mb-1">Subject</label>
              <select class="form-select border-0 bg-light shadow-none" 
                      [(ngModel)]="selectedSubject" 
                      (change)="onFilterChange()">
                <option value="all">All Subjects</option>
                <option *ngFor="let sub of subjects" [value]="sub._id">
                  {{ sub.name }} ({{ sub.code }})
                </option>
              </select>
            </div>
            <div class="col-md-3">
              <label class="form-label fw-semibold text-muted small text-uppercase mb-1">Month</label>
              <select class="form-select border-0 bg-light shadow-none" 
                      [(ngModel)]="selectedMonth" 
                      (change)="onFilterChange()">
                <option value="all">Full History</option>
                <option *ngFor="let m of months" [value]="m.value">{{ m.name }}</option>
              </select>
            </div>
            <div class="col-md-2">
              <label class="form-label fw-semibold text-muted small text-uppercase mb-1">Year</label>
              <select class="form-select border-0 bg-light shadow-none" 
                      [(ngModel)]="selectedYear" 
                      (change)="onFilterChange()"
                      [disabled]="selectedMonth === 'all'">
                <option *ngFor="let y of years" [value]="y">{{ y }}</option>
              </select>
            </div>
            <div class="col-md-3 text-md-end">
              <span class="text-muted small d-block">Results for</span>
              <strong class="text-primary">{{ currentMonthName }}</strong>
            </div>
          </div>
        </div>
      </div>

      <div class="card border-0 shadow-sm overflow-hidden">
        <div class="card-header bg-white py-3">
          <h5 class="mb-0 fw-bold">Attendance Records</h5>
        </div>
        <div class="card-body p-0">
          <div *ngIf="loading" class="text-center py-5">
            <div class="spinner-border text-primary spinner-border-sm me-2"></div>
            <span class="text-muted">Loading attendance...</span>
          </div>

          <div class="table-responsive" *ngIf="!loading">
            <table class="table table-hover mb-0">
              <thead class="table-light">
                <tr>
                  <th>Date</th>
                  <th>Subject</th>
                  <th>Lecture</th>
                  <th>Status</th>
                  <th>Remarks</th>
                </tr>
              </thead>
              <tbody>
                <tr *ngFor="let record of attendance">
                  <td class="fw-medium">{{ record.date | date:'mediumDate' }}</td>
                  <td>
                    <div class="fw-bold">{{ record.subject?.name }}</div>
                    <small class="text-muted">{{ record.subject?.code }}</small>
                  </td>
                  <td>
                    <span class="badge bg-light text-dark border">Lecture {{ record.lectureNumber || 1 }}</span>
                  </td>
                  <td>
                    <span class="badge w-75 p-2" 
                          [class.bg-success]="record.status === 'present'"
                          [class.bg-danger]="record.status === 'absent'">
                      {{ record.status | uppercase }}
                    </span>
                  </td>
                  <td>{{ record.remarks || '-' }}</td>
                </tr>
                <tr *ngIf="attendance.length === 0">
                  <td colspan="5" class="text-center py-5">
                    <div class="text-muted mb-2"><i class="bi bi-file-earmark-x" style="font-size: 2rem;"></i></div>
                    <p class="mb-0">No attendance records found for the selected criteria.</p>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          
          <div class="p-3 border-top bg-light" *ngIf="!loading">
            <app-pagination 
              [pagination]="pagination" 
              (pageChange)="onPageChange($event)">
            </app-pagination>
          </div>
        </div>
      </div>

      <div class="card mt-4 border-0 shadow-sm overflow-hidden">
        <div class="card-header bg-white py-3">
          <h5 class="mb-0 fw-bold">Monthly Summary</h5>
        </div>
        <div class="card-body bg-light bg-opacity-10">
          <div class="row g-3">
            <div class="col-md-4">
              <div class="text-center p-4 bg-white rounded shadow-sm">
                <h6 class="text-muted small text-uppercase fw-bold mb-3">Today</h6>
                <h3 class="fw-bold text-primary mb-0">{{ today }}</h3>
              </div>
            </div>
            <div class="col-md-4">
              <div class="text-center p-4 bg-white rounded shadow-sm">
                <h6 class="text-muted small text-uppercase fw-bold mb-3">Total Classes</h6>
                <h3 class="fw-bold mb-0 text-dark">{{ monthlyStats.total || 0 }}</h3>
              </div>
            </div>
            <div class="col-md-4">
              <div class="text-center p-4 bg-white rounded shadow-sm">
                <h6 class="text-muted small text-uppercase fw-bold mb-3">Current Attendance</h6>
                <h3 class="fw-bold mb-0" [ngClass]="getPercentageClass(monthlyStats.percentage)">
                  {{ monthlyStats.percentage || 0 }}%
                </h3>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class ViewAttendanceComponent implements OnInit {
  attendance: any[] = [];
  subjects: any[] = [];
  selectedSubject = 'all';
  
  months = [
    { value: 1, name: 'January' }, { value: 2, name: 'February' }, { value: 3, name: 'March' },
    { value: 4, name: 'April' }, { value: 5, name: 'May' }, { value: 6, name: 'June' },
    { value: 7, name: 'July' }, { value: 8, name: 'August' }, { value: 9, name: 'September' },
    { value: 10, name: 'October' }, { value: 11, name: 'November' }, { value: 12, name: 'December' }
  ];
  
  years: number[] = [];
  selectedMonth: any = new Date().getMonth() + 1; // 1-12
  selectedYear: number = new Date().getFullYear();

  monthlyStats: any = {};
  currentMonthName = new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  today = new Date().toLocaleDateString('en-US', { day: 'numeric', month: 'short' });
  pagination?: Pagination;
  currentPage = 1;
  pageSize = 50;
  loading = false;

  constructor(private studentService: StudentService) {
    const currentYear = new Date().getFullYear();
    for (let i = currentYear - 2; i <= currentYear + 1; i++) {
      this.years.push(i);
    }
  }

  ngOnInit(): void {
    this.loadAttendance();
    this.loadMonthlyStats();
  }

  loadAttendance(): void {
    this.loading = true;
    const params: any = {
      page: this.currentPage,
      limit: this.pageSize,
      subject: this.selectedSubject
    };

    if (this.selectedMonth !== 'all' && this.selectedYear) {
      params.month = this.selectedMonth;
      params.year = this.selectedYear;
    }

    this.studentService.getMyAttendance(params).subscribe({
      next: (res) => {
        this.attendance = res.attendance || [];
        this.pagination = res.pagination;
        if (this.subjects.length === 0 && res.subjects) {
          this.subjects = res.subjects;
        }
        this.loading = false;
        
        // Update currentMonthName display based on selected filters
        if (this.selectedMonth !== 'all') {
          const m = this.months.find(m => m.value === Number(this.selectedMonth));
          this.currentMonthName = `${m?.name} ${this.selectedYear}`;
        } else {
          this.currentMonthName = 'All History';
        }
      },
      error: () => {
        this.loading = false;
      }
    });
  }

  onFilterChange(): void {
    this.currentPage = 1;
    this.loadAttendance();
    // Logic to sync stats if desired:
    if (this.selectedMonth !== 'all') {
      this.loadMonthlyStats(this.selectedYear, this.selectedMonth);
    }
  }

  onPageChange(page: number): void {
    this.currentPage = page;
    this.loadAttendance();
  }

  loadMonthlyStats(year?: number, month?: number): void {
    const now = new Date();
    const y = year || now.getFullYear();
    const m = month || now.getMonth() + 1;
    
    this.studentService.getMonthlyAttendance(y, m).subscribe({
      next: (res) => {
        this.monthlyStats = res.statistics || {};
      }
    });
  }

  getPercentageClass(percentage: number): string {
    if (!percentage) return 'text-dark';
    if (percentage >= 75) return 'text-success';
    if (percentage >= 60) return 'text-warning';
    return 'text-danger';
  }
}
