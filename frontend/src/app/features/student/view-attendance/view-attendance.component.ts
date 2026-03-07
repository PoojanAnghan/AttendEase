import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { StudentService } from '../../../core/services/student.service';
import { PaginationComponent } from '../../../shared/components/pagination/pagination.component';
import { Pagination } from '../../../core/models/pagination.model';

@Component({
  selector: 'app-view-attendance',
  standalone: true,
  imports: [CommonModule, PaginationComponent],
  template: `
    <div class="fade-in">
      <h2 class="mb-4 fw-bold">My Attendance</h2>
      
      <div class="card">
        <div class="card-header bg-white">
          <h5 class="mb-0 fw-bold">Attendance Records</h5>
        </div>
        <div class="card-body p-0">
          <div class="table-responsive">
            <table class="table table-hover mb-0">
              <thead>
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
                  <td>{{ record.date | date:'mediumDate' }}</td>
                  <td>{{ record.subject?.name }}</td>
                  <td>
                    <span class="badge bg-secondary">Lecture {{ record.lectureNumber || 1 }}</span>
                  </td>
                  <td>
                    <span class="badge" 
                          [class.bg-success]="record.status === 'present'"
                          [class.bg-danger]="record.status === 'absent'">
                      {{ record.status | uppercase }}
                    </span>
                  </td>
                  <td>{{ record.remarks || '-' }}</td>
                </tr>
                <tr *ngIf="attendance.length === 0">
                  <td colspan="5" class="text-center py-4 text-muted">No attendance records found</td>
                </tr>
              </tbody>
            </table>
          </div>
          
          <app-pagination 
            [pagination]="pagination" 
            (pageChange)="onPageChange($event)">
          </app-pagination>
        </div>
      </div>

      <div class="card mt-4">
        <div class="card-header bg-white">
          <h5 class="mb-0 fw-bold">Monthly Summary</h5>
        </div>
        <div class="card-body">
          <div class="row">
            <div class="col-md-4">
              <div class="text-center p-3 border rounded">
                <h6 class="text-muted">This Month</h6>
                <h3 class="fw-bold text-primary">{{ currentMonth }}</h3>
              </div>
            </div>
            <div class="col-md-4">
              <div class="text-center p-3 border rounded">
                <h6 class="text-muted">Total Classes</h6>
                <h3 class="fw-bold">{{ monthlyStats.total || 0 }}</h3>
              </div>
            </div>
            <div class="col-md-4">
              <div class="text-center p-3 border rounded">
                <h6 class="text-muted">Attendance %</h6>
                <h3 class="fw-bold text-success">{{ monthlyStats.percentage || 0 }}%</h3>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `
})
export class ViewAttendanceComponent implements OnInit {
  attendance: any[] = [];
  monthlyStats: any = {};
  currentMonth = new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  pagination?: Pagination;
  currentPage = 1;
  pageSize = 50;

  constructor(private studentService: StudentService) {}

  ngOnInit(): void {
    this.loadAttendance();
    this.loadMonthlyStats();
  }

  loadAttendance(): void {
    const params = {
      page: this.currentPage,
      limit: this.pageSize
    };
    this.studentService.getMyAttendance(params).subscribe({
      next: (res) => {
        this.attendance = res.attendance || [];
        this.pagination = res.pagination;
      }
    });
  }

  onPageChange(page: number): void {
    this.currentPage = page;
    this.loadAttendance();
  }

  loadMonthlyStats(): void {
    const now = new Date();
    this.studentService.getMonthlyAttendance(now.getFullYear(), now.getMonth() + 1).subscribe({
      next: (res) => {
        this.monthlyStats = res.statistics || {};
      }
    });
  }
}
