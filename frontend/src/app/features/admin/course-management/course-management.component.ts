import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminService } from '../../../core/services/admin.service';
import { CourseFormComponent } from '../../../shared/components/course-form/course-form.component';

@Component({
    selector: 'app-course-management',
    standalone: true,
    imports: [CommonModule, FormsModule, CourseFormComponent],
    templateUrl: './course-management.component.html',
    styleUrls: ['./course-management.component.css']
})
export class CourseManagementComponent implements OnInit {
    courses: any[] = [];
    filteredCourses: any[] = [];
    deptFilter = '';
    searchQuery = '';
    isLoading = false;

    // For selecting multiple courses
    selectedCourses: string[] = [];
    selectAll = false;

    constructor(private adminService: AdminService) { }

    ngOnInit(): void {
        this.loadCourses();
    }

    loadCourses(): void {
        this.isLoading = true;
        this.adminService.getAllCourses().subscribe({
            next: (res) => {
                this.courses = res.courses;
                this.applyFilter();
                this.isLoading = false;
            },
            error: (err) => {
                console.error('Error loading courses:', err);
                this.isLoading = false;
            }
        });
    }

    applyFilter(): void {
        this.filteredCourses = this.courses.filter(course => {
            const matchSearch = (course.name.toLowerCase().includes(this.searchQuery.toLowerCase()) ||
                course.code.toLowerCase().includes(this.searchQuery.toLowerCase()));
            const matchDept = this.deptFilter ? (course.department?._id === this.deptFilter || course.department?.name === this.deptFilter) : true;
            return matchSearch && matchDept;
        });
        this.clearSelection();
    }

    // Selection Logic
    toggleSelection(courseId: string): void {
        const index = this.selectedCourses.indexOf(courseId);
        if (index > -1) {
            this.selectedCourses.splice(index, 1);
        } else {
            this.selectedCourses.push(courseId);
        }
        this.updateSelectAllState();
    }

    toggleSelectAll(): void {
        if (this.selectAll) {
            this.selectedCourses = this.filteredCourses.map(c => c._id);
        } else {
            this.selectedCourses = [];
        }
    }

    updateSelectAllState(): void {
        this.selectAll = this.filteredCourses.length > 0 &&
            this.selectedCourses.length === this.filteredCourses.length;
    }

    clearSelection(): void {
        this.selectedCourses = [];
        this.selectAll = false;
    }

    // Actions
    deleteCourse(id: string): void {
        if (confirm('Are you sure you want to delete this course?')) {
            this.adminService.deleteCourse(id).subscribe({
                next: () => {
                    this.loadCourses();
                    alert('Course deleted successfully');
                },
                error: (err) => {
                    console.error('Error deleting course:', err);
                    alert(err.error?.message || 'Error deleting course');
                }
            });
        }
    }

    deleteSelected(): void {
        if (confirm(`Are you sure you want to delete ${this.selectedCourses.length} courses?`)) {
            let deletedCount = 0;
            let errorCount = 0;
            const total = this.selectedCourses.length;

            this.selectedCourses.forEach(id => {
                this.adminService.deleteCourse(id).subscribe({
                    next: () => {
                        deletedCount++;
                        if (deletedCount + errorCount === total) {
                            this.loadCourses();
                            alert(`Deleted ${deletedCount} courses.`);
                        }
                    },
                    error: () => {
                        errorCount++;
                        if (deletedCount + errorCount === total) {
                            this.loadCourses();
                            alert(`Deleted ${deletedCount} courses. Failed to delete ${errorCount}.`);
                        }
                    }
                });
            });
        }
    }
}
