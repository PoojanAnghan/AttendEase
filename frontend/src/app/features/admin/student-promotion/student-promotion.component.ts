import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminService } from '../../../core/services/admin.service';

interface PromotionFilters {
    department: string;
    course: string;
    educationalYear: string;
    academicLevel: number | null;
    semester: number | null;
    division: string;
    year?: number | null; // Keep for backward compatibility internally if needed
}

interface TargetConfig {
    year: number | null;
    semester: number | null;
    division: string;
    academicYear: string;
}

@Component({
    selector: 'app-student-promotion',
    standalone: true,
    imports: [CommonModule, FormsModule],
    templateUrl: './student-promotion.component.html',
    styleUrls: ['./student-promotion.component.css']
})
export class StudentPromotionComponent implements OnInit {
    // Step tracking
    currentStep: number = 1;

    // Data
    courses: any[] = [];
    filteredCourses: any[] = []; // New
    departments: any[] = [];
    classes: any[] = [];
    eligibleStudents: any[] = [];
    selectedStudentIds: string[] = [];
    previewData: any = null;

    // Dropdown Options
    educationalYears: string[] = [];
    academicLevels: any[] = []; // FY, SY, TY
    availableSemesters: number[] = [];
    targetYears: any[] = []; // Dynamic target years based on course duration
    targetSemesters: number[] = []; // Dynamic target semesters based on selected year

    targetAcademicYearsList: string[] = []; // Full list for target selection

    // Filters
    sourceFilters: PromotionFilters = {
        department: '',
        course: '',
        educationalYear: '',
        academicLevel: null,
        semester: null,
        division: ''
    };

    // Target configuration
    targetConfig: TargetConfig = {
        year: null,
        semester: null,
        division: '',
        academicYear: ''
    };

    // UI state
    loading: boolean = false;
    error: string = '';
    success: string = '';
    classValidationError: string = '';

    // Confirm modal state
    showConfirmModal = false;
    confirmTitle = '';
    confirmMessage = '';
    confirmDetails: string[] = [];
    confirmCallback: (() => void) | null = null;

    constructor(private adminService: AdminService) { }

    ngOnInit(): void {
        this.loadDepartments();
        this.generateEducationalYears();
        this.loadCourses(); // Loads all, filtering happens in memory
        this.loadClasses();
        this.setDefaultAcademicYear();
    }

    generateEducationalYears(): void {
        this.educationalYears = []; // Reset array
        this.targetAcademicYearsList = []; // Reset target array
        const currentYear = new Date().getFullYear();
        // Generate last current + next 2 years
        for (let i = 0; i <= 2; i++) {
            const start = currentYear + i;
            const yearStr = `${start}-${start + 1}`;
            this.educationalYears.push(yearStr);
            this.targetAcademicYearsList.push(yearStr);
        }
        // Default to current academic year
        const month = new Date().getMonth(); // 0-11
        const startYear = month >= 5 ? currentYear : currentYear - 1;

        // Only set default if not already set
        if (!this.sourceFilters.educationalYear) {
            this.sourceFilters.educationalYear = `${startYear}-${startYear + 1}`;
        }
    }

    setDefaultAcademicYear(): void {
        const currentYear = new Date().getFullYear();
        this.targetConfig.academicYear = `${currentYear}-${currentYear + 1}`;
    }

    loadCourses(): void {
        this.adminService.getAllCourses().subscribe({
            next: (res) => {
                if (res.success && Array.isArray(res.courses)) {
                    this.courses = res.courses;
                } else {
                    this.courses = [];
                }
            },
            error: (err) => console.error('Error loading courses:', err)
        });
    }

    loadDepartments(): void {
        this.adminService.getAllDepartments(true).subscribe({
            next: (res) => {
                if (res.success && Array.isArray(res.departments)) {
                    this.departments = res.departments;
                } else {
                    this.departments = [];
                }
            },
            error: (err) => console.error('Error loading departments:', err)
        });
    }

    loadClasses(): void {
        this.adminService.getAllClasses(true).subscribe({
            next: (res) => {
                if (res.success && Array.isArray(res.classes)) {
                    this.classes = res.classes;
                } else {
                    this.classes = [];
                }
            },
            error: (err) => console.error('Error loading classes:', err)
        });
    }

    // --- Hierarchical Change Handlers ---

    onDepartmentChange(): void {
        // Reset downstream
        this.sourceFilters.course = '';
        this.filteredCourses = [];
        this.resetDownstreamFromCourse();

        if (this.sourceFilters.department) {
            this.filteredCourses = this.courses.filter(c => c.department._id === this.sourceFilters.department || c.department === this.sourceFilters.department);
        }
    }

    onCourseChange(): void {
        // Reset downstream
        this.resetDownstreamFromCourse();

        if (this.sourceFilters.course) {
            const selectedCourse = this.courses.find(c => c._id === this.sourceFilters.course);
            if (selectedCourse) {
                this.generateAcademicLevels(selectedCourse.duration);
                this.generateTargetYears(selectedCourse.duration);
                this.filterEducationalYears(selectedCourse._id);
            }
        }
    }

    filterEducationalYears(courseId: string): void {
        const availableYears = new Set<string>();

        // Find distinct academic years from classes for this course
        if (this.classes && this.classes.length > 0) {
            this.classes.forEach(cls => {
                if ((cls.course?._id === courseId || cls.course === courseId) && cls.isActive) {
                    availableYears.add(cls.academicYear);
                }
            });
        }

        // Update dropdown options
        if (availableYears.size > 0) {
            this.educationalYears = Array.from(availableYears).sort().reverse(); // Show recent first
            if (this.educationalYears.length > 0) {
                // select the first available year by default if current selection is invalid
                if (!this.educationalYears.includes(this.sourceFilters.educationalYear)) {
                    this.sourceFilters.educationalYear = '';
                }
            }
        } else {
            // Fallback to generated years if no classes found
            this.generateEducationalYears();
        }
    }

    resetDownstreamFromCourse(): void {
        this.sourceFilters.academicLevel = null;
        this.sourceFilters.semester = null;
        this.sourceFilters.division = '';
        this.academicLevels = [];
        this.availableSemesters = [];
        this.eligibleStudents = [];
        this.selectedStudentIds = [];
    }

    generateAcademicLevels(duration: number): void {
        this.academicLevels = [];
        const labels = ['FY', 'SY', 'TY', 'Fourth Year', 'Fifth Year'];
        for (let i = 1; i <= duration; i++) {
            this.academicLevels.push({
                value: i,
                label: labels[i - 1] || `Year ${i}`
            });
        }
    }

    onAcademicLevelChange(): void {
        this.sourceFilters.semester = null;
        this.availableSemesters = [];

        if (this.sourceFilters.academicLevel) {
            // Usually 2 semesters per year. 
            const year = this.sourceFilters.academicLevel;
            const startSem = (year * 2) - 1;
            const endSem = year * 2;
            this.availableSemesters = [startSem, endSem];
        }
    }

    generateTargetYears(duration: number): void {
        this.targetYears = [];
        const labels = ['FY', 'SY', 'TY', 'Fourth Year', 'Fifth Year'];
        for (let i = 1; i <= duration; i++) {
            this.targetYears.push({
                value: i,
                label: labels[i - 1] || `Year ${i}`
            });
        }
    }

    onTargetYearChange(): void {
        this.targetConfig.semester = null;
        this.targetSemesters = [];
        this.classValidationError = '';

        if (this.targetConfig.year) {
            const year = this.targetConfig.year;
            const startSem = (year * 2) - 1;
            const endSem = year * 2;
            this.targetSemesters = [startSem, endSem];
        }
    }

    validateTargetClass(): void {
        // Only validate if all required fields are filled
        if (!this.targetConfig.year || !this.targetConfig.semester ||
            !this.targetConfig.division || !this.targetConfig.academicYear) {
            this.classValidationError = '';
            return;
        }

        const selectedCourse = this.courses.find(c => c._id === this.sourceFilters.course);
        if (!selectedCourse) {
            this.classValidationError = '';
            return;
        }

        // Check if class exists with same course, year, semester, division, academicYear
        const existingClass = this.classes.find(cls => {
            const courseMatch = (cls.course?._id === selectedCourse._id || cls.course === selectedCourse._id);
            const yearMatch = cls.year === this.targetConfig.year;
            const semesterMatch = cls.semester === this.targetConfig.semester;
            const divisionMatch = cls.division === this.targetConfig.division;
            const academicYearMatch = cls.academicYear === this.targetConfig.academicYear;

            return courseMatch && yearMatch && semesterMatch && divisionMatch && academicYearMatch;
        });

        if (existingClass) {
            if (existingClass.isActive) {
                this.classValidationError = `Error: A class already exists for ${selectedCourse.name} - Year ${this.targetConfig.year}, Semester ${this.targetConfig.semester}, Division ${this.targetConfig.division} (${this.targetConfig.academicYear})`;
            } else {
                this.classValidationError = `Warning: A class exists but is deactivated for ${selectedCourse.name} - Year ${this.targetConfig.year}, Semester ${this.targetConfig.semester}, Division ${this.targetConfig.division} (${this.targetConfig.academicYear}). Promotion will proceed.`;
            }
        } else {
            this.classValidationError = '';
        }
    }

    // Step 1: Load eligible students
    loadEligibleStudents(): void {
        if (!this.validateSourceFilters()) {
            this.error = 'Please fill in all source filters';
            return;
        }

        // Final Semester Validation
        if (this.sourceFilters.semester && this.sourceFilters.course) {
            const selectedCourse = this.courses.find(c => c._id === this.sourceFilters.course);
            if (selectedCourse) {
                const totalSemesters = selectedCourse.duration * 2;
                if (this.sourceFilters.semester >= totalSemesters) {
                    this.error = `Cannot promote students in Semester ${this.sourceFilters.semester} as it is the final semester for this course.`;
                    this.eligibleStudents = [];
                    return;
                }
            }
        }

        this.loading = true;
        this.error = '';

        const params = {
            course: this.sourceFilters.course,
            department: this.sourceFilters.department,
            year: this.sourceFilters.academicLevel?.toString() || '', // Map Level -> Year
            semester: this.sourceFilters.semester?.toString() || '',
            division: this.sourceFilters.division,
            // educationalYear: this.sourceFilters.educationalYear
        };

        this.adminService.getEligibleStudents(params).subscribe({
            next: (res) => {
                this.loading = false;
                if (res.success) {
                    this.eligibleStudents = res.students;
                    this.selectedStudentIds = res.students.map((s: any) => s._id);
                    this.success = `Found ${res.count} eligible students`;
                }
            },
            error: (err) => {
                this.loading = false;
                this.error = err.error?.message || 'Error loading students';
            }
        });
    }

    validateSourceFilters(): boolean {
        return !!(
            this.sourceFilters.department &&
            this.sourceFilters.course &&
            this.sourceFilters.educationalYear &&
            this.sourceFilters.academicLevel &&
            this.sourceFilters.semester &&
            this.sourceFilters.division
        );
    }

    toggleStudentSelection(studentId: string): void {
        const index = this.selectedStudentIds.indexOf(studentId);
        if (index > -1) {
            this.selectedStudentIds.splice(index, 1);
        } else {
            this.selectedStudentIds.push(studentId);
        }
    }

    selectAll(): void {
        this.selectedStudentIds = this.eligibleStudents.map(s => s._id);
    }

    deselectAll(): void {
        this.selectedStudentIds = [];
    }

    // Step 2: Preview promotion
    previewPromotionChanges(): void {
        if (this.selectedStudentIds.length === 0) {
            this.error = 'Please select at least one student';
            return;
        }

        if (!this.validateTargetConfig()) {
            this.error = 'Please fill in all target configuration fields';
            return;
        }

        if (this.classValidationError && this.classValidationError.startsWith('Error')) {
            this.error = 'Please resolve class validation errors before proceeding';
            return;
        }

        this.loading = true;
        this.error = '';

        const config = {
            studentIds: this.selectedStudentIds,
            targetConfig: this.targetConfig
        };

        this.adminService.previewPromotion(config).subscribe({
            next: (res) => {
                this.loading = false;
                if (res.success) {
                    this.previewData = res;
                    this.currentStep = 3;
                }
            },
            error: (err) => {
                this.loading = false;
                this.error = err.error?.message || 'Error previewing promotion';
            }
        });
    }

    validateTargetConfig(): boolean {
        return !!(
            this.targetConfig.year &&
            this.targetConfig.semester &&
            this.targetConfig.division &&
            this.targetConfig.academicYear
        );
    }

    // Step 3: Execute promotion
    executePromotionNow(): void {
        this.openConfirmModal(
            'Execute Promotion',
            'Are you sure you want to execute this promotion? This action cannot be easily undone.',
            [`${this.selectedStudentIds.length} student(s) will be promoted`],
            () => {
                this.loading = true;
                this.error = '';

                const config = {
                    studentIds: this.selectedStudentIds,
                    targetConfig: this.targetConfig,
                    academicYear: this.targetConfig.academicYear
                };

                this.adminService.executePromotion(config).subscribe({
                    next: (res) => {
                        this.loading = false;
                        if (res.success) {
                            this.success = res.message;
                            this.currentStep = 4;
                        }
                    },
                    error: (err) => {
                        this.loading = false;
                        this.error = err.error?.message || 'Error executing promotion';
                    }
                });
            }
        );
    }

    // Navigation
    nextStep(): void {
        if (this.currentStep === 1 && this.selectedStudentIds.length > 0) {
            this.currentStep = 2;
        } else if (this.currentStep === 2) {
            this.previewPromotionChanges();
        }
    }

    previousStep(): void {
        if (this.currentStep > 1) {
            this.currentStep--;
        }
    }

    reset(): void {
        this.currentStep = 1;
        this.eligibleStudents = [];
        this.selectedStudentIds = [];
        this.previewData = null;
        this.error = '';
        this.success = '';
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
}
