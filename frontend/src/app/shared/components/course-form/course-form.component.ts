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
        this.adminService.getAllDepartments(true).subscribe({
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
        // Basic Validation
        if (!this.courseForm.name || !this.courseForm.code || !this.courseForm.department) {
            alert('Please fill all required fields');
            return;
        }

        if (this.isEdit) {
            this.adminService.updateCourse(this.currentCourseId, this.courseForm).subscribe({
                next: () => {
                    this.showModal = false;
                    this.save.emit();
                    alert('Course updated successfully');
                },
                error: (err) => {
                    console.error(err);
                    alert(err.error?.message || 'Error updating course');
                }
            });
        } else {
            this.adminService.createCourse(this.courseForm).subscribe({
                next: () => {
                    this.showModal = false;
                    this.save.emit();
                    alert('Course created successfully');
                },
                error: (err) => {
                    console.error(err);
                    alert(err.error?.message || 'Error creating course');
                }
            });
        }
    }
}
