import { Component, EventEmitter, Input, OnInit, Output, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, NgForm } from '@angular/forms';
import { AdminService } from '../../../core/services/admin.service';

@Component({
    selector: 'app-student-form',
    standalone: true,
    imports: [CommonModule, FormsModule],
    templateUrl: './student-form.component.html',
    styleUrls: ['./student-form.component.css']
})
export class StudentFormComponent implements OnInit {
    @ViewChild('studentNgForm') studentNgForm!: NgForm;
    @Output() save = new EventEmitter<void>();
    @Output() cancel = new EventEmitter<void>();

    showModal = false;
    isEdit = false;
    currentStudentId = '';
    originalClassId = '';

    // Toast notification state
    toastVisible = false;
    toastMessage = '';
    toastType: 'success' | 'error' = 'success';
    private toastTimer: any;

    // Data Stores
    departments: any[] = [];
    courses: any[] = [];
    classes: any[] = []; // All classes

    // Filtered Options
    filteredCourses: any[] = [];
    availableDivisions: string[] = [];
    availableYears: number[] = [];
    availableSemesters: number[] = [];

    studentForm = {
        name: '',
        email: '',
        password: '',
        phone: '',
        rollNumber: null as number | null,
        classId: '', // The final result
        department: '', // Selected Dept ID
        course: '',     // Selected Course ID
        division: '',
        year: null as number | null,
        semester: null as number | null,
        dateOfBirth: '',
        address: '',
        parentContact: ''
    };

    constructor(private adminService: AdminService) { }

    ngOnInit(): void {
        this.loadData();
    }

    loadData(): void {
        // Load Departments
        this.adminService.getAllDepartments({ activeOnly: true }).subscribe({
            next: (res) => this.departments = res.departments || [],
            error: (err) => console.error('Error loading departments', err)
        });

        // Load Courses
        this.adminService.getAllCourses({ activeOnly: true }).subscribe({
            next: (res) => this.courses = res.courses || [],
            error: (err) => console.error('Error loading courses', err)
        });

        // Load Classes (needed for filtering)
        this.adminService.getAllClasses().subscribe({
            next: (res) => this.classes = res.classes || [],
            error: (err) => console.error('Error loading classes', err)
        });
    }

    open(student?: any): void {
        this.showModal = true;
        this.loadData();
        if (student) {
            this.isEdit = true;
            this.currentStudentId = student._id;
            this.populateForm(student);
        } else {
            this.isEdit = false;
            this.resetForm();
        }
    }

    close(): void {
        this.showModal = false;
        this.cancel.emit();
    }

    populateForm(student: any): void {
        // We need to reconstruct the hierarchy based on the student's class
        const currentClass = student.class;
        // Note: student.class might be populated or just ID. 
        // Best to find the class object from our loaded classes if possible, 
        // or rely on what's in the student object if populated. 
        // Assuming student.class is populated based on previous patterns.

        const deptId = typeof student.department === 'object' ? student.department._id : student.department;
        const classObj = this.classes.find(c => c._id === (currentClass._id || currentClass));
        const courseId = classObj ? (typeof classObj.course === 'object' ? classObj.course._id : classObj.course) : '';

        this.studentForm = {
            name: student.userId?.name || '',
            email: student.userId?.email || '',
            password: student.plainPassword || '',
            phone: student.userId?.phone || '',
            rollNumber: student.rollNumber || null,
            classId: student.class?._id || '',
            department: deptId || '',
            course: courseId || '',
            division: student.division || '',
            year: student.year || null,
            semester: student.semester || null,
            dateOfBirth: student.dateOfBirth ? student.dateOfBirth.split('T')[0] : '',
            address: student.address || '',
            parentContact: student.parentContact || ''
        };

        // Trigger cascading filters to populate dropdowns
        this.originalClassId = this.studentForm.classId;
        if (this.studentForm.course) this.onCourseChange(false);
        if (this.studentForm.year) this.onYearChange(false);
        if (this.studentForm.semester) this.onSemesterChange(false);
        if (this.studentForm.division) this.onDivisionChange(true);

        // Ensure the roll number wasn't overridden locally by cascades
        this.studentForm.rollNumber = student.rollNumber || null;
    }

    resetForm(): void {
        this.originalClassId = '';
        this.studentForm = {
            name: '',
            email: '',
            password: '',
            phone: '',
            rollNumber: null,
            classId: '',
            department: '',
            course: '',
            division: '',
            year: null,
            semester: null,
            dateOfBirth: '',
            address: '',
            parentContact: ''
        };
        this.filteredCourses = [];
        this.availableDivisions = [];
        this.availableYears = [];
        this.availableSemesters = [];
    }

    // --- Hierarchical Change Handlers (New Flow: Course -> Dept -> Year -> Sem -> Div) ---

    onCourseChange(resetDownstream: boolean = true): void {
        if (resetDownstream) {
            this.studentForm.department = '';
            this.studentForm.year = null;
            this.studentForm.semester = null;
            this.studentForm.division = '';
            this.studentForm.classId = '';
        }

        if (!this.studentForm.course) {
            this.availableYears = [];
            return;
        }

        // 1. Auto-populate Department
        const courseObj = this.courses.find(c => c._id === this.studentForm.course);
        if (courseObj) {
            this.studentForm.department = typeof courseObj.department === 'object' ? courseObj.department._id : courseObj.department;
        }

        // 2. Fetch Years for this Course
        const classesForCourse = this.classes.filter(c => {
            const cCourseId = typeof c.course === 'object' ? c.course._id : c.course;
            return cCourseId === this.studentForm.course;
        });

        const years = new Set(classesForCourse.map(c => c.year));
        this.availableYears = Array.from(years).sort((a, b) => a - b);
    }

    onYearChange(resetDownstream: boolean = true): void {
        if (resetDownstream) {
            this.studentForm.semester = null;
            this.studentForm.division = '';
            this.studentForm.classId = '';
        }

        if (this.studentForm.year === null) {
            this.availableSemesters = [];
            return;
        }

        // Find semesters for Course + Year
        const classesForYear = this.classes.filter(c => {
            const cCourseId = typeof c.course === 'object' ? c.course._id : c.course;
            return cCourseId === this.studentForm.course && c.year == this.studentForm.year;
        });

        const sems = new Set(classesForYear.map(c => c.semester));
        this.availableSemesters = Array.from(sems).sort((a, b) => a - b);
    }

    onSemesterChange(resetDownstream: boolean = true): void {
        if (resetDownstream) {
            this.studentForm.division = '';
            this.studentForm.classId = '';
        }

        if (this.studentForm.semester === null) {
            this.availableDivisions = [];
            return;
        }

        // Find divisions for Course + Year + Sem
        const classesForSem = this.classes.filter(c => {
            const cCourseId = typeof c.course === 'object' ? c.course._id : c.course;
            return cCourseId === this.studentForm.course &&
                c.year == this.studentForm.year &&
                c.semester == this.studentForm.semester;
        });

        const divs = new Set(classesForSem.map(c => c.division));
        this.availableDivisions = Array.from(divs).sort();
    }

    onDivisionChange(isInitialization: boolean = false): void {
        // Find the specific Class ID
        const matchingClass = this.classes.find(c => {
            const cCourseId = typeof c.course === 'object' ? c.course._id : c.course;
            return cCourseId === this.studentForm.course &&
                c.division === this.studentForm.division &&
                c.year == this.studentForm.year &&
                c.semester == this.studentForm.semester;
        });

        if (matchingClass) {
            this.studentForm.classId = matchingClass._id;
        } else {
            this.studentForm.classId = '';
        }

        if (!isInitialization) {
            if (!this.isEdit || (this.isEdit && this.studentForm.classId !== this.originalClassId)) {
                this.fetchGeneratedRollNumber();
            }
        }
    }

    onRollNumberInput(): void {
        // Disabled as per latest requirement
    }

    fetchGeneratedRollNumber(): void {
        const { classId } = this.studentForm;
        if (classId) {
            this.adminService.getNextRollNumber(classId).subscribe({
                next: (res) => {
                    this.studentForm.rollNumber = res.nextRollNumber;
                },
                error: (err) => console.error('Error fetching next roll number', err)
            });
        }
    }

    saveStudent(): void {
        if (this.studentNgForm.invalid) {
            this.studentNgForm.form.markAllAsTouched();
            return;
        }

        // Removed strict classId validation to allow optional assignment

        if (this.isEdit) {
            this.adminService.updateStudent(this.currentStudentId, this.studentForm).subscribe({
                next: () => {
                    this.showModal = false;
                    this.save.emit();
                    this.showToast(`Student "${this.studentForm.name}" updated successfully!`, 'success');
                },
                error: (err: any) => {
                    console.error('Error updating student:', err);
                    this.showToast(err.error?.message || 'Error updating student', 'error');
                }
            });
        } else {
            this.adminService.createStudent(this.studentForm).subscribe({
                next: () => {
                    this.showModal = false;
                    this.save.emit();
                    this.showToast(`Student "${this.studentForm.name}" created successfully!`, 'success');
                },
                error: (err: any) => {
                    console.error('Error creating student:', err);
                    this.showToast(err.error?.message || 'Error creating student', 'error');
                }
            });
        }
    }

    showToast(message: string, type: 'success' | 'error'): void {
        this.toastMessage = message;
        this.toastType = type;
        this.toastVisible = true;

        if (this.toastTimer) clearTimeout(this.toastTimer);
        this.toastTimer = setTimeout(() => {
            this.toastVisible = false;
        }, 3500);
    }

    dismissToast(): void {
        this.toastVisible = false;
        if (this.toastTimer) clearTimeout(this.toastTimer);
    }
}
