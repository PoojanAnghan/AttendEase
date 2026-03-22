import { Component, EventEmitter, Input, OnInit, Output, HostListener } from '@angular/core';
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
    departments: any[] = [];
    filteredCourses: any[] = [];
    allowedYears: number[] = [];
    allowedSemesters: number[] = [];
    courses: any[] = []; // Base list of all courses
    classes: any[] = [];
    classValidationError: string = '';

    // Subject multi-select
    availableSubjects: any[] = [];
    selectedSubjectIds: string[] = [];
    showSubjectDropdown = false;

    // Toast notification state
    toastVisible = false;
    toastMessage = '';
    toastType: 'success' | 'error' = 'success';
    private toastTimer: any;

    classForm = {
        name: '',
        course: '',
        department: '',
        year: 0,
        semester: 0,
        division: '',
        academicYear: `${new Date().getFullYear()}-${new Date().getFullYear() + 1}`
    };

    constructor(private adminService: AdminService) { }

    ngOnInit(): void {
        this.generateAcademicYears();
        this.loadDepartments();
        this.loadCourses();
    }

    generateAcademicYears(): void {
        const currentYear = new Date().getFullYear();
        this.academicYears = [
            `${currentYear - 1}-${currentYear}`,
            `${currentYear}-${currentYear + 1}`,
        ];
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
        this.adminService.getAllCourses({ activeOnly: true }).subscribe({
            next: (res: any) => {
                this.courses = res.courses || [];
            },
            error: (err: any) => console.error('Error loading courses:', err)
        });
    }

    loadDepartments(): void {
        this.adminService.getAllDepartments().subscribe({
            next: (res: any) => {
                this.departments = res.departments || [];
            },
            error: (err: any) => console.error('Error loading departments:', err)
        });
    }

    onDepartmentChange(): void {
        this.filteredCourses = this.courses.filter(c =>
            (c.department?._id || c.department) === this.classForm.department
        );
        this.classForm.course = '';
        this.classForm.year = 0;
        this.classForm.semester = 0;
        this.allowedYears = [];
        this.allowedSemesters = [];
        this.updateClassName();
    }

    onCourseChange(): void {
        const selectedCourse = this.courses.find(c => c._id === this.classForm.course);
        if (selectedCourse) {
            this.allowedYears = Array.from({ length: selectedCourse.duration || 3 }, (_, i) => i + 1);
            this.classForm.year = 0;
            this.classForm.semester = 0;
            this.allowedSemesters = [];
        } else {
            this.allowedYears = [];
        }
        this.updateClassName();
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

        // Load subjects for this course/semester and pre-select those already linked
        if (courseId && cls.semester) {
            this.adminService.getAllSubjects({
                course: courseId,
                semester: cls.semester,
                limit: 200
            }).subscribe({
                next: (res: any) => {
                    this.availableSubjects = res.subjects || [];
                    // Pre-select subjects that already have this class in their classes array
                    this.selectedSubjectIds = this.availableSubjects
                        .filter((s: any) => {
                            const classIds = (s.classes || []).map((c: any) => typeof c === 'object' ? c._id : c);
                            return classIds.includes(cls._id);
                        })
                        .map((s: any) => s._id);
                },
                error: (err: any) => console.error('Error loading subjects:', err)
            });
        }
    }

    resetForm(): void {
        this.classForm = {
            name: '',
            course: '',
            department: '',
            year: 0,
            semester: 0,
            division: '',
            academicYear: `${new Date().getFullYear()}-${new Date().getFullYear() + 1}`
        };
        this.allowedYears = [];
        this.allowedSemesters = [];
        this.classValidationError = '';
        this.availableSubjects = [];
        this.selectedSubjectIds = [];
    }

    onYearChange(year: number): void {
        if (!year) {
            this.allowedSemesters = [];
            return;
        }
        // Year 1: Sem 1, 2
        // Year 2: Sem 3, 4
        // Year 3: Sem 5, 6
        // Year 4: Sem 7, 8
        const s1 = (year * 2) - 1;
        const s2 = year * 2;
        this.allowedSemesters = [s1, s2];

        if (!this.allowedSemesters.includes(this.classForm.semester)) {
            this.classForm.semester = 0;
        }
        this.updateClassName();
    }

    onSemesterChange(): void {
        this.updateClassName();
        this.loadSubjects();
    }

    // --- Subject Multi-Select ---
    loadSubjects(): void {
        if (!this.classForm.course || !this.classForm.semester || this.classForm.semester === 0) {
            this.availableSubjects = [];
            this.selectedSubjectIds = [];
            return;
        }
        this.adminService.getAllSubjects({
            course: this.classForm.course,
            semester: this.classForm.semester,
            limit: 200
        }).subscribe({
            next: (res: any) => {
                this.availableSubjects = res.subjects || [];
                // Keep only selections that are still valid
                const validIds = this.availableSubjects.map((s: any) => s._id);
                this.selectedSubjectIds = this.selectedSubjectIds.filter(id => validIds.includes(id));
            },
            error: (err: any) => console.error('Error loading subjects:', err)
        });
    }

    isSubjectSelected(subjectId: string): boolean {
        return this.selectedSubjectIds.includes(subjectId);
    }

    toggleSubject(subjectId: string): void {
        if (this.isSubjectSelected(subjectId)) {
            this.removeSubject(subjectId);
        } else {
            this.selectedSubjectIds.push(subjectId);
        }
    }

    removeSubject(subjectId: string): void {
        this.selectedSubjectIds = this.selectedSubjectIds.filter(id => id !== subjectId);
    }

    selectAllSubjects(): void {
        if (this.selectedSubjectIds.length === this.availableSubjects.length) {
            this.selectedSubjectIds = [];
        } else {
            this.selectedSubjectIds = this.availableSubjects.map((s: any) => s._id);
        }
    }

    getSelectedSubjects(): any[] {
        return this.availableSubjects.filter((s: any) => this.isSubjectSelected(s._id));
    }

    toggleSubjectDropdown(event: Event): void {
        if (!this.classForm.course || !this.classForm.semester || this.classForm.semester === 0) {
            return;
        }
        event.stopPropagation();
        this.showSubjectDropdown = !this.showSubjectDropdown;
    }

    @HostListener('document:click', ['$event'])
    onDocumentClick(event: MouseEvent): void {
        this.showSubjectDropdown = false;
    }

    updateClassName(): void {
        this.classForm.name = this.generateClassName();
        this.validateClassUniqueness();
    }

    loadClasses(): void {
        this.adminService.getAllClasses(true).subscribe({
            next: (res: any) => {
                this.classes = res.classes || [];
            },
            error: (err: any) => console.error('Error loading classes:', err)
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
        if (!this.classForm.course || !this.classForm.year || !this.classForm.semester || !this.classForm.division) {
            return '';
        }
        const course = this.courses.find(c => c._id === this.classForm.course);
        const courseCode = course ? (course.code || 'CODE') : 'CODE';
        // Format: BCA – 1/2 – A
        return `${courseCode} – ${this.classForm.year}/${this.classForm.semester} – ${this.classForm.division.trim()}`;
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
            this.adminService.updateClass(this.currentClassId, { ...this.classForm, subjects: this.selectedSubjectIds }).subscribe({
                next: () => {
                    this.handleCascadingUpdates();
                },
                error: (err: any) => {
                    console.error(err);
                    this.showToast(err.error?.message || 'Error updating class', 'error');
                }
            });
        } else {
            this.adminService.createClass({ ...this.classForm, subjects: this.selectedSubjectIds }).subscribe({
                next: () => {
                    this.showModal = false;
                    this.save.emit();
                    this.showToast(`Class "${this.classForm.name}" created successfully!`, 'success');
                },
                error: (err: any) => {
                    console.error('Error creating class:', err);
                    this.showToast(err.error?.message || 'Error creating class', 'error');
                }
            });
        }
    }

    handleCascadingUpdates(): void {
        this.adminService.getAllStudents().subscribe({
            next: (res: any) => {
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
                            error: (err: any) => {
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
            error: (err: any) => {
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
