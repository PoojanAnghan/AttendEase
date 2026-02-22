import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { TeacherService } from '../../../core/services/teacher.service';

@Component({
    selector: 'app-lecture-scheduling',
    standalone: true,
    imports: [CommonModule, FormsModule, RouterModule],
    templateUrl: './lecture-scheduling.component.html',
    styleUrls: ['./lecture-scheduling.component.css']
})
export class LectureSchedulingComponent implements OnInit {

    lectures: any[] = [];
    classes: any[] = [];
    filteredSubjects: any[] = [];
    loading = true;
    loadingSubjects = false;
    showForm = false;
    saving = false;
    errorMessage = '';

    // Filter
    filterDate = '';

    // Confirm modal state
    showConfirmModal = false;
    confirmTitle = '';
    confirmMessage = '';
    confirmDetails: string[] = [];
    confirmCallback: (() => void) | null = null;

    // Toast notification state
    toastVisible = false;
    toastMessage = '';
    toastType: 'success' | 'error' = 'success';
    private toastTimer: any;

    readonly TIME_SLOTS = [
        '08:00-09:00', '09:00-10:00', '10:00-11:00', '11:00-12:00',
        '12:00-13:00', '13:00-14:00', '14:00-15:00', '15:00-16:00',
        '16:00-17:00', '17:00-18:00'
    ];

    lectureForm = {
        classId: '',
        subjectId: '',
        date: '',
        timeSlot: ''
    };

    selectedClass: any = null;

    constructor(private teacherService: TeacherService) { }

    ngOnInit(): void {
        this.loadData();
    }

    loadData(): void {
        this.loading = true;

        import('rxjs').then(({ forkJoin }) => {
            const p1 = this.teacherService.getMyLectures();
            const p2 = this.teacherService.getClasses();

            forkJoin([p1, p2]).subscribe({
                next: ([lecturesRes, classesRes]) => {
                    this.lectures = lecturesRes.lectures || [];
                    this.classes = classesRes.classes || [];
                    this.loading = false;
                },
                error: (err) => {
                    this.showToast('Failed to load scheduling data.', 'error');
                    this.loading = false;
                }
            });
        });
    }

    openForm(): void {
        this.showForm = true;
        this.errorMessage = '';
        this.resetForm();
    }

    closeForm(): void {
        this.showForm = false;
        this.resetForm();
    }

    onClassChange(): void {
        this.lectureForm.subjectId = '';
        this.filteredSubjects = [];

        if (!this.lectureForm.classId) {
            this.selectedClass = null;
            return;
        }

        this.selectedClass = this.classes.find(c => c._id === this.lectureForm.classId) || null;
        this.loadingSubjects = true;

        this.teacherService.getSubjectsByClass(this.lectureForm.classId).subscribe({
            next: (res) => {
                this.filteredSubjects = res.subjects || [];
                this.loadingSubjects = false;
            },
            error: () => { this.loadingSubjects = false; }
        });
    }

    submitForm(): void {
        if (!this.lectureForm.classId || !this.lectureForm.subjectId || !this.lectureForm.date || !this.lectureForm.timeSlot) {
            this.errorMessage = 'All fields are required.';
            return;
        }

        this.saving = true;
        this.errorMessage = '';

        this.teacherService.selfAssignLecture(this.lectureForm).subscribe({
            next: () => {
                this.saving = false;
                this.closeForm();
                this.loadData();
            },
            error: (err) => {
                this.saving = false;
                this.errorMessage = err.error?.message || 'Failed to schedule lecture. Please try again.';
            }
        });
    }

    deleteLecture(id: string): void {
        const lecture = this.lectures.find(l => l._id === id);
        const lectureName = lecture ? `${lecture.subject?.name || 'Unknown'} – ${new Date(lecture.date).toLocaleDateString()}` : 'this lecture';

        this.openConfirmModal(
            'Delete Lecture',
            'Are you sure you want to delete this scheduled lecture?',
            [lectureName],
            () => {
                this.teacherService.deleteMyLecture(id).subscribe({
                    next: () => {
                        this.showToast('Lecture deleted successfully!', 'success');
                        this.loadData();
                    },
                    error: (err) => this.showToast(err.error?.message || 'Failed to delete lecture.', 'error')
                });
            }
        );
    }

    resetForm(): void {
        this.lectureForm = { classId: '', subjectId: '', date: '', timeSlot: '' };
        this.selectedClass = null;
        this.filteredSubjects = [];
    }

    isUpcoming(date: string): boolean {
        return new Date(date) >= new Date(new Date().toDateString());
    }

    groupByDate(): { date: string; items: any[] }[] {
        const map = new Map<string, any[]>();

        let lecturesToGroup = this.lectures;
        if (this.filterDate) {
            lecturesToGroup = this.lectures.filter(l =>
                new Date(l.date).toDateString() === new Date(this.filterDate).toDateString()
            );
        }

        lecturesToGroup.forEach(l => {
            const d = new Date(l.date).toDateString();
            if (!map.has(d)) map.set(d, []);
            map.get(d)!.push(l);
        });
        return Array.from(map.entries()).map(([date, items]) => ({ date, items }));
    }

    clearFilter(): void {
        this.filterDate = '';
    }

    // --- Confirm Modal ---
    openConfirmModal(title: string, message: string, details: string[], callback: () => void): void {
        this.confirmTitle = title;
        this.confirmMessage = message;
        this.confirmDetails = details;
        this.confirmCallback = callback;
        this.showConfirmModal = true;
    }

    onConfirm(): void {
        this.showConfirmModal = false;
        if (this.confirmCallback) this.confirmCallback();
    }

    onCancelConfirm(): void {
        this.showConfirmModal = false;
        this.confirmCallback = null;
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
