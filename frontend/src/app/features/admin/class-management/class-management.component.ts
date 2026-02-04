import { Component, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminService } from '../../../core/services/admin.service';
import { ClassFormComponent } from '../../../shared/components/class-form/class-form.component';

@Component({
  selector: 'app-class-management',
  standalone: true,
  imports: [CommonModule, FormsModule, ClassFormComponent],
  templateUrl: './class-management.component.html',
  styleUrls: ['./class-management.component.css']
})
export class ClassManagementComponent implements OnInit {
  @ViewChild('classFormModal') classFormModal!: ClassFormComponent;

  classes: any[] = [];
  filteredClasses: any[] = [];
  loading = true;
  showBulkUpdateModal = false;
  showStudentsModal = false;
  currentClass: any = null;
  classStudents: any[] = [];
  searchText = '';
  filterYear = '';
  selectedClasses: Set<string> = new Set();
  selectAll = false;
  showInactive = false;

  bulkAllowedSemesters: number[] = [];
  academicYears: string[] = [];
  courses: any[] = [];

  bulkUpdateForm = {
    course: '',
    department: '',
    year: null as number | null,
    semester: null as number | null,
    academicYear: ''
  };

  constructor(private adminService: AdminService) { }

  ngOnInit(): void {
    this.loadClasses();
    this.loadCourses();

    const currentYear = new Date().getFullYear();
    for (let i = currentYear - 5; i <= currentYear + 5; i++) {
      this.academicYears.push(`${i}-${i + 1}`);
    }
  }

  loadCourses(): void {
    this.adminService.getAllCourses(true).subscribe({
      next: (res) => {
        this.courses = res.courses || [];
      },
      error: (err) => console.error('Error loading courses:', err)
    });
  }

  onBulkYearChange(year: number | null): void {
    const map: Record<number, number[]> = {
      1: [1, 2],
      2: [3, 4],
      3: [5, 6],
      4: [7, 8],
    };

    if (year === null) {
      // Restore initial allowed semesters based on selected classes
      this.populateInitialSemesters();
      this.bulkUpdateForm.semester = null;
      return;
    }

    this.bulkAllowedSemesters = map[year] || [];
    this.bulkUpdateForm.semester = this.bulkAllowedSemesters[0];
  }

  onBulkCourseChange(): void {
    const courseId = this.bulkUpdateForm.course;
    if (!courseId) {
      this.bulkUpdateForm.department = '';
      return;
    }

    const selectedCourse = this.courses.find(c => c._id === courseId);
    if (selectedCourse) {
      const dept = selectedCourse.department;
      this.bulkUpdateForm.department = typeof dept === 'object' ? dept._id : dept;
    }
  }

  // Helper to get display name for the department input
  getBulkDepartmentName(): string {
    if (!this.bulkUpdateForm.course) return 'Keep current department';
    const course = this.courses.find(c => c._id === this.bulkUpdateForm.course);
    if (course) {
      const dept = course.department;
      return typeof dept === 'object' ? dept.name : 'Unknown Department';
    }
    return 'Keep current department';
  }


  loadClasses(): void {
    this.adminService.getAllClasses(this.showInactive).subscribe({
      next: (res) => {
        this.classes = res.classes || [];
        this.filteredClasses = [...this.classes];
        this.loading = false;
        this.applyFilters();
      },
      error: (err) => {
        console.error('Error loading classes:', err);
        this.loading = false;
      }
    });
  }

  applyFilters(): void {
    this.filteredClasses = this.classes.filter(cls => {
      const matchesSearch = !this.searchText ||
        (cls.name && cls.name.toLowerCase().includes(this.searchText.toLowerCase())) ||
        (cls.course?.name && cls.course.name.toLowerCase().includes(this.searchText.toLowerCase())) ||
        (cls.department?.name && cls.department.name.toLowerCase().includes(this.searchText.toLowerCase())) ||
        (typeof cls.department === 'string' && cls.department.toLowerCase().includes(this.searchText.toLowerCase()));

      const matchesYear = !this.filterYear ||
        cls.year === parseInt(this.filterYear);

      return matchesSearch && matchesYear;
    });
  }

  getYears(): number[] {
    const years = this.classes.map(c => c.year).filter(Boolean);
    return [...new Set(years)].sort();
  }

  toggleSelectAll(): void {
    if (this.selectAll) {
      this.filteredClasses.forEach(c => this.selectedClasses.add(c._id));
    } else {
      this.selectedClasses.clear();
    }
  }

  toggleSelection(classId: string): void {
    if (this.selectedClasses.has(classId)) {
      this.selectedClasses.delete(classId);
    } else {
      this.selectedClasses.add(classId);
    }
    this.selectAll = this.selectedClasses.size === this.filteredClasses.length;
  }

  toggleClassStatus(cls: any): void {
    const newStatus = !cls.isActive;
    const action = newStatus ? 'activate' : 'deactivate';

    if (confirm(`Are you sure you want to ${action} this class?`)) {
      this.adminService.updateClassStatus(cls._id, newStatus).subscribe({
        next: () => {
          this.loadClasses();
        },
        error: (err) => console.error(err)
      });
    }
  }

  deleteSelected(): void {
    if (this.selectedClasses.size === 0) {
      alert('Please select classes to delete');
      return;
    }

    if (confirm(`Delete ${this.selectedClasses.size} selected class(es)?`)) {
      let deletedCount = 0;
      const totalToDelete = this.selectedClasses.size;

      Array.from(this.selectedClasses).forEach(id => {
        this.adminService.deleteClass(id).subscribe({
          next: () => {
            deletedCount++;
            if (deletedCount === totalToDelete) {
              this.selectedClasses.clear();
              this.selectAll = false;
              this.loadClasses();
            }
          },
          error: (err) => {
            console.error(err);
            deletedCount++;
            if (deletedCount === totalToDelete) {
              this.selectedClasses.clear();
              this.selectAll = false;
              this.loadClasses();
            }
          }
        });
      });
    }
  }

  openAddModal(): void {
    this.classFormModal.open();
  }

  openEditModal(cls: any): void {
    this.classFormModal.open(cls);
  }

  deleteClass(id: string): void {
    if (confirm('Delete this class?')) {
      this.adminService.deleteClass(id).subscribe({
        next: () => this.loadClasses(),
        error: (err) => console.error(err)
      });
    }
  }

  openBulkUpdateModal(): void {
    this.bulkUpdateForm = {
      course: '',
      department: '',
      year: null,
      semester: null,
      academicYear: ''
    };

    // Populate allowed semesters based on selected classes' current years
    this.populateInitialSemesters();
    this.showBulkUpdateModal = true;
  }

  populateInitialSemesters(): void {
    const selectedClassIds = Array.from(this.selectedClasses);
    const selectedClassObjects = this.classes.filter(c => selectedClassIds.includes(c._id));

    if (selectedClassObjects.length === 0) {
      this.bulkAllowedSemesters = [];
      return;
    }

    // Get unique years from selected classes
    const years = [...new Set(selectedClassObjects.map(c => c.year).filter(Boolean))];

    const map: Record<number, number[]> = {
      1: [1, 2],
      2: [3, 4],
      3: [5, 6],
      4: [7, 8],
    };

    if (years.length === 1) {
      // All selected classes have the same year - show semesters for that year
      this.bulkAllowedSemesters = map[years[0]] || [];
    } else if (years.length > 1) {
      // Multiple years selected - show all possible semesters
      this.bulkAllowedSemesters = [1, 2, 3, 4, 5, 6, 7, 8];
    } else {
      // No valid years found
      this.bulkAllowedSemesters = [];
    }
  }


  bulkUpdateClasses(): void {
    if (this.selectedClasses.size === 0) {
      alert('Please select classes to update');
      return;
    }

    // Year–semester validation
    if (this.bulkUpdateForm.year !== null && this.bulkUpdateForm.semester !== null) {
      // Both year and semester are being updated - validate compatibility
      const map: Record<number, number[]> = {
        1: [1, 2],
        2: [3, 4],
        3: [5, 6],
        4: [7, 8],
      };
      const allowedForYear = map[this.bulkUpdateForm.year] || [];
      if (!allowedForYear.includes(this.bulkUpdateForm.semester)) {
        alert('Selected semester does not match selected year');
        return;
      }
    } else if (this.bulkUpdateForm.year === null && this.bulkUpdateForm.semester !== null) {
      // Only semester is being updated - validate against each class's current year
      const selectedClassIds = Array.from(this.selectedClasses);
      const selectedClassObjects = this.classes.filter(c => selectedClassIds.includes(c._id));

      const map: Record<number, number[]> = {
        1: [1, 2],
        2: [3, 4],
        3: [5, 6],
        4: [7, 8],
      };

      const incompatibleClasses = selectedClassObjects.filter(cls => {
        const allowedForClassYear = map[cls.year] || [];
        return !allowedForClassYear.includes(this.bulkUpdateForm.semester!);
      });

      if (incompatibleClasses.length > 0) {
        alert(`Cannot update semester to ${this.bulkUpdateForm.semester} for classes in year ${incompatibleClasses[0].year}. Please select a compatible semester or update the year as well.`);
        return;
      }
    }

    const updateData: any = {};

    if (this.bulkUpdateForm.course) {
      updateData.course = this.bulkUpdateForm.course;
      // If course is updated, department must be updated too
      if (this.bulkUpdateForm.department) {
        updateData.department = this.bulkUpdateForm.department;
      }
    }

    if (this.bulkUpdateForm.year !== null)
      updateData.year = this.bulkUpdateForm.year;

    if (this.bulkUpdateForm.semester !== null)
      updateData.semester = this.bulkUpdateForm.semester;

    if (this.bulkUpdateForm.academicYear)
      updateData.academicYear = this.bulkUpdateForm.academicYear;

    if (Object.keys(updateData).length === 0) {
      alert('Please fill at least one field to update');
      return;
    }

    if (!confirm(`Update ${this.selectedClasses.size} selected class(es)?`)) return;

    let updatedCount = 0;
    const total = this.selectedClasses.size;

    Array.from(this.selectedClasses).forEach(id => {
      this.adminService.updateClass(id, updateData).subscribe({
        next: () => {
          updatedCount++;
          if (updatedCount === total) {
            this.selectedClasses.clear();
            this.selectAll = false;
            this.showBulkUpdateModal = false;
            this.loadClasses();
          }
        },
        error: () => {
          updatedCount++;
          if (updatedCount === total) {
            alert('Some classes failed to update');
            this.showBulkUpdateModal = false;
          }
        }
      });
    });
  }


  viewClassStudents(classData: any): void {
    this.currentClass = classData;
    this.showStudentsModal = true;

    // Load students for this class
    this.adminService.getAllStudents().subscribe({
      next: (res) => {
        this.classStudents = (res.students || []).filter(
          (s: any) => s.class?._id === classData._id
        );
      },
      error: (err) => console.error(err)
    });
  }
}
