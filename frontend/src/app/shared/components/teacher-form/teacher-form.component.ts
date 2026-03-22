import { Component, EventEmitter, Input, OnInit, Output, ViewChild, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, NgForm } from '@angular/forms';
import { AdminService } from '../../../core/services/admin.service';

@Component({
  selector: 'app-teacher-form',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './teacher-form.component.html',
  styleUrls: ['./teacher-form.component.css']
})
export class TeacherFormComponent implements OnInit {
  @ViewChild('teacherNgForm') teacherNgForm!: NgForm;
  @Output() save = new EventEmitter<void>();
  @Output() cancel = new EventEmitter<void>();

  showModal = false;
  isEdit = false;
  currentTeacherId = '';
  departments: any[] = [];
  availableCourses: any[] = [];

  // Toast notification state
  toastVisible = false;
  toastMessage = '';
  toastType: 'success' | 'error' = 'success';
  private toastTimer: any;

  teacherForm: any = {
    name: '',
    email: '',
    password: '',
    phone: '',
    employeeId: '',
    department: [],
    course: [],
    qualification: '',
    specialization: ''
  };

  constructor(private adminService: AdminService) { }

  ngOnInit(): void {
    this.loadDepartments();
    // Don't load courses immediately; wait for department selection
  }

  loadDepartments(): void {
    this.adminService.getAllDepartments({ activeOnly: true }).subscribe({
      next: (res) => {
        this.departments = res.departments || [];
      },
      error: (err) => console.error('Error loading departments:', err)
    });
  }

  loadCourses(deptIds?: string[]): void {
    const params: any = { activeOnly: true };
    if (deptIds && deptIds.length > 0) {
      params.department = deptIds.join(',');
    }

    this.adminService.getAllCourses(params).subscribe({
      next: (res) => {
        // Since we are now filtering on the backend, 'availableCourses' is just the result
        // But we must handle the case where we ADD to the existing availableCourses if this is a cumulative load
        // Actually, the simplest approach for dependent dropdowns is to just REPLACE the list 
        // with the courses for ALL currently selected departments.
        this.availableCourses = res.courses || [];

        // Cleanup selected courses that are no longer in the fetched list
        // (This handles the case where a department was deselected)
        const availableIds = this.availableCourses.map(c => c._id);
        this.teacherForm.course = this.teacherForm.course.filter(
          (c: any) => availableIds.includes(typeof c === 'object' ? c._id : c)
        );
      },
      error: (err) => console.error('Error loading courses:', err)
    });
  }

  // Remove updateAvailableCourses method as it is no longer needed (replaced by backend logic in loadCourses)

  open(teacher?: any): void {
    this.showModal = true;
    this.loadDepartments(); // Reload to ensure up-to-date

    if (teacher) {
      this.isEdit = true;
      this.currentTeacherId = teacher._id;
      this.populateForm(teacher);
    } else {
      this.isEdit = false;
      this.resetForm();
      this.availableCourses = []; // Reset available courses
    }
  }

  close(): void {
    this.showModal = false;
    this.cancel.emit();
  }

  populateForm(teacher: any): void {
    // Handle array or single value for department
    let deptIds: any[] = [];
    if (Array.isArray(teacher.department)) {
      deptIds = teacher.department.map((d: any) => typeof d === 'object' ? d._id : d);
    } else if (teacher.department) {
      deptIds = [typeof teacher.department === 'object' ? teacher.department._id : teacher.department];
    }

    // Handle array or single value for course
    let courseIds: any[] = [];
    if (Array.isArray(teacher.course)) {
      courseIds = teacher.course.map((c: any) => typeof c === 'object' ? c._id : c);
    } else if (teacher.course) {
      courseIds = [typeof teacher.course === 'object' ? teacher.course._id : teacher.course];
    }

    this.teacherForm = {
      name: teacher.userId?.name || '',
      email: teacher.userId?.email || '',
      password: teacher.plainPassword || '',
      phone: teacher.userId?.phone || '',
      employeeId: teacher.employeeId || '',
      department: deptIds,
      course: courseIds,
      qualification: teacher.qualification || '',
      specialization: teacher.specialization || ''
    };

    // Load courses for the already selected departments
    this.loadCourses(deptIds);
  }

  resetForm(): void {
    this.teacherForm = {
      name: '',
      email: '',
      password: '',
      phone: '',
      employeeId: '',
      department: [],
      course: [],
      qualification: '',
      specialization: ''
    };
  }

  showDepartmentDropdown = false;
  showCourseDropdown = false;

  isDepartmentSelected(deptId: string): boolean {
    return this.teacherForm.department.some((d: any) => (typeof d === 'object' ? d._id : d) === deptId);
  }

  toggleDepartment(deptId: string): void {
    if (this.isDepartmentSelected(deptId)) {
      this.removeDepartment(deptId);
    } else {
      this.teacherForm.department.push(deptId);
      this.triggerCourseLoad();
    }
  }

  removeDepartment(deptId: string): void {
    this.teacherForm.department = this.teacherForm.department.filter(
      (d: any) => (typeof d === 'object' ? d._id : d) !== deptId
    );
    this.triggerCourseLoad();
  }

  selectAllDepartments(): void {
    if (this.teacherForm.department.length === this.departments.length) {
      this.teacherForm.department = [];
    } else {
      this.teacherForm.department = this.departments.map(d => d._id);
    }
    this.triggerCourseLoad();
  }

  // Helper to get current selected department IDs and trigger load
  triggerCourseLoad(): void {
    const selectedDeptIds = this.teacherForm.department.map(
      (d: any) => (typeof d === 'object' ? d._id : d)
    );
    this.loadCourses(selectedDeptIds);
  }

  getSelectedDepartments(): any[] {
    return this.departments.filter(d => this.isDepartmentSelected(d._id));
  }

  isCourseSelected(courseId: string): boolean {
    return this.teacherForm.course.some((c: any) => (typeof c === 'object' ? c._id : c) === courseId);
  }

  toggleCourse(courseId: string): void {
    if (this.isCourseSelected(courseId)) {
      this.removeCourse(courseId);
    } else {
      this.teacherForm.course.push(courseId);
    }
  }

  removeCourse(courseId: string): void {
    this.teacherForm.course = this.teacherForm.course.filter(
      (c: any) => (typeof c === 'object' ? c._id : c) !== courseId
    );
  }

  selectAllCourses(): void {
    if (this.teacherForm.course.length === this.availableCourses.length) {
      this.teacherForm.course = [];
    } else {
      this.teacherForm.course = this.availableCourses.map(c => c._id);
    }
  }

  getSelectedCourses(): any[] {
    // Only return courses that are currently available to be shown as selected chips
    return this.availableCourses.filter(c => this.isCourseSelected(c._id));
  }

  toggleDepartmentDropdown(event: Event): void {
    event.stopPropagation();
    this.showDepartmentDropdown = !this.showDepartmentDropdown;
    this.showCourseDropdown = false;
  }

  toggleCourseDropdown(event: Event): void {
    if (!this.teacherForm.department || this.teacherForm.department.length === 0) {
      return;
    }
    event.stopPropagation();
    this.showCourseDropdown = !this.showCourseDropdown;
    this.showDepartmentDropdown = false;
  }

  // Close dropdowns when clicking outside (handled via global click listener or backdrop)
  // For simplicity, we can use a backdrop in HTML or a window click listener.
  // Since we are adding this to the component, let's add a host listener or just rely on the modal structure?
  // Let's add a simple approach: if user interaction happens elsewhere, we might close it.
  // But for now, simple toggle is enough. We can add a document click listener to close.

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    this.showDepartmentDropdown = false;
    this.showCourseDropdown = false;
  }

  saveTeacher(): void {
    if (this.teacherNgForm.invalid) {
      this.teacherNgForm.form.markAllAsTouched();
      return;
    }

    if (this.isEdit) {
      this.adminService.updateTeacher(this.currentTeacherId, this.teacherForm).subscribe({
        next: () => {
          this.showModal = false;
          this.save.emit();
          this.showToast('Teacher updated successfully!', 'success');
        },
        error: (err) => {
          console.error('Error updating teacher:', err);
          this.showToast(err.error?.message || 'Error updating teacher', 'error');
        }
      });
    } else {
      this.adminService.createTeacher(this.teacherForm).subscribe({
        next: () => {
          this.showModal = false;
          this.save.emit();
          this.showToast('Teacher created successfully!', 'success');
        },
        error: (err) => {
          console.error('Error creating teacher:', err);
          this.showToast(err.error?.message || 'Error creating teacher', 'error');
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
