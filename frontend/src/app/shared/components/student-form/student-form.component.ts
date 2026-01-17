import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminService } from '../../../core/services/admin.service';

@Component({
    selector: 'app-student-form',
    standalone: true,
    imports: [CommonModule, FormsModule],
    templateUrl: './student-form.component.html',
    styleUrls: ['./student-form.component.css']
})
export class StudentFormComponent implements OnInit {
    @Output() save = new EventEmitter<void>();
    @Output() cancel = new EventEmitter<void>();

    showModal = false;
    isEdit = false;
    currentStudentId = '';
    classes: any[] = [];

    studentForm = {
        name: '',
        email: '',
        password: '',
        phone: '',
        rollNumber: '',
        classId: '',
        division: '',
        department: '',
        year: 1,
        semester: 1,
        dateOfBirth: '',
        address: '',
        parentContact: ''
    };

    constructor(private adminService: AdminService) { }

    ngOnInit(): void {
        // We can load classes here or when modal opens
    }

    open(student?: any): void {
        this.showModal = true;
        this.loadClasses(); // Ensure classes are loaded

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

    loadClasses(): void {
        if (this.classes.length === 0) {
            this.adminService.getAllClasses().subscribe({
                next: (res) => {
                    this.classes = res.classes || [];
                },
                error: (err) => console.error('Error loading classes:', err)
            });
        }
    }

    populateForm(student: any): void {
        this.studentForm = {
            name: student.userId?.name || '',
            email: student.userId?.email || '',
            password: student.plainPassword || '',
            phone: student.userId?.phone || '',
            rollNumber: student.rollNumber || '',
            classId: student.class?._id || '',
            division: student.division || '',
            department: student.department || '',
            year: student.year || 1,
            semester: student.semester || 1,
            dateOfBirth: student.dateOfBirth ? student.dateOfBirth.split('T')[0] : '',
            address: student.address || '',
            parentContact: student.parentContact || ''
        };
    }

    resetForm(): void {
        this.studentForm = {
            name: '',
            email: '',
            password: '',
            phone: '',
            rollNumber: '',
            classId: '',
            division: '',
            department: '',
            year: 1,
            semester: 1,
            dateOfBirth: '',
            address: '',
            parentContact: ''
        };
    }

    saveStudent(): void {
        // Validate required fields
        if (!this.studentForm.name || !this.studentForm.email) {
            alert('Please fill in Name and Email');
            return;
        }

        if (!this.isEdit && !this.studentForm.classId) {
            alert('Please select a class');
            return;
        }

        if (this.isEdit) {
            this.adminService.updateStudent(this.currentStudentId, this.studentForm).subscribe({
                next: () => {
                    this.showModal = false;
                    this.save.emit();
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
                },
                error: (err) => {
                    console.error('Error creating student:', err);
                    alert(err.error?.message || 'Error creating student');
                }
            });
        }
    }
}
