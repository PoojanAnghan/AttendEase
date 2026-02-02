import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminService } from '../../../core/services/admin.service';

@Component({
  selector: 'app-promotion-history',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="history-container">
      <h2>Promotion History</h2>

      <div class="filters">
        <select [(ngModel)]="statusFilter" (change)="loadHistory()" class="form-control">
          <option value="">All Status</option>
          <option value="SUCCESS">Success</option>
          <option value="FAILED">Failed</option>
        </select>
      </div>

      <div class="loading" *ngIf="loading">Loading...</div>
      <div class="error" *ngIf="error">{{ error }}</div>

      <table class="table" *ngIf="!loading && logs.length > 0">
        <thead>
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
          <tr *ngFor="let log of logs" [class.failed]="log.status === 'FAILED'">
            <td>{{ log.timestamp | date:'short' }}</td>
            <td>{{ log.adminId?.name }}</td>
            <td>Y{{ log.sourceFilters?.year }} S{{ log.sourceFilters?.semester }} {{ log.sourceFilters?.division }}</td>
            <td>Y{{ log.targetConfig?.year }} S{{ log.targetConfig?.semester }} {{ log.targetConfig?.division }}</td>
            <td>{{ log.studentCount }}</td>
            <td>
              <span class="badge" [class.badge-success]="log.status === 'SUCCESS'" [class.badge-error]="log.status === 'FAILED'">
                {{ log.status }}
              </span>
            </td>
            <td>
                <button class="btn-sm" (click)="viewDetails(log)">View</button>
            </td>
          </tr>
        </tbody>
      </table>

      <div class="no-data" *ngIf="!loading && logs.length === 0">
        No promotion history found.
      </div>

      <!-- Details Modal -->
      <div class="modal-backdrop" *ngIf="selectedLog">
         <div class="modal-content">
            <div class="modal-header">
                <h3>Promotion Details</h3>
                <button class="btn-close" (click)="closeDetails()">×</button>
            </div>
            
            <p><strong>Promoted By:</strong> {{ selectedLog.adminId?.name }} ({{ selectedLog.timestamp | date:'medium' }})</p>
            
            <h4>Student List ({{ selectedLog.studentCount }})</h4>
            <div class="table-responsive" style="max-height: 300px; overflow-y: auto;">
                <table class="table table-sm">
                    <thead>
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
            
            <div style="margin-top: 15px; text-align: right;">
                <button class="btn-sm" (click)="closeDetails()">Close</button>
            </div>
         </div>
      </div>
    </div>
  `,
  styles: [`
    .history-container {
      padding: 20px;
    }
    .filters {
      margin-bottom: 20px;
    }
    .form-control {
      padding: 8px;
      border: 1px solid #ddd;
      border-radius: 4px;
      max-width: 200px;
    }
    .table {
      width: 100%;
      border-collapse: collapse;
      background: white;
      box-shadow: 0 1px 3px rgba(0,0,0,0.1);
    }
    .table th, .table td {
      padding: 12px;
      text-align: left;
      border-bottom: 1px solid #ddd;
    }
    .table th {
      background: #f8f9fa;
      font-weight: 600;
    }
    .table tr.failed {
      background: #f8d7da;
    }
    .badge {
      padding: 4px 8px;
      border-radius: 4px;
      font-size: 12px;
    }
    .badge-success {
      background: #d4edda;
      color: #155724;
    }
    .badge-error {
      background: #f8d7da;
      color: #721c24;
    }
    .loading, .error, .no-data {
      padding: 20px;
      text-align: center;
    }
    .modal-backdrop {
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: rgba(0,0,0,0.5);
      display: flex;
      justify-content: center;
      align-items: center;
      z-index: 1000;
    }
    .modal-content {
      background: white;
      padding: 20px;
      border-radius: 8px;
      width: 80%;
      max-width: 800px;
      max-height: 90vh;
      overflow-y: auto;
      box-shadow: 0 4px 6px rgba(0,0,0,0.1);
    }
    .modal-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 15px;
    }
    .btn-close {
      background: none;
      border: none;
      font-size: 1.5rem;
      cursor: pointer;
    }
    .btn-sm {
      padding: 4px 8px;
      font-size: 12px;
      background: #007bff;
      color: white;
      border: none;
      border-radius: 4px;
      cursor: pointer;
    }
  `]
})
export class PromotionHistoryComponent implements OnInit {
  logs: any[] = [];
  loading: boolean = false;
  error: string = '';
  statusFilter: string = '';

  selectedLog: any = null;

  constructor(private adminService: AdminService) { }

  ngOnInit(): void {
    this.loadHistory();
  }

  loadHistory(): void {
    this.loading = true;
    this.error = '';
    this.selectedLog = null;

    const filters: any = {};
    if (this.statusFilter) {
      filters.status = this.statusFilter;
    }

    this.adminService.getPromotionHistory(filters).subscribe({
      next: (res) => {
        this.loading = false;
        if (res.success) {
          this.logs = res.logs;
        }
      },
      error: (err) => {
        this.loading = false;
        this.error = err.error?.message || 'Error loading history';
      }
    });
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
