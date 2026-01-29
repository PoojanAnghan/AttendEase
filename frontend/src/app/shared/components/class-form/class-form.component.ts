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

    classForm = {
        name: '',
        department: '',
        year: 1,
        semester: 1,
        division: '',
        academicYear: `${new Date().getFullYear()}-${new Date().getFullYear() + 1}`
    };

    constructor(private adminService: AdminService) { }

    open(cls?: any): void {
        this.showModal = true;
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

    allowedSemesters: number[] = [1, 2];

    ngOnInit(): void {
        const currentYear = new Date().getFullYear();

        for (let i = currentYear - 5; i <= currentYear + 5; i++) {
            this.academicYears.push(`${i}-${i + 1}`);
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
        this.classForm = {
            name: cls.name || cls.className || '',
            department: cls.department || '',
            year: cls.year || 1,
            semester: cls.semester || 1,
            division: cls.division || '',
            academicYear: cls.academicYear || this.classForm.academicYear
        };

        this.onYearChange(this.classForm.year);
    }

    resetForm(): void {
        this.classForm = {
            name: '',
            department: '',
            year: 1,
            semester: 1,
            division: '',
            academicYear: this.classForm.academicYear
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
        // Only change semester if current value is not in allowedSemesters
        if (!this.allowedSemesters.includes(this.classForm.semester)) {
            this.classForm.semester = this.allowedSemesters[0];
        }

        // Auto-set academic year (optional)
        const currentYear = new Date().getFullYear();
        this.classForm.academicYear = `${currentYear}-${currentYear + 1}`;
    }


    saveClass(): void {
        if (this.isEdit) {
            // Logic from management component: update class and cascading updates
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
        // Check if students need updating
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
}
