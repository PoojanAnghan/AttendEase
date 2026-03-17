import { Component, EventEmitter, OnInit, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminService } from '../../../core/services/admin.service';

@Component({
    selector: 'app-course-form',
    standalone: true,
    imports: [CommonModule, FormsModule],
    templateUrl: './course-form.component.html',
    styleUrls: ['./course-form.component.css']
})
export class CourseFormComponent implements OnInit {
    @Output() save = new EventEmitter<void>();

    showModal = false;
    isEdit = false;
    currentCourseId = '';
    departments: any[] = [];

    // Toast notification state
    toastVisible = false;
    toastMessage = '';
    toastType: 'success' | 'error' = 'success';
    private toastTimer: any;

    courseForm = {
        name: '',
        code: '',
        department: '',
        description: '',
        duration: 3,
        semesters: 6,
        isActive: true
    };

    constructor(private adminService: AdminService) { }

    ngOnInit(): void {
        // Load departments for the dropdown
        this.adminService.getAllDepartments({ activeOnly: true }).subscribe({
            next: (res) => {
                this.departments = res.departments || [];
            },
            error: (err) => console.error('Error loading departments', err)
        });
    }

    open(course?: any): void {
        this.showModal = true;
        if (course) {
            this.isEdit = true;
            this.currentCourseId = course._id;
            this.populateForm(course);
        } else {
            this.isEdit = false;
            this.resetForm();
        }
    }

    close(): void {
        this.showModal = false;
    }

    populateForm(course: any): void {
        this.courseForm = {
            name: course.name || '',
            code: course.code || '',
            department: course.department?._id || course.department || '',
            description: course.description || '',
            duration: course.duration || 3,
            semesters: course.semesters || 6,
            isActive: course.isActive !== undefined ? course.isActive : true
        };
    }

    resetForm(): void {
        this.courseForm = {
            name: '',
            code: '',
            department: '',
            description: '',
            duration: 3,
            semesters: 6,
            isActive: true
        };
    }

    saveCourse(): void {
        if (!this.courseForm.name || !this.courseForm.code || !this.courseForm.department) {
            this.showToast('Please fill all required fields', 'error');
            return;
        }

        const duration = Number(this.courseForm.duration);
        const semesters = Number(this.courseForm.semesters);

        if (duration <= 0 || semesters <= 0) {
            this.showToast('Duration and total semesters must be greater than 0', 'error');
            return;
        }

        if (semesters % duration !== 0) {
            this.showToast(`Total semesters (${semesters}) must be a multiple of duration in years (${duration})`, 'error');
            return;
        }

        if (this.isEdit) {
            this.adminService.updateCourse(this.currentCourseId, this.courseForm).subscribe({
                next: () => {
                    this.showModal = false;
                    this.save.emit();
                    this.showToast(`Course "${this.courseForm.name}" updated successfully!`, 'success');
                },
                error: (err) => {
                    console.error(err);
                    this.showToast(err.error?.message || 'Error updating course', 'error');
                }
            });
        } else {
            this.adminService.createCourse(this.courseForm).subscribe({
                next: () => {
                    this.showModal = false;
                    this.save.emit();
                    this.showToast(`Course "${this.courseForm.name}" created successfully!`, 'success');
                },
                error: (err) => {
                    console.error(err);
                    this.showToast(err.error?.message || 'Error creating course', 'error');
                }
            });
        }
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
