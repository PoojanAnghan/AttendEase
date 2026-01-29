import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminService } from '../../../core/services/admin.service';

@Component({
    selector: 'app-class-form',
    standalone: true,
    imports: [CommonModule, FormsModule],
    templateUrl: './class-form.component.html',
    styleUrls: ['./class-form.component.css']
})
export class ClassFormComponent implements OnInit {
    @Output() save = new EventEmitter<void>();
    @Output() cancel = new EventEmitter<void>();

    showModal = false;
    isEdit = false;
    currentClassId = '';
    academicYears: string[] = [];
    courses: any[] = [];

    classForm = {
        name: '',
        course: '',
        department: '',
        year: 1,
        semester: 1,
        division: '',
        academicYear: `${new Date().getFullYear()}-${new Date().getFullYear() + 1}`
    };

    allowedSemesters: number[] = [1, 2];

    constructor(private adminService: AdminService) { }

    ngOnInit(): void {
        const currentYear = new Date().getFullYear();
        for (let i = currentYear - 5; i <= currentYear + 5; i++) {
            this.academicYears.push(`${i}-${i + 1}`);
        }
        this.loadCourses();
    }

    open(cls?: any): void {
        this.showModal = true;
        this.loadCourses();
        if (cls) {
            this.isEdit = true;
            this.currentClassId = cls._id;
            this.populateForm(cls);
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

    onCourseChange(): void {
        const courseId = this.classForm.course;
        const selectedCourse = this.courses.find(c => c._id === courseId);

        if (selectedCourse) {
            const deptId = typeof selectedCourse.department === 'object' ? selectedCourse.department._id : selectedCourse.department;
            this.classForm.department = deptId;
        } else {
            this.classForm.department = '';
        }
    }

    formatDivision(): void {
        if (!this.classForm.division) return;
        this.classForm.division = this.classForm.division
            .split(',')
            .map(d => d.trim())
            .filter(d => d.length > 0)
            .join(', ');
    }

    populateForm(cls: any): void {
        const courseId = typeof cls.course === 'object' ? cls.course._id : cls.course;
        const deptId = typeof cls.department === 'object' ? cls.department._id : cls.department;

        this.classForm = {
            name: cls.name || cls.className || '',
            course: courseId || '',
            department: deptId || '',
            year: cls.year || 1,
            semester: cls.semester || 1,
            division: cls.division || '',
            academicYear: cls.academicYear || this.classForm.academicYear
        };

        this.onYearChange(this.classForm.year);
    }

    resetForm(): void {
        const currentYear = new Date().getFullYear();
        this.classForm = {
            name: '',
            course: '',
            department: '',
            year: 1,
            semester: 1,
            division: '',
            academicYear: `${currentYear}-${currentYear + 1}`
        };
    }

    onYearChange(year: number): void {
        const map: Record<number, number[]> = {
            1: [1, 2],
            2: [3, 4],
            3: [5, 6],
            4: [7, 8],
        };

        this.allowedSemesters = map[year] || [];
        if (!this.allowedSemesters.includes(this.classForm.semester)) {
            this.classForm.semester = this.allowedSemesters[0];
        }
    }

    saveClass(): void {
        if (!this.classForm.course) {
            alert('Please select a course.');
            return;
        }
        if (!this.classForm.department) {
            alert('Department is missing. Please re-select the course.');
            return;
        }

        if (this.isEdit) {
            this.adminService.updateClass(this.currentClassId, this.classForm).subscribe({
                next: () => {
                    this.handleCascadingUpdates();
                },
                error: (err) => console.error(err)
            });
        } else {
            this.adminService.createClass(this.classForm).subscribe({
                next: () => {
                    this.showModal = false;
                    this.save.emit();
                    alert('Class created successfully!');
                },
                error: (err) => {
                    console.error('Error creating class:', err);
                    alert(err.error?.message || 'Error creating class');
                }
            });
        }
    }

    handleCascadingUpdates(): void {
        this.adminService.getAllStudents().subscribe({
            next: (res) => {
                const studentsInClass = (res.students || []).filter(
                    (s: any) => s.class?._id === this.currentClassId
                );

                if (studentsInClass.length > 0) {
                    let updatedCount = 0;
                    studentsInClass.forEach((student: any) => {
                        this.adminService.updateStudent(student._id, {
                            classId: this.currentClassId,
                            year: this.classForm.year,
                            semester: this.classForm.semester,
                            department: this.classForm.department
                        }).subscribe({
                            next: () => {
                                updatedCount++;
                                if (updatedCount === studentsInClass.length) {
                                    alert(`Class updated! ${studentsInClass.length} student(s) automatically updated.`);
                                    this.showModal = false;
                                    this.save.emit();
                                }
                            },
                            error: (err) => {
                                console.error('Error updating students:', err);
                                updatedCount++;
                                if (updatedCount === studentsInClass.length) {
                                    alert('Class updated but some students may not have been updated.');
                                    this.showModal = false;
                                    this.save.emit();
                                }
                            }
                        });
                    });
                } else {
                    this.showModal = false;
                    this.save.emit();
                    alert('Class updated successfully!');
                }
            },
            error: (err) => {
                console.error(err);
                this.showModal = false;
                this.save.emit();
            }
        });
    }

    getDepartmentName(): string {
        if (!this.classForm.department) return '';
        const course = this.courses.find(c => c._id === this.classForm.course);
        if (course) {
            const dept = course.department;
            return typeof dept === 'object' ? dept.name : 'Unknown Department';
        }
        return '';
    }
}
