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

    subjectForm = {
        code: '',
        name: '',
        course: '',
        department: '',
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

    close(): void {
        this.showModal = false;
        this.cancel.emit();
    }

    loadCourses(): void {
        if (this.courses.length === 0) {
            this.adminService.getAllCourses(true).subscribe({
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
        } else {
            this.subjectForm.department = '';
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
            credits: subject.credits || 3
        };
    }

    resetForm(): void {
        this.subjectForm = {
            code: '',
            name: '',
            course: '',
            department: '',
            credits: 3
        };
    }

    saveSubject(): void {
        // Validation: Subject Code
        const codePattern = /^[A-Za-z0-9_-]+$/;
        if (!this.subjectForm.code || !codePattern.test(this.subjectForm.code)) {
            alert('Subject Code is required and can only contain letters, numbers, underscore (_) and hyphen (-).');
            return;
        }

        if (!this.subjectForm.name) {
            alert('Subject Name is required.');
            return;
        }

        if (!this.subjectForm.course) {
            alert('Please select a course.');
            return;
        }

        if (!this.subjectForm.department) {
            alert('Department is missing. Please re-select the course.');
            return;
        }

        if (!this.subjectForm.credits || this.subjectForm.credits <= 0) {
            alert('Please enter valid credits.');
            return;
        }

        if (this.isEdit) {
            this.adminService.updateSubject(this.currentSubjectId, this.subjectForm).subscribe({
                next: () => {
                    this.showModal = false;
                    this.save.emit();
                    alert('Subject updated successfully!');
                },
                error: (err) => {
                    console.error(err);
                    alert(err.error?.message || 'Error updating subject');
                }
            });
        } else {
            this.adminService.createSubject(this.subjectForm).subscribe({
                next: () => {
                    this.showModal = false;
                    this.save.emit();
                    alert('Subject created successfully!');
                },
                error: (err) => {
                    console.error(err);
                    alert(err.error?.message || 'Error creating subject');
                }
            });
        }
    }

    // Helper for HTML template to get department name
    getDepartmentName(): string {
        if (!this.subjectForm.department) return '';
        const course = this.courses.find(c => c._id === this.subjectForm.course);
        if (course) {
            const dept = course.department;
            return typeof dept === 'object' ? dept.name : 'Unknown Department';
        }
        return '';
    }
}
