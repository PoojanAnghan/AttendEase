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
    classes: any[] = [];
    classValidationError: string = '';

    // Toast notification state
    toastVisible = false;
    toastMessage = '';
    toastType: 'success' | 'error' = 'success';
    private toastTimer: any;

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
        this.loadClasses();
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
            this.adminService.getAllCourses({ activeOnly: true }).subscribe({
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
        this.validateClassUniqueness();
    }

    loadClasses(): void {
        this.adminService.getAllClasses(true).subscribe({
            next: (res) => {
                this.classes = res.classes || [];
            },
            error: (err) => console.error('Error loading classes:', err)
        });
    }

    validateClassUniqueness(): void {
        // We need these fields to generate a name or check duplication by props
        if (!this.classForm.course || !this.classForm.year ||
            !this.classForm.semester || !this.classForm.division ||
            !this.classForm.academicYear) {
            this.classValidationError = '';
            return;
        }

        // 1. Check duplicate by Properties (Course + Year + Sem + Div + AcadYear)
        const existingClassByProps = this.classes.find(cls => {
            const courseMatch = (cls.course?._id === this.classForm.course || cls.course === this.classForm.course);
            const yearMatch = cls.year === this.classForm.year;
            const semesterMatch = cls.semester === this.classForm.semester;
            const divisionMatch = cls.division === this.classForm.division;
            const academicYearMatch = cls.academicYear === this.classForm.academicYear;

            if (this.isEdit && cls._id === this.currentClassId) return false;
            return courseMatch && yearMatch && semesterMatch && divisionMatch && academicYearMatch;
        });

        if (existingClassByProps) {
            const courseName = this.courses.find(c => c._id === this.classForm.course)?.name || 'Unknown';
            if (existingClassByProps.isActive) {
                this.classValidationError = `Error: Active Class already exists with these details: ${courseName} - Year ${this.classForm.year} Sem ${this.classForm.semester} Div ${this.classForm.division} (${this.classForm.academicYear})`;
            } else {
                this.classValidationError = `Error: Class already exists with these details but is inactive. Please reactivate it from the list.`;
            }
            return;
        }

        // 2. Check duplicate by Name
        const nameToCheck = this.classForm.name ? this.classForm.name.trim() : this.generateClassName();
        if (nameToCheck) {
            const existingClassByName = this.classes.find(cls => {
                const clsName = cls.name || cls.className;
                if (!clsName) return false;
                if (this.isEdit && cls._id === this.currentClassId) return false;
                return clsName.toUpperCase() === nameToCheck.toUpperCase();
            });

            if (existingClassByName) {
                this.classValidationError = `Error: A class with the name '${nameToCheck}' already exists.`;
                return;
            }
        }

        this.classValidationError = '';
    }

    generateClassName(): string {
        if (!this.classForm.course || !this.classForm.year || !this.classForm.semester || !this.classForm.division || !this.classForm.academicYear) {
            return '';
        }
        const course = this.courses.find(c => c._id === this.classForm.course);
        const courseCode = course ? (course.code || 'CODE') : 'CODE';
        // Format: BCA-Y3-S6-A-2027-2028
        return `${courseCode}-Y${this.classForm.year}-S${this.classForm.semester}-${this.classForm.division.trim()}-${this.classForm.academicYear}`;
    }

    saveClass(): void {
        if (!this.classForm.course) {
            this.showToast('Please select a course.', 'error');
            return;
        }
        if (!this.classForm.department) {
            this.showToast('Department is missing. Please re-select the course.', 'error');
            return;
        }

        // Auto-generate name if empty
        if (!this.classForm.name || !this.classForm.name.trim()) {
            this.classForm.name = this.generateClassName();
        }

        // Check validation before saving
        if (this.classValidationError) {
            this.showToast(this.classValidationError, 'error');
            return;
        }

        if (this.isEdit) {
            this.adminService.updateClass(this.currentClassId, this.classForm).subscribe({
                next: () => {
                    this.handleCascadingUpdates();
                },
                error: (err) => {
                    console.error(err);
                    this.showToast(err.error?.message || 'Error updating class', 'error');
                }
            });
        } else {
            this.adminService.createClass(this.classForm).subscribe({
                next: () => {
                    this.showModal = false;
                    this.save.emit();
                    this.showToast(`Class "${this.classForm.name}" created successfully!`, 'success');
                },
                error: (err) => {
                    console.error('Error creating class:', err);
                    this.showToast(err.error?.message || 'Error creating class', 'error');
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
                                    this.showToast(`Class updated! ${studentsInClass.length} student(s) automatically updated.`, 'success');
                                    this.showModal = false;
                                    this.save.emit();
                                }
                            },
                            error: (err) => {
                                console.error('Error updating students:', err);
                                updatedCount++;
                                if (updatedCount === studentsInClass.length) {
                                    this.showToast('Class updated but some students may not have been updated.', 'error');
                                    this.showModal = false;
                                    this.save.emit();
                                }
                            }
                        });
                    });
                } else {
                    this.showModal = false;
                    this.save.emit();
                    this.showToast(`Class "${this.classForm.name}" updated successfully!`, 'success');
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
