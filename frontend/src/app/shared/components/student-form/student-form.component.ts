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
        rollNumber: '',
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
        this.adminService.getAllDepartments().subscribe({
            next: (res) => this.departments = res.departments || [],
            error: (err) => console.error('Error loading departments', err)
        });

        // Load Courses
        this.adminService.getAllCourses(true).subscribe({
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
            rollNumber: student.rollNumber || '',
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
        if (this.studentForm.department) this.onDepartmentChange(false);
        if (this.studentForm.course) this.onCourseChange(false);
        if (this.studentForm.division) this.onDivisionChange(false);
        if (this.studentForm.year) this.onYearChange(false);
    }

    resetForm(): void {
        this.studentForm = {
            name: '',
            email: '',
            password: '',
            phone: '',
            rollNumber: '',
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

    // --- Hierarchical Change Handlers ---

    onDepartmentChange(resetDownstream: boolean = true): void {
        if (resetDownstream) {
            this.studentForm.course = '';
            this.studentForm.division = '';
            this.studentForm.year = null;
            this.studentForm.semester = null;
            this.studentForm.classId = '';
        }

        if (!this.studentForm.department) {
            this.filteredCourses = [];
            return;
        }

        // Filter courses by department
        // Course model has field 'department' (ObjectId) - check Course.model.js if needed
        // Assuming course.department is populated or ID.
        // If not populated in getAllCourses(true), we might check.
        // Previous code used populate('department'), so checking ID should be safe.

        this.filteredCourses = this.courses.filter(c => {
            const cDeptId = typeof c.department === 'object' ? c.department._id : c.department;
            return cDeptId === this.studentForm.department;
        });
    }

    onCourseChange(resetDownstream: boolean = true): void {
        if (resetDownstream) {
            this.studentForm.division = '';
            this.studentForm.year = null;
            this.studentForm.semester = null;
            this.studentForm.classId = '';
        }

        if (!this.studentForm.course) {
            this.availableDivisions = [];
            return;
        }

        // Find classes for this course to extract divisions
        const classesForCourse = this.classes.filter(c => {
            const cCourseId = typeof c.course === 'object' ? c.course._id : c.course;
            return cCourseId === this.studentForm.course;
        });

        // Extract unique divisions
        const divs = new Set(classesForCourse.map(c => c.division));
        this.availableDivisions = Array.from(divs).sort();
    }

    onDivisionChange(resetDownstream: boolean = true): void {
        if (resetDownstream) {
            this.studentForm.year = null;
            this.studentForm.semester = null;
            this.studentForm.classId = '';
        }

        if (!this.studentForm.division) {
            this.availableYears = [];
            return;
        }

        // Find classes for Course + Division
        const classesForDiv = this.classes.filter(c => {
            const cCourseId = typeof c.course === 'object' ? c.course._id : c.course;
            return cCourseId === this.studentForm.course && c.division === this.studentForm.division;
        });

        // Extract unique years
        const years = new Set(classesForDiv.map(c => c.year));
        this.availableYears = Array.from(years).sort((a, b) => a - b);
    }

    onYearChange(resetDownstream: boolean = true): void {
        if (resetDownstream) {
            this.studentForm.semester = null;
            this.studentForm.classId = '';
        }

        if (this.studentForm.year === null) {
            this.availableSemesters = [];
            return;
        }

        // Find classes for Course + Div + Year
        const classesForYear = this.classes.filter(c => {
            const cCourseId = typeof c.course === 'object' ? c.course._id : c.course;
            return cCourseId === this.studentForm.course &&
                c.division === this.studentForm.division &&
                c.year == this.studentForm.year; // loose equality for safety
        });

        // Extract unique semesters
        const sems = new Set(classesForYear.map(c => c.semester));
        this.availableSemesters = Array.from(sems).sort((a, b) => a - b);
    }

    onSemesterChange(): void {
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
    }


    saveStudent(): void {
        if (this.studentNgForm.invalid) {
            this.studentNgForm.form.markAllAsTouched();
            return;
        }

        if (!this.studentForm.classId) {
            alert('Could not identify a valid Class for the selected combination. Please check your selections.');
            return;
        }

        if (this.isEdit) {
            this.adminService.updateStudent(this.currentStudentId, this.studentForm).subscribe({
                next: () => {
                    this.showModal = false;
                    this.save.emit();
                    alert('Student updated successfully!');
                },
                error: (err) => {
                    console.error('Error updating student:', err);
                    alert(err.error?.message || 'Error updating student');
                }
            });
        } else {
            this.adminService.createStudent(this.studentForm).subscribe({
                next: () => {
                    this.showModal = false;
                    this.save.emit();
                    alert('Student created successfully!');
                },
                error: (err) => {
                    console.error('Error creating student:', err);
                    alert(err.error?.message || 'Error creating student');
                }
            });
        }
    }
}
