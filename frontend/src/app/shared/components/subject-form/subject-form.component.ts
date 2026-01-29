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
    classes: any[] = [];
    filteredClasses: any[] = [];

    subjectForm = {
        code: '',
        name: '',
        department: '',
        classes: [] as string[],
        credits: 3
    };

    constructor(private adminService: AdminService) { }

    ngOnInit(): void {
        this.loadClasses(); // load all classes initially
    }

    open(subject?: any): void {
        this.showModal = true;
        this.loadClasses(); // Ensure classes are available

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

    loadClasses(): void {
        if (this.classes.length === 0) {
            this.adminService.getAllClasses().subscribe({
                next: (res) => {
                    this.classes = res.classes || [];
                    this.filteredClasses = [...this.classes]; // initially show all
                },
                error: (err) => console.error('Error loading classes:', err)
            });
        }
    }

    // Called when user changes the department manually
    onDepartmentChange(): void {
        const dept = this.subjectForm.department;
        if (dept) {
            this.filteredClasses = this.classes.filter(c => c.department === dept);
        } else {
            this.filteredClasses = [...this.classes]; // all classes
        }

        // Remove classes not in selected department
        this.subjectForm.classes = this.subjectForm.classes.filter(id =>
            this.filteredClasses.some(c => c._id === id)
        );
    }

    // Called when user selects/deselects a class
    toggleClassSelection(classId: string, clsDepartment?: string): void {
        const index = this.subjectForm.classes.indexOf(classId);

        if (index > -1) {
            // Deselect class
            this.subjectForm.classes.splice(index, 1);

            // Optional: if no more selected classes, clear department
            if (this.subjectForm.classes.length === 0) {
                this.subjectForm.department = '';
                this.filteredClasses = [...this.classes];
            }
        } else {
            // Select class
            this.subjectForm.classes.push(classId);

            // Auto-select department if not already selected
            if (!this.subjectForm.department && clsDepartment) {
                this.subjectForm.department = clsDepartment;
                this.filteredClasses = this.classes.filter(c => c.department === clsDepartment);
            }
        }
    }

    // Helper to show selected class names
    getSelectedClassNames(): string {
        if (this.subjectForm.classes.length === 0) return 'Select Classes';
        if (this.subjectForm.classes.length === 1) {
            const cls = this.classes.find(c => c._id === this.subjectForm.classes[0]);
            return cls ? (cls.name || cls.className) : '1 class selected';
        }
        return `${this.subjectForm.classes.length} classes selected`;
    }

    populateForm(subject: any): void {
        this.subjectForm = {
            code: subject.code || '',
            name: subject.name || '',
            department: subject.department || '',
            classes: subject.classes?.map((c: any) => c._id || c) || [],
            credits: subject.credits || 3
        };
    }

    resetForm(): void {
        this.subjectForm = {
            code: '',
            name: '',
            department: '',
            classes: [],
            credits: 3
        };
    }

    isClassSelected(classId: string): boolean {
        return this.subjectForm.classes.includes(classId);
    }

    saveSubject(): void {
        // Validation: Subject Code
        const codePattern = /^[A-Za-z0-9_-]+$/;
        if (!this.subjectForm.code || !codePattern.test(this.subjectForm.code)) {
            alert('Subject Code is required and can only contain letters, numbers, underscore (_) and hyphen (-).');
            return;
        }

        // Validation: Subject Name
        if (!this.subjectForm.name) {
            alert('Subject Name is required.');
            return;
        }

        // Validation: Department
        if (!this.subjectForm.department) {
            alert('Please select a department.');
            return;
        }

        // Validation: Classes
        if (!this.subjectForm.classes || this.subjectForm.classes.length === 0) {
            alert('Please select at least one class.');
            return;
        }

        // Validation: Credits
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
                    alert('Error updating subject');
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
                    alert('Error creating subject');
                }
            });
        }
    }
}
