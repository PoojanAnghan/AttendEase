import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { TeacherService } from '../../../core/services/teacher.service';
import { RouterModule } from '@angular/router';

@Component({
    selector: 'app-mark-lecture-attendance',
    standalone: true,
    imports: [CommonModule, FormsModule, RouterModule],
    templateUrl: './mark-lecture-attendance.component.html',
    styleUrls: ['./mark-lecture-attendance.component.css']
})
export class MarkLectureAttendanceComponent implements OnInit {
    lectureId = '';
    lecture: any = null;
    students: any[] = [];
    loading = true;
    saving = false;
    alreadyMarked = false;
    successMessage = '';
    errorMessage = '';

    constructor(
        private route: ActivatedRoute,
        private router: Router,
        private teacherService: TeacherService
    ) { }

    ngOnInit(): void {
        this.lectureId = this.route.snapshot.paramMap.get('id') || '';
        this.loadStudents();
    }

    loadStudents(): void {
        this.loading = true;
        this.teacherService.getLectureStudents(this.lectureId).subscribe({
            next: (res) => {
                this.lecture = res.lecture;
                this.alreadyMarked = res.alreadyMarked;
                // Default: mark all as present if not already marked
                this.students = res.students.map((s: any) => ({
                    ...s,
                    status: s.status || 'present',
                    remarks: s.remarks || ''
                }));
                this.loading = false;
            },
            error: (err) => {
                this.errorMessage = err.error?.message || 'Failed to load students.';
                this.loading = false;
            }
        });
    }

    markAll(status: 'present' | 'absent'): void {
        this.students.forEach(s => s.status = status);
    }

    presentCount(): number {
        return this.students.filter(s => s.status === 'present').length;
    }

    absentCount(): number {
        return this.students.filter(s => s.status === 'absent').length;
    }

    // --- Confirm Modal ---
    showConfirmModal = false;

    confirmSubmit(): void {
        this.showConfirmModal = true;
    }

    onConfirm(): void {
        this.showConfirmModal = false;
        this.submit();
    }

    onCancelConfirm(): void {
        this.showConfirmModal = false;
    }

    submit(): void {
        this.saving = true;
        this.errorMessage = '';
        this.successMessage = '';

        const attendancePayload = this.students.map(s => ({
            studentId: s._id,
            status: s.status,
            remarks: s.remarks
        }));

        this.teacherService.markLectureAttendance(this.lectureId, attendancePayload).subscribe({
            next: (res) => {
                this.saving = false;
                this.successMessage = res.message;
                this.alreadyMarked = true;
            },
            error: (err) => {
                this.saving = false;
                this.errorMessage = err.error?.message || 'Failed to save attendance.';
            }
        });
    }

    goBack(): void {
        this.router.navigate(['/teacher/lectures']);
    }
}
