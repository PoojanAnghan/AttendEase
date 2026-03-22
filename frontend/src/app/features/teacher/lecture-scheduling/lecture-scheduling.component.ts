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
    myAssignments: any[] = [];
    loading = true;
    showForm = false;
    saving = false;
    errorMessage = '';
    isEditMode = false;
    editLectureId = '';

    // Filter
    filterDate = '';

    // Cascading dropdown data derived from assignments
    departments: any[] = [];
    filteredCourses: any[] = [];
    filteredClasses: any[] = [];
    filteredSubjects: any[] = [];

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
        departmentId: '',
        courseId: '',
        classId: '',
        subjectId: '',
        date: '',
        timeSlot: ''
    };

    constructor(private teacherService: TeacherService) { }

    ngOnInit(): void {
        this.loadData();
    }

    loadData(): void {
        this.loading = true;

        import('rxjs').then(({ forkJoin }) => {
            forkJoin([
                this.teacherService.getMyLectures(),
                this.teacherService.getMyAssignments()
            ]).subscribe({
                next: ([lecturesRes, assignmentsRes]) => {
                    this.lectures = lecturesRes.lectures || [];
                    this.myAssignments = assignmentsRes.assignments || [];
                    this.buildDepartments();
                    this.loading = false;
                },
                error: () => {
                    this.showToast('Failed to load scheduling data.', 'error');
                    this.loading = false;
                }
            });
        });
    }

    /** Derive unique departments from the teacher's assignments */
    buildDepartments(): void {
        const deptMap = new Map<string, any>();
        for (const a of this.myAssignments) {
            const dept = a.classId?.department;
            if (dept && dept._id && !deptMap.has(dept._id)) {
                deptMap.set(dept._id, { _id: dept._id, name: dept.name });
            }
        }
        this.departments = Array.from(deptMap.values());
    }

    onDeptChange(): void {
        this.lectureForm.courseId = '';
        this.lectureForm.classId = '';
        this.lectureForm.subjectId = '';
        this.filteredClasses = [];
        this.filteredSubjects = [];

        if (!this.lectureForm.departmentId) {
            this.filteredCourses = [];
            return;
        }

        const courseMap = new Map<string, any>();
        for (const a of this.myAssignments) {
            const dept = a.classId?.department;
            const course = a.classId?.course;
            if (dept?._id === this.lectureForm.departmentId && course && !courseMap.has(course._id)) {
                courseMap.set(course._id, { _id: course._id, name: course.name, code: course.code });
            }
        }
        this.filteredCourses = Array.from(courseMap.values());

        if (this.filteredCourses.length === 1) {
            this.lectureForm.courseId = this.filteredCourses[0]._id;
            this.onCourseChange();
        }
    }

    onCourseChange(): void {
        this.lectureForm.classId = '';
        this.lectureForm.subjectId = '';
        this.filteredSubjects = [];

        if (!this.lectureForm.courseId) {
            this.filteredClasses = [];
            return;
        }

        const classMap = new Map<string, any>();
        for (const a of this.myAssignments) {
            const cls = a.classId;
            if (cls?.department?._id === this.lectureForm.departmentId &&
                cls?.course?._id === this.lectureForm.courseId &&
                !classMap.has(cls._id)) {
                classMap.set(cls._id, cls);
            }
        }
        this.filteredClasses = Array.from(classMap.values());

        if (this.filteredClasses.length === 1) {
            this.lectureForm.classId = this.filteredClasses[0]._id;
            this.onClassChange();
        }
    }

    onClassChange(): void {
        this.lectureForm.subjectId = '';

        if (!this.lectureForm.classId) {
            this.filteredSubjects = [];
            return;
        }

        this.filteredSubjects = this.myAssignments
            .filter(a => {
                const cId = typeof a.classId === 'object' ? a.classId._id : a.classId;
                return cId === this.lectureForm.classId;
            })
            .map(a => a.subjectId)
            .filter((s: any) => s != null);

        // de-duplicate subjects
        const seen = new Set<string>();
        this.filteredSubjects = this.filteredSubjects.filter((s: any) => {
            if (seen.has(s._id)) return false;
            seen.add(s._id);
            return true;
        });

        if (this.filteredSubjects.length === 1) {
            this.lectureForm.subjectId = this.filteredSubjects[0]._id;
        }
    }

    openForm(): void {
        this.showForm = true;
        this.saving = false;
        this.errorMessage = '';
        this.isEditMode = false;
        this.editLectureId = '';
        this.resetForm();
    }

    openEditForm(lecture: any): void {
        this.showForm = true;
        this.saving = false;
        this.errorMessage = '';
        this.isEditMode = true;
        this.editLectureId = lecture._id;
        
        // Find department and course for the class from myAssignments
        const clsId = typeof lecture.classId === 'object' ? lecture.classId._id : lecture.classId;
        const assignment = this.myAssignments.find(a => {
            const aClsId = typeof a.classId === 'object' ? a.classId._id : a.classId;
            return aClsId === clsId;
        });

        const deptId = assignment?.classId?.department?._id || assignment?.classId?.department;
        const courseId = assignment?.classId?.course?._id || assignment?.classId?.course;

        this.lectureForm = {
            departmentId: deptId || '',
            courseId: courseId || '',
            classId: clsId || '',
            subjectId: lecture.subjectId?._id || '',
            date: new Date(lecture.date).toISOString().split('T')[0], // format to YYYY-MM-DD
            timeSlot: lecture.timeSlot || ''
        };

        // Populate cascading dropdowns based on the selected values
        this.onDeptChange(); // Populates filteredCourses
        this.lectureForm.courseId = courseId || ''; // Re-set because onDeptChange clears it
        this.onCourseChange(); // Populates filteredClasses
        this.lectureForm.classId = clsId || ''; // Re-set because onCourseChange clears it
        this.onClassChange(); // Populates filteredSubjects
        this.lectureForm.subjectId = lecture.subjectId?._id || ''; // Re-set because onClassChange clears it
    }

    closeForm(): void {
        this.showForm = false;
        this.saving = false;
        this.errorMessage = '';
        this.resetForm();
    }

    submitForm(): void {
        if (!this.lectureForm.classId || !this.lectureForm.subjectId || !this.lectureForm.date || !this.lectureForm.timeSlot) {
            this.errorMessage = 'All fields are required.';
            return;
        }

        this.saving = true;
        this.errorMessage = '';

        // Validate date is not in the past
        const selectedDate = new Date(this.lectureForm.date);
        selectedDate.setHours(0, 0, 0, 0);
        
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        if (selectedDate < today) {
            this.errorMessage = 'You cannot schedule a lecture in the past.';
            this.saving = false;
            return;
        }

        // Validate time if it's today
        if (selectedDate.getTime() === today.getTime()) {
            const [startHourStr] = this.lectureForm.timeSlot.split(':');
            const startHour = parseInt(startHourStr, 10);
            const currentHour = new Date().getHours();
            
            if (startHour < currentHour) {
                this.errorMessage = 'You cannot schedule a lecture for a past hour today.';
                this.saving = false;
                return;
            }
        }

        const payload = {
            classId: this.lectureForm.classId,
            subjectId: this.lectureForm.subjectId,
            date: this.lectureForm.date,
            timeSlot: this.lectureForm.timeSlot
        };

        const request$ = this.isEditMode 
            ? this.teacherService.updateMyLecture(this.editLectureId, payload)
            : this.teacherService.selfAssignLecture(payload);

        request$.subscribe({
            next: () => {
                this.saving = false;
                this.showToast(`Lecture ${this.isEditMode ? 'updated' : 'scheduled'} successfully!`, 'success');
                this.closeForm();
                this.loadData();
            },
            error: (err: any) => {
                this.saving = false;
                this.errorMessage = err.error?.message || `Failed to ${this.isEditMode ? 'update' : 'schedule'} lecture. Please try again.`;
            }
        });
    }

    deleteLecture(id: string): void {
        const lecture = this.lectures.find(l => l._id === id);
        const lectureName = lecture ? `${lecture.subjectId?.name || 'Unknown'} – ${new Date(lecture.date).toLocaleDateString()}` : 'this lecture';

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
                    error: (err: any) => this.showToast(err.error?.message || 'Failed to delete lecture.', 'error')
                });
            }
        );
    }

    resetForm(): void {
        this.lectureForm = { departmentId: '', courseId: '', classId: '', subjectId: '', date: '', timeSlot: '' };
        this.filteredCourses = [];
        this.filteredClasses = [];
        this.filteredSubjects = [];
        this.isEditMode = false;
        this.editLectureId = '';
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

    getSelectedClassInfo(): any {
        return this.filteredClasses.find(c => c._id === this.lectureForm.classId);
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
