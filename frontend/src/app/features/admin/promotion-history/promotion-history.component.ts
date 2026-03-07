import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminService } from '../../../core/services/admin.service';
import { PromotionLogDetailsComponent } from '../../../shared/components/promotion-log-details/promotion-log-details.component';
import { PaginationComponent } from '../../../shared/components/pagination/pagination.component';
import { Pagination } from '../../../core/models/pagination.model';

@Component({
  selector: 'app-promotion-history',
  standalone: true,
  imports: [CommonModule, FormsModule, PaginationComponent],
  template: `
    <div class="history-container fade-in">
      <div class="d-flex justify-content-between align-items-center mb-4">
        <h2 class="fw-bold mb-0">Promotion History</h2>
      </div>

      <div class="card mb-4">
        <div class="card-body">
          <div class="row g-3">
            <div class="col-md-4">
              <label class="form-label">Filter by Status</label>
              <select [(ngModel)]="statusFilter" (change)="applyFilters()" class="form-select">
                <option value="">All Status</option>
                <option value="SUCCESS">Success</option>
                <option value="FAILED">Failed</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      <div class="loading text-center py-5" *ngIf="loading">
        <div class="spinner-border text-primary"></div>
      </div>
      <div class="alert alert-danger" *ngIf="error">{{ error }}</div>

      <div class="card" *ngIf="!loading && logs.length > 0">
        <div class="card-body p-0">
          <div class="table-responsive">
            <table class="table table-hover mb-0">
              <thead class="table-light">
                <tr>
                  <th>Date</th>
                  <th>Admin</th>
                  <th>Source</th>
                  <th>Target</th>
                  <th>Students</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                <tr *ngFor="let log of logs" [class.table-danger]="log.status === 'FAILED'">
                  <td>{{ log.timestamp | date:'MMM d, y, h:mm a' }}</td>
                  <td>{{ log.adminId?.name }}</td>
                  <td>
                    <span class="badge bg-light text-dark border">
                      Y{{ log.sourceFilters?.year }} S{{ log.sourceFilters?.semester }} {{ log.sourceFilters?.division }}
                    </span>
                  </td>
                  <td>
                    <span class="badge bg-light text-dark border">
                      Y{{ log.targetConfig?.year }} S{{ log.targetConfig?.semester }} {{ log.targetConfig?.division }}
                    </span>
                  </td>
                  <td>{{ log.studentCount }}</td>
                  <td>
                    <span class="badge" [class.bg-success]="log.status === 'SUCCESS'" [class.bg-danger]="log.status === 'FAILED'">
                      {{ log.status }}
                    </span>
                  </td>
                  <td>
                      <button class="btn btn-sm btn-outline-primary" (click)="viewDetails(log)">
                        <i class="bi bi-eye me-1"></i>View
                      </button>
                  </td>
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

      <div class="text-center py-5" *ngIf="!loading && logs.length === 0">
        <i class="bi bi-clock-history text-muted" style="font-size: 3rem"></i>
        <p class="mt-3 text-muted">No promotion history found.</p>
      </div>

      <!-- Details Modal (Simplified version of original logic or keep same) -->
      <div class="modal fade" [class.show]="selectedLog" [style.display]="selectedLog ? 'block' : 'none'" tabindex="-1">
        <div class="modal-dialog modal-lg modal-dialog-centered">
          <div class="modal-content" *ngIf="selectedLog">
            <div class="modal-header">
                <h5 class="modal-title fw-bold">Promotion Details</h5>
                <button type="button" class="btn-close" (click)="closeDetails()"></button>
            </div>
            <div class="modal-body">
              <div class="row mb-3">
                <div class="col-md-6">
                  <p class="mb-1 text-muted">Promoted By</p>
                  <p class="fw-bold">{{ selectedLog.adminId?.name }}</p>
                </div>
                <div class="col-md-6">
                  <p class="mb-1 text-muted">Date & Time</p>
                  <p class="fw-bold">{{ selectedLog.timestamp | date:'medium' }}</p>
                </div>
              </div>
              
              <h6 class="fw-bold mb-3">Student List ({{ selectedLog.studentCount }})</h6>
              <div class="table-responsive" style="max-height: 400px;">
                  <table class="table table-sm table-striped border">
                      <thead class="bg-light">
                          <tr>
                              <th>Roll Number</th>
                              <th>Name</th>
                          </tr>
                      </thead>
                      <tbody>
                          <tr *ngFor="let s of selectedLog.studentIds">
                               <td>{{ s.rollNumber }}</td>
                               <td>{{ s.userId?.name || 'N/A' }}</td>
                          </tr>
                      </tbody>
                  </table>
              </div>
            </div>
            <div class="modal-footer">
                <button class="btn btn-secondary" (click)="closeDetails()">Close</button>
            </div>
          </div>
        </div>
      </div>
      <div class="modal-backdrop fade" [class.show]="selectedLog" *ngIf="selectedLog"></div>
    </div>
  `,
  styles: [`
    .history-container {
      padding: 1.5rem;
    }
    .hover-card {
      transition: transform 0.2s;
    }
    .hover-card:hover {
      transform: translateY(-5px);
    }
  `]
})
export class PromotionHistoryComponent implements OnInit {
  logs: any[] = [];
  loading: boolean = false;
  error: string = '';
  statusFilter: string = '';
  pagination?: Pagination;
  currentPage = 1;
  pageSize = 50;

  selectedLog: any = null;

  constructor(private adminService: AdminService) { }

  ngOnInit(): void {
    this.loadHistory();
  }

  loadHistory(): void {
    this.loading = true;
    this.error = '';
    this.selectedLog = null;

    const params: any = {};
    if (this.statusFilter) {
      params.status = this.statusFilter;
    }
    params.page = this.currentPage;
    params.limit = this.pageSize;

    this.adminService.getPromotionHistory(params).subscribe({
      next: (res) => {
        this.loading = false;
        if (res.success) {
          this.logs = res.logs;
          this.pagination = res.pagination;
        }
      },
      error: (err) => {
        this.loading = false;
        this.error = err.error?.message || 'Error loading history';
      }
    });
  }

  applyFilters(): void {
    this.currentPage = 1;
    this.loadHistory();
  }

  onPageChange(page: number): void {
    this.currentPage = page;
    this.loadHistory();
  }

  viewDetails(log: any): void {
    this.adminService.getPromotionLogDetails(log._id).subscribe({
      next: (res) => {
        if (res.success) {
          this.selectedLog = res.log;
        }
      },
      error: (err) => console.error('Error loading log details', err)
    });
  }

  closeDetails(): void {
    this.selectedLog = null;
  }
}
