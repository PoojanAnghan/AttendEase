import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { TeacherService } from '../../../core/services/teacher.service';

@Component({
  selector: 'app-mark-attendance',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="fade-in">
      <h2 class="mb-4 fw-bold">Mark Attendance</h2>
      
      <div class="card mb-4">
        <div class="card-body">
          <div class="row g-3">
            <div class="col-md-3">
              <label class="form-label">Select Subject</label>
              <select class="form-select" [(ngModel)]="selectedSubject" (change)="onSubjectChange()">
                <option value="">Choose Subject</option>
                <option *ngFor="let subject of subjects" [value]="subject._id">{{ subject.name }} ({{ subject.code }})</option>
              </select>
            </div>
            <div class="col-md-3">
              <label class="form-label">Select Class</label>
              <select class="form-select" [(ngModel)]="selectedClass" [disabled]="!selectedSubject || availableClasses.length === 0">
                <option value="">{{ availableClasses.length === 0 ? 'Select subject first' : 'Choose Class' }}</option>
                <option *ngFor="let cls of availableClasses" [value]="cls._id">
                  {{ cls.className || cls.name || 'Unnamed Class' }}
                </option>
              </select>
              <small class="text-muted" *ngIf="availableClasses.length > 0">{{ availableClasses.length }} class(es) available</small>
            </div>
            <div class="col-md-2">
              <label class="form-label">Select Date</label>
              <input type="date" class="form-control" [(ngModel)]="selectedDate">
            </div>
            <div class="col-md-2">
              <label class="form-label">Lecture No.</label>
              <input type="number" class="form-control" [(ngModel)]="lectureNumber" min="1" max="10" placeholder="1">
            </div>
            <div class="col-md-2">
              <label class="form-label">&nbsp;</label>
              <button class="btn btn-primary w-100" (click)="loadStudents()" [disabled]="!selectedSubject || !selectedClass || !lectureNumber">
                Load Students
              </button>
            </div>
          </div>
        </div>
      </div>

      <div class="card" *ngIf="students.length > 0">
        <div class="card-header bg-white d-flex justify-content-between align-items-center">
          <div>
            <h5 class="mb-0 fw-bold">Student Attendance</h5>
            <small class="text-muted" *ngIf="existingAttendance">This lecture attendance already exists. You can update it.</small>
          </div>
          <button class="btn btn-success" (click)="saveAttendance()" [disabled]="saving">
            <span *ngIf="saving" class="spinner-border spinner-border-sm me-2"></span>
            <i *ngIf="!saving" class="bi bi-check2-all me-2"></i>
            {{ existingAttendance ? 'Update Attendance' : 'Save Attendance' }}
          </button>
        </div>
        <div class="card-body">
          <table class="table">
            <thead>
              <tr>
                <th>Roll No</th>
                <th>Name</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let student of students; let i = index">
                <td>{{ student.rollNumber }}</td>
                <td>{{ student.userId?.name }}</td>
                <td>
                  <div class="btn-group" role="group">
                    <input type="radio" class="btn-check" [id]="'present' + i" [name]="'status' + i" 
                           [(ngModel)]="attendance[i].status" value="present">
                    <label class="btn btn-outline-success btn-sm" [for]="'present' + i">Present</label>

                    <input type="radio" class="btn-check" [id]="'absent' + i" [name]="'status' + i" 
                           [(ngModel)]="attendance[i].status" value="absent">
                    <label class="btn btn-outline-danger btn-sm" [for]="'absent' + i">Absent</label>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- Toast Notification -->
    <div class="custom-toast-wrapper" *ngIf="toastVisible" style="position:fixed;top:24px;right:24px;z-index:9999;animation:slideIn 0.35s ease-out">
      <div [style.background]="toastType === 'success' ? 'linear-gradient(135deg, #28a745, #20c997)' : 'linear-gradient(135deg, #dc3545, #e74c3c)'"
           style="display:flex;align-items:flex-start;gap:12px;min-width:320px;max-width:440px;padding:16px 20px;border-radius:10px;box-shadow:0 8px 30px rgba(0,0,0,0.15);color:#fff">
        <div style="font-size:1.5rem;line-height:1">
          <i [class]="toastType === 'success' ? 'bi bi-check-circle-fill' : 'bi bi-exclamation-triangle-fill'"></i>
        </div>
        <div style="flex:1">
          <strong style="display:block;font-size:0.95rem;margin-bottom:2px">{{ toastType === 'success' ? 'Success' : 'Error' }}</strong>
          <p style="margin:0;font-size:0.85rem;opacity:0.92">{{ toastMessage }}</p>
        </div>
        <button (click)="dismissToast()" style="background:none;border:none;color:#fff;font-size:1.3rem;cursor:pointer;opacity:0.7;padding:0;line-height:1">&times;</button>
      </div>
    </div>
  `
})
export class MarkAttendanceComponent implements OnInit {
  subjects: any[] = [];
  students: any[] = [];
  attendance: any[] = [];
  selectedSubject = '';
  selectedDate = new Date().toISOString().split('T')[0];
  selectedClass = '';
  availableClasses: any[] = [];
  lectureNumber: number = 1;
  existingAttendance = false;
  saving = false;

  // Toast notification state
  toastVisible = false;
  toastMessage = '';
  toastType: 'success' | 'error' = 'success';
  private toastTimer: any;

  constructor(
    private teacherService: TeacherService,
    private router: Router,
    private route: ActivatedRoute
  ) { }

  ngOnInit(): void {
    this.teacherService.getMySubjects().subscribe({
      next: (res) => {
        this.subjects = res.subjects || [];

        // Check for query params (when editing existing attendance)
        this.route.queryParams.subscribe(params => {
          if (params['subject']) {
            this.selectedSubject = params['subject'];
            this.onSubjectChange();

            if (params['class']) {
              this.selectedClass = params['class'];
            }
            if (params['date']) {
              this.selectedDate = params['date'];
            }
            if (params['lecture']) {
              this.lectureNumber = parseInt(params['lecture']);
            }

            // Auto-load students if all params are present
            if (params['subject'] && params['class'] && params['lecture']) {
              setTimeout(() => this.loadStudents(), 100);
            }
          }
        });
      },
      error: (err) => {
        console.error('Error loading subjects:', err);
      }
    });
  }

  onSubjectChange(): void {
    const subject = this.subjects.find(s => s._id === this.selectedSubject);

    if (subject && subject.classes && subject.classes.length > 0) {
      this.availableClasses = subject.classes;

      // Auto-select if only one class
      if (this.availableClasses.length === 1) {
        this.selectedClass = this.availableClasses[0]._id;
      } else {
        this.selectedClass = '';
      }
    } else {
      this.availableClasses = [];
      this.selectedClass = '';
    }
  }

  loadStudents(): void {
    if (this.selectedClass) {
      this.teacherService.getStudentsByClass(this.selectedClass).subscribe({
        next: (res) => {
          this.students = res.students || [];
          this.attendance = this.students.map(s => ({
            studentId: s._id,
            status: 'present'
          }));

          // Check if attendance already exists for this lecture
          this.checkExistingAttendance();
        }
      });
    }
  }

  checkExistingAttendance(): void {
    // Check if attendance exists for this subject, date, and lecture
    const dateStr = this.selectedDate;
    this.teacherService.getAttendanceByDate(this.selectedSubject, dateStr).subscribe({
      next: (res) => {
        if (res.attendance && res.attendance.length > 0) {
          // Check if this specific lecture number exists
          const lectureAttendance = res.attendance.filter(
            (a: any) => a.lectureNumber === this.lectureNumber
          );

          if (lectureAttendance.length > 0) {
            this.existingAttendance = true;
            // Pre-fill with existing data
            lectureAttendance.forEach((record: any) => {
              const index = this.students.findIndex(s => s._id === record.student);
              if (index !== -1) {
                this.attendance[index].status = record.status;
              }
            });
          } else {
            this.existingAttendance = false;
          }
        } else {
          this.existingAttendance = false;
        }
      },
      error: () => {
        this.existingAttendance = false;
      }
    });
  }

  saveAttendance(): void {
    this.saving = true;
    const records = this.attendance.map((a, i) => ({
      studentId: this.students[i]._id,
      subjectId: this.selectedSubject,
      classId: this.selectedClass,
      date: this.selectedDate,
      lectureNumber: this.lectureNumber,
      status: a.status,
      remarks: ''
    }));

    this.teacherService.markAttendance(records).subscribe({
      next: () => {
        this.saving = false;
        const message = this.existingAttendance
          ? 'Attendance updated successfully!'
          : 'Attendance saved successfully!';
        this.showToast(message, 'success');

        // Redirect to filled attendance page after a short delay
        setTimeout(() => this.router.navigate(['/teacher/filled-attendance']), 1500);
      },
      error: (err) => {
        this.saving = false;
        this.showToast('Error saving attendance: ' + (err.error?.message || 'Please try again'), 'error');
      }
    });
  }

  // --- Toast ---
  showToast(message: string, type: 'success' | 'error'): void {
    this.toastMessage = message;
    this.toastType = type;
    this.toastVisible = true;
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => this.toastVisible = false, 3500);
  }

  dismissToast(): void {
    this.toastVisible = false;
    if (this.toastTimer) clearTimeout(this.toastTimer);
  }
}
