import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminService } from '../../../core/services/admin.service';

@Component({
    selector: 'app-subject-form',
    standalone: true,
    imports: [CommonModule, FormsModule],
    templateUrl: './subject-form.component.html',
    styleUrls: ['./subject-form.component.css']
})
export class SubjectFormComponent implements OnInit {
    @Output() save = new EventEmitter<void>();
    @Output() cancel = new EventEmitter<void>();

    showModal = false;
    isEdit = false;
    currentSubjectId = '';
    courses: any[] = [];

    // Toast notification state
    toastVisible = false;
    toastMessage = '';
    toastType: 'success' | 'error' = 'success';
    private toastTimer: any;

    subjectForm = {
        code: '',
        name: '',
        course: '',
        department: '',
        semester: '' as string | number,
        credits: 3
    };

    constructor(private adminService: AdminService) { }

    ngOnInit(): void {
        this.loadCourses();
    }

    open(subject?: any): void {
        this.showModal = true;
        this.loadCourses();

        if (subject) {
            this.isEdit = true;
            this.currentSubjectId = subject._id;
            this.populateForm(subject);
        } else {
            this.isEdit = false;
            this.resetForm();
        }
    }

    openWithCourse(courseId: string): void {
        this.showModal = true;
        this.isEdit = false;
        this.resetForm();
        this.loadCourses();

        // The courses might already be loaded or in process. 
        // Best approach is to set the value, and `onCourseChange` will handle department matching if courses are loaded.
        // Wait for courses to load if they aren't, but practically we can just set the form value.
        setTimeout(() => {
            this.subjectForm.course = courseId;
            this.onCourseChange();
        }, 100);
    }

    close(): void {
        this.showModal = false;
        this.cancel.emit();
    }

    loadCourses(): void {
        if (this.courses.length === 0) {
            this.adminService.getAllCourses({ activeOnly: true }).subscribe({
                next: (res) => {
                    this.courses = res.courses || [];
                },
                error: (err) => console.error('Error loading courses:', err)
            });
        }
    }

    // Called when user changes the Course
    onCourseChange(): void {
        const courseId = this.subjectForm.course;
        const selectedCourse = this.courses.find(c => c._id === courseId);

        if (selectedCourse) {
            // Auto-select department from Course
            const deptId = typeof selectedCourse.department === 'object' ? selectedCourse.department._id : selectedCourse.department;
            this.subjectForm.department = deptId;
            
            // Reset semester when course changes
            this.subjectForm.semester = '';
        } else {
            this.subjectForm.department = '';
            this.subjectForm.semester = '';
        }
    }

    populateForm(subject: any): void {
        const courseId = typeof subject.course === 'object' ? subject.course._id : subject.course;
        const deptId = typeof subject.department === 'object' ? subject.department._id : subject.department;

        this.subjectForm = {
            code: subject.code || '',
            name: subject.name || '',
            course: courseId || '',
            department: deptId || '',
            semester: subject.semester || '',
            credits: subject.credits || 3
        };
    }

    resetForm(): void {
        this.subjectForm = {
            code: '',
            name: '',
            course: '',
            department: '',
            semester: '',
            credits: 3
        };
    }

    saveSubject(): void {
        const codePattern = /^[A-Za-z0-9_-]+$/;
        if (!this.subjectForm.code || !codePattern.test(this.subjectForm.code)) {
            this.showToast('Subject Code is required and can only contain letters, numbers, underscore (_) and hyphen (-).', 'error');
            return;
        }

        if (!this.subjectForm.name) {
            this.showToast('Subject Name is required.', 'error');
            return;
        }

        if (!this.subjectForm.course) {
            this.showToast('Please select a course.', 'error');
            return;
        }

        if (!this.subjectForm.semester) {
            this.showToast('Please select a semester.', 'error');
            return;
        }

        if (!this.subjectForm.department) {
            this.showToast('Department is missing. Please re-select the course.', 'error');
            return;
        }

        if (!this.subjectForm.credits || this.subjectForm.credits <= 0) {
            this.showToast('Please enter valid credits.', 'error');
            return;
        }

        if (this.isEdit) {
            this.adminService.updateSubject(this.currentSubjectId, this.subjectForm).subscribe({
                next: () => {
                    this.showModal = false;
                    this.save.emit();
                    this.showToast(`Subject "${this.subjectForm.name}" updated successfully!`, 'success');
                },
                error: (err) => {
                    console.error(err);
                    this.showToast(err.error?.message || 'Error updating subject', 'error');
                }
            });
        } else {
            this.adminService.createSubject(this.subjectForm).subscribe({
                next: () => {
                    this.showModal = false;
                    this.save.emit();
                    this.showToast(`Subject "${this.subjectForm.name}" created successfully!`, 'success');
                },
                error: (err) => {
                    console.error(err);
                    this.showToast(err.error?.message || 'Error creating subject', 'error');
                }
            });
        }
    }

    getDepartmentName(): string {
        if (!this.subjectForm.department) return '';
        const course = this.courses.find(c => c._id === this.subjectForm.course);
        if (course) {
            const dept = course.department;
            return typeof dept === 'object' ? dept.name : 'Unknown Department';
        }
        return '';
    }

    getSemesterOptions(): number[] {
        const courseId = this.subjectForm.course;
        const selectedCourse = this.courses.find(c => c._id === courseId);
        if (selectedCourse && selectedCourse.semesters) {
            return Array.from({ length: selectedCourse.semesters }, (_, i) => i + 1);
        }
        return [];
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
