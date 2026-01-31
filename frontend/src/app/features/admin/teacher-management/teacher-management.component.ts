import { Component, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminService } from '../../../core/services/admin.service';
import { TeacherFormComponent } from '../../../shared/components/teacher-form/teacher-form.component';

@Component({
  selector: 'app-teacher-management',
  standalone: true,
  imports: [CommonModule, FormsModule, TeacherFormComponent],
  templateUrl: './teacher-management.component.html',
  styleUrls: ['./teacher-management.component.css']
})
export class TeacherManagementComponent implements OnInit {
  @ViewChild('teacherFormModal') teacherFormModal!: TeacherFormComponent;

  teachers: any[] = [];
  filteredTeachers: any[] = [];
  classes: any[] = [];
  filteredClassesForSubject: any[] = [];
  subjects: any[] = [];
  filteredSubjects: any[] = [];
  assignments: any[] = [];
  loading = true;
  // showModal = false;
  showAssignmentModal = false;
  // isEdit = false;
  // currentTeacherId = '';
  currentTeacher: any = null;
  searchText = '';
  filterDepartment = '';
  selectedTeachers: Set<string> = new Set();
  selectAll = false;
  selectedClassDetails: any = null;

  // teacherForm removed

  assignmentForm = {
    teacherId: '',
    subjectId: '',
    classId: '',
    year: 1,
    semester: 1,
    academicYear: '2025-2026'
  };

  constructor(private adminService: AdminService) { }

  ngOnInit(): void {
    this.loadData();
  }

  loadData(): void {
    this.loading = true;
    let completed = 0;
    const checkComplete = () => {
      completed++;
      if (completed === 4) {
        this.filteredTeachers = [...this.teachers];
        this.loading = false;
        this.applyFilters();
      }
    };

    this.adminService.getAllTeachers().subscribe({
      next: (teachers) => { this.teachers = teachers.teachers || []; checkComplete(); },
      error: () => checkComplete()
    });
    this.adminService.getAllClasses().subscribe({
      next: (classes) => { this.classes = classes.classes || []; checkComplete(); },
      error: () => checkComplete()
    });
    this.adminService.getAllSubjects().subscribe({
      next: (subjects) => { this.subjects = subjects.subjects || []; checkComplete(); },
      error: () => checkComplete()
    });
    this.adminService.getAllTeacherAssignments().subscribe({
      next: (assignments) => { this.assignments = assignments.assignments || []; checkComplete(); },
      error: () => checkComplete()
    });
  }

  loadTeachers(): void {
    this.loadData();
  }

  getTeacherAssignments(teacherId: string): any[] {
    return this.assignments.filter(a => a.teacherId?._id === teacherId);
  }

  openAssignmentModal(teacher: any): void {
    this.currentTeacher = teacher;
    this.assignmentForm.teacherId = teacher._id;
    this.filteredClassesForSubject = [...this.classes]; // Show all classes initially

    // Filter subjects based on teacher's department
    // The department might be an object (populated) or string ID
    const teacherDeptName = typeof teacher.department === 'object' ? teacher.department.name : teacher.department;

    // Check if we need to match by ID or Name. 
    // Looking at the data loading, subjects populate department with "name".
    // Teacher's department usually comes as string name in the table view (based on getDepartments unique string logic).
    // Let's verify how teacher data is structured. 
    // In getAllTeachers, it populates userId and subjects. Department seems to be a string in the table.

    // Wait, let's look at the Teacher Model. department is an ObjectId ref to Department.
    // In 'filteredTeachers' loop in HTML: {{ teacher.department }}
    // The getDepartments() method does: this.teachers.map(t => t.department)
    // If 'department' is an ObjectId, it would display [object Object] if not handled.
    // The 'getAllTeachers' controller does NOT populate department. So it is likely just the ID string.
    // Wait, if it is just ID, then {{ teacher.department }} in HTML would show ID. 
    // BUT the prompt says "department matches the selected teacher’s department".

    // Let's check getAllTeachers response in admin.controller.js.
    // exports.getAllTeachers = async (req, res) => { ... .populate("userId", ...).populate("subjects"); } 
    // It does NOT populate department.

    // However, in getAllSubjects:
    // .populate("department", "name")

    // So subject.department is an object { _id, name }.
    // teacher.department is an ID string.

    if (teacher.department) {
      const teacherDeptId = typeof teacher.department === 'object' ? teacher.department._id : teacher.department;

      this.filteredSubjects = this.subjects.filter(s => {
        const subjectDeptId = typeof s.department === 'object' ? s.department._id : s.department;
        return subjectDeptId === teacherDeptId;
      });
    } else {
      this.filteredSubjects = [];
    }

    this.showAssignmentModal = true;
  }

  saveAssignment(): void {
    this.adminService.createTeacherAssignment(this.assignmentForm).subscribe({
      next: () => {
        this.showAssignmentModal = false;
        this.resetAssignmentForm();
        this.loadData();
      },
      error: (err) => {
        alert(err.error?.message || 'Error creating assignment');
      }
    });
  }

  deleteAssignment(assignmentId: string): void {
    if (confirm('Delete this assignment?')) {
      this.adminService.deleteTeacherAssignment(assignmentId).subscribe({
        next: () => this.loadData(),
        error: (err) => console.error(err)
      });
    }
  }

  resetAssignmentForm(): void {
    this.assignmentForm = {
      teacherId: '',
      subjectId: '',
      classId: '',
      year: 1,
      semester: 1,
      academicYear: '2025-2026'
    };
    this.filteredClassesForSubject = [...this.classes];
    this.filteredSubjects = [];
    this.selectedClassDetails = null;
  }

  onSubjectChange(): void {
    // When subject is selected, filter classes to show only the classes that subject belongs to
    if (this.assignmentForm.subjectId) {
      const selectedSubject = this.subjects.find(s => s._id === this.assignmentForm.subjectId);
      if (selectedSubject && selectedSubject.classes && selectedSubject.classes.length > 0) {
        // Filter classes to show only the ones this subject belongs to
        const subjectClassIds = selectedSubject.classes.map((c: any) => c._id || c);
        this.filteredClassesForSubject = this.classes.filter(
          c => subjectClassIds.includes(c._id)
        );

        // Auto-select the class if only one is available
        if (this.filteredClassesForSubject.length === 1) {
          this.assignmentForm.classId = this.filteredClassesForSubject[0]._id;
          this.onClassChange();
        } else {
          this.assignmentForm.classId = ''; // Reset if multiple or none
          this.selectedClassDetails = null;
        }
      } else {
        // If subject has no class, show all classes
        this.filteredClassesForSubject = [...this.classes];
        this.assignmentForm.classId = '';
        this.selectedClassDetails = null;
      }
    } else {
      // No subject selected, show all classes
      this.filteredClassesForSubject = [...this.classes];
      this.assignmentForm.classId = '';
      this.selectedClassDetails = null;
    }
  }

  onClassChange(): void {
    // When class is selected, auto-fill year, semester, and academic year
    if (this.assignmentForm.classId) {
      const selectedClass = this.classes.find(c => c._id === this.assignmentForm.classId);
      if (selectedClass) {
        this.assignmentForm.year = selectedClass.year;
        this.assignmentForm.semester = selectedClass.semester;
        this.assignmentForm.academicYear = selectedClass.academicYear;
        this.selectedClassDetails = selectedClass;
      }
    } else {
      this.selectedClassDetails = null;
    }
  }

  applyFilters(): void {
    this.filteredTeachers = this.teachers.filter(teacher => {
      const matchesSearch = !this.searchText ||
        teacher.userId?.name?.toLowerCase().includes(this.searchText.toLowerCase()) ||
        teacher.userId?.email?.toLowerCase().includes(this.searchText.toLowerCase()) ||
        teacher.employeeId?.toLowerCase().includes(this.searchText.toLowerCase());

      const matchesDepartment = !this.filterDepartment ||
        teacher.department?.name === this.filterDepartment;

      return matchesSearch && matchesDepartment;
    });
  }

  getDepartments(): string[] {
    const departments = this.teachers.map(t => t.department?.name).filter(Boolean);
    return [...new Set(departments)];
  }

  toggleSelectAll(): void {
    this.selectAll = !this.selectAll;
    if (this.selectAll) {
      this.filteredTeachers.forEach(t => this.selectedTeachers.add(t._id));
    } else {
      this.selectedTeachers.clear();
    }
  }

  toggleSelection(teacherId: string): void {
    if (this.selectedTeachers.has(teacherId)) {
      this.selectedTeachers.delete(teacherId);
    } else {
      this.selectedTeachers.add(teacherId);
    }
    this.selectAll = this.selectedTeachers.size === this.filteredTeachers.length;
  }

  isSelected(teacherId: string): boolean {
    return this.selectedTeachers.has(teacherId);
  }

  deleteSelected(): void {
    if (this.selectedTeachers.size === 0) {
      alert('Please select teachers to delete');
      return;
    }

    if (confirm(`Delete ${this.selectedTeachers.size} selected teacher(s)?`)) {
      let deletedCount = 0;
      const totalToDelete = this.selectedTeachers.size;

      Array.from(this.selectedTeachers).forEach(id => {
        this.adminService.deleteTeacher(id).subscribe({
          next: () => {
            deletedCount++;
            if (deletedCount === totalToDelete) {
              this.selectedTeachers.clear();
              this.selectAll = false;
              this.loadTeachers();
            }
          },
          error: (err) => {
            console.error(err);
            deletedCount++;
            if (deletedCount === totalToDelete) {
              this.selectedTeachers.clear();
              this.selectAll = false;
              this.loadTeachers();
            }
          }
        });
      });
    }
  }

  openAddModal(): void {
    this.teacherFormModal.open();
  }

  openEditModal(teacher: any): void {
    this.teacherFormModal.open(teacher);
  }

  // resetForm removed

  // saveTeacher removed

  deleteTeacher(id: string): void {
    if (confirm('Delete this teacher?')) {
      this.adminService.deleteTeacher(id).subscribe({
        next: () => this.loadTeachers(),
        error: (err) => console.error(err)
      });
    }
  }
}
