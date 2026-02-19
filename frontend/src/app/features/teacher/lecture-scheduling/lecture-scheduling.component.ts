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
        let completed = 0;
        const checkDone = () => { completed++; if (completed === 2) this.loading = false; };

        this.teacherService.getMyLectures().subscribe({
            next: (res) => { this.lectures = res.lectures || []; checkDone(); },
            error: () => checkDone()
        });

        this.teacherService.getClasses().subscribe({
            next: (res) => { this.classes = res.classes || []; checkDone(); },
            error: () => checkDone()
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
        if (!confirm('Are you sure you want to delete this scheduled lecture?')) return;
        this.teacherService.deleteMyLecture(id).subscribe({
            next: () => this.loadData(),
            error: (err) => alert(err.error?.message || 'Failed to delete lecture.')
        });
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
        this.lectures.forEach(l => {
            const d = new Date(l.date).toDateString();
            if (!map.has(d)) map.set(d, []);
            map.get(d)!.push(l);
        });
        return Array.from(map.entries()).map(([date, items]) => ({ date, items }));
    }
}
