import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { TeacherService } from '../../../core/services/teacher.service';

@Component({
  selector: 'app-filled-attendance',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="fade-in">
      <h2 class="mb-4 fw-bold">My Filled Attendance</h2>
      
      <div class="card mb-4">
        <div class="card-body">
          <div class="row g-3">
            <div class="col-md-3">
              <label>Subject</label>
              <select class="form-select" [(ngModel)]="filterSubject" (change)="applyFilters()">
                <option value="">All Subjects</option>
                <option *ngFor="let subject of subjects" [value]="subject._id">{{ subject.name }}</option>
              </select>
            </div>
            <div class="col-md-3">
              <label>Class</label>
              <select class="form-select" [(ngModel)]="filterClass" (change)="applyFilters()">
                <option value="">All Classes</option>
                <option *ngFor="let class of classes" [value]="class._id">{{ class.className }}</option>
              </select>
            </div>
            <div class="col-md-3">
              <label>Date</label>
              <input type="date" class="form-control" [(ngModel)]="filterDate" (change)="applyFilters()">
            </div>
            <div class="col-md-3">
              <label>&nbsp;</label>
              <button class="btn btn-primary w-100" (click)="loadFilledAttendance()">
                <i class="bi bi-search me-2"></i>Load Records
              </button>
            </div>
          </div>
        </div>
      </div>

      <div class="alert alert-info" *ngIf="loading">
        <i class="bi bi-hourglass-split me-2"></i>Loading attendance records...
      </div>

      <div class="alert alert-warning" *ngIf="!loading && groupedRecords.length === 0 && hasSearched">
        <i class="bi bi-info-circle me-2"></i>No attendance records found.
      </div>

      <!-- Grouped by Subject, Class, Date, Lecture -->
      <div *ngFor="let group of groupedRecords" class="card mb-3">
        <div class="card-header bg-primary text-white d-flex justify-content-between align-items-center">
          <div>
            <h5 class="mb-0">
              <i class="bi bi-book me-2"></i>{{ group.subjectName }} - {{ group.className }}
            </h5>
            <small>Date: {{ group.date | date:'mediumDate' }} | Lecture: {{ group.lectureNumber }}</small>
          </div>
          <div>
            <button class="btn btn-sm btn-light me-2" (click)="editAttendance(group)">
              <i class="bi bi-pencil me-1"></i>Update
            </button>
            <button class="btn btn-sm btn-danger" (click)="deleteAttendance(group)">
              <i class="bi bi-trash me-1"></i>Delete
            </button>
          </div>
        </div>
        <div class="card-body">
          <div class="table-responsive">
            <table class="table table-sm table-hover mb-0">
              <thead>
                <tr>
                  <th>Roll No</th>
                  <th>Student Name</th>
                  <th>Status</th>
                  <th>Marked At</th>
                </tr>
              </thead>
              <tbody>
                <tr *ngFor="let record of group.records">
                  <td>{{ record.student?.rollNumber || 'N/A' }}</td>
                  <td>{{ record.student?.userId?.name || 'Unknown' }}</td>
                  <td>
                    <span class="badge" 
                          [class.bg-success]="record.status === 'present'"
                          [class.bg-danger]="record.status === 'absent'">
                      {{ record.status | titlecase }}
                    </span>
                  </td>
                  <td>{{ record.markedAt | date:'short' }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .fade-in {
      animation: fadeIn 0.3s;
    }
    @keyframes fadeIn {
      from { opacity: 0; transform: translateY(-10px); }
      to { opacity: 1; transform: translateY(0); }
    }
    .card-header h5 {
      font-size: 1.1rem;
    }
  `]
})
export class FilledAttendanceComponent implements OnInit {
  subjects: any[] = [];
  classes: any[] = [];
  allRecords: any[] = [];
  groupedRecords: any[] = [];
  
  filterSubject = '';
  filterClass = '';
  filterDate = '';
  
  loading = false;
  hasSearched = false;

  constructor(
    private teacherService: TeacherService,
    private router: Router
  ) {}

  ngOnInit(): void {
    // Load subjects and classes for filters
    this.teacherService.getMySubjects().subscribe({
      next: (res) => {
        this.subjects = res.subjects || [];
        // Extract unique classes from subjects
        const classMap = new Map();
        this.subjects.forEach((subject: any) => {
          if (subject.classes) {
            subject.classes.forEach((cls: any) => {
              if (!classMap.has(cls._id)) {
                classMap.set(cls._id, cls);
              }
            });
          }
        });
        this.classes = Array.from(classMap.values());
      }
    });
  }

  loadFilledAttendance(): void {
    this.loading = true;
    this.hasSearched = true;
    
    const params: any = {};
    if (this.filterSubject) params.subject = this.filterSubject;
    if (this.filterClass) params.class = this.filterClass;
    if (this.filterDate) params.date = this.filterDate;
    
    this.teacherService.getMyFilledAttendance(params).subscribe({
      next: (res) => {
        this.allRecords = res.attendance || [];
        this.groupRecords();
        this.loading = false;
      },
      error: () => {
        this.loading = false;
        this.allRecords = [];
        this.groupedRecords = [];
      }
    });
  }

  applyFilters(): void {
    if (this.hasSearched) {
      this.loadFilledAttendance();
    }
  }

  groupRecords(): void {
    const groups = new Map();
    
    this.allRecords.forEach(record => {
      const key = `${record.subject?._id}_${record.class?._id}_${record.date}_${record.lectureNumber}`;
      
      if (!groups.has(key)) {
        groups.set(key, {
          subjectId: record.subject?._id,
          subjectName: record.subject?.name || 'Unknown Subject',
          classId: record.class?._id,
          className: record.class?.className || record.class?.name || 'Unknown Class',
          date: record.date,
          lectureNumber: record.lectureNumber || 1,
          records: []
        });
      }
      
      groups.get(key).records.push(record);
    });
    
    this.groupedRecords = Array.from(groups.values());
    
    // Sort by date descending (most recent first)
    this.groupedRecords.sort((a, b) => {
      const dateCompare = new Date(b.date).getTime() - new Date(a.date).getTime();
      if (dateCompare !== 0) return dateCompare;
      return b.lectureNumber - a.lectureNumber;
    });
  }

  editAttendance(group: any): void {
    // Navigate to mark attendance with pre-filled data
    this.router.navigate(['/teacher/attendance'], {
      queryParams: {
        subject: group.subjectId,
        class: group.classId,
        date: group.date,
        lecture: group.lectureNumber
      }
    });
  }

  deleteAttendance(group: any): void {
    const confirmMsg = `Delete attendance for ${group.subjectName} - ${group.className} on ${new Date(group.date).toLocaleDateString()}, Lecture ${group.lectureNumber}?`;
    
    if (confirm(confirmMsg)) {
      this.teacherService.deleteAttendance(
        group.subjectId,
        group.classId,
        group.date,
        group.lectureNumber
      ).subscribe({
        next: (res) => {
          alert(res.message || 'Attendance deleted successfully!');
          this.loadFilledAttendance();
        },
        error: (err) => {
          alert('Error deleting attendance: ' + (err.error?.message || 'Please try again'));
        }
      });
    }
  }
}
