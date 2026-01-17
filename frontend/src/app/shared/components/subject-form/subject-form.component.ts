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

    subjectForm = {
        code: '',
        name: '',
        department: '',
        classes: [] as string[],
        credits: 3
    };

    constructor(private adminService: AdminService) { }

    ngOnInit(): void {
        // Load classes later or now? Better to load when opening if needed.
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
                },
                error: (err) => console.error('Error loading classes:', err)
            });
        }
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

    toggleClassSelection(classId: string): void {
        const index = this.subjectForm.classes.indexOf(classId);
        if (index > -1) {
            this.subjectForm.classes.splice(index, 1);
        } else {
            this.subjectForm.classes.push(classId);
        }
    }

    isClassSelected(classId: string): boolean {
        return this.subjectForm.classes.includes(classId);
    }

    getSelectedClassNames(): string {
        if (this.subjectForm.classes.length === 0) return 'Select Classes';
        if (this.subjectForm.classes.length === 1) {
            const cls = this.classes.find(c => c._id === this.subjectForm.classes[0]);
            return cls ? (cls.name || cls.className) : '1 class selected';
        }
        return `${this.subjectForm.classes.length} classes selected`;
    }

    saveSubject(): void {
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
