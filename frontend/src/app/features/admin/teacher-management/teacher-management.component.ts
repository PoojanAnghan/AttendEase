import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminService } from '../../../core/services/admin.service';

@Component({
  selector: 'app-teacher-management',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './teacher-management.component.html',
  styleUrls: ['./teacher-management.component.css']
})
export class TeacherManagementComponent implements OnInit {
  teachers: any[] = [];
  filteredTeachers: any[] = [];
  classes: any[] = [];
  filteredClassesForSubject: any[] = [];
  subjects: any[] = [];
  assignments: any[] = [];
  loading = true;
  showModal = false;
  showAssignmentModal = false;
  isEdit = false;
  currentTeacherId = '';
  currentTeacher: any = null;
  searchText = '';
  filterDepartment = '';
  selectedTeachers: Set<string> = new Set();
  selectAll = false;
  
  teacherForm = {
    name: '',
    email: '',
    password: '',
    phone: '',
    employeeId: '',
    department: '',
    qualification: '',
    specialization: ''
  };

  assignmentForm = {
    teacherId: '',
    subjectId: '',
    classId: '',
    year: 1,
    semester: 1,
    academicYear: '2025-2026'
  };

  constructor(private adminService: AdminService) {}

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
        } else {
          this.assignmentForm.classId = ''; // Reset if multiple or none
        }
      } else {
        // If subject has no class, show all classes
        this.filteredClassesForSubject = [...this.classes];
        this.assignmentForm.classId = '';
      }
    } else {
      // No subject selected, show all classes
      this.filteredClassesForSubject = [...this.classes];
      this.assignmentForm.classId = '';
    }
  }

  applyFilters(): void {
    this.filteredTeachers = this.teachers.filter(teacher => {
      const matchesSearch = !this.searchText || 
        teacher.userId?.name?.toLowerCase().includes(this.searchText.toLowerCase()) ||
        teacher.userId?.email?.toLowerCase().includes(this.searchText.toLowerCase()) ||
        teacher.employeeId?.toLowerCase().includes(this.searchText.toLowerCase());
      
      const matchesDepartment = !this.filterDepartment || 
        teacher.department === this.filterDepartment;
      
      return matchesSearch && matchesDepartment;
    });
  }

  getDepartments(): string[] {
    const departments = this.teachers.map(t => t.department).filter(Boolean);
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
    this.isEdit = false;
    this.resetForm();
    this.showModal = true;
  }

  openEditModal(teacher: any): void {
    this.isEdit = true;
    this.currentTeacherId = teacher._id;
    this.teacherForm = {
      name: teacher.userId?.name || '',
      email: teacher.userId?.email || '',
      password: teacher.plainPassword || '',
      phone: teacher.userId?.phone || '',
      employeeId: teacher.employeeId || '',
      department: teacher.department || '',
      qualification: teacher.qualification || '',
      specialization: teacher.specialization || ''
    };
    this.showModal = true;
  }

  resetForm(): void {
    this.teacherForm = {
      name: '',
      email: '',
      password: '',
      phone: '',
      employeeId: '',
      department: '',
      qualification: '',
      specialization: ''
    };
  }

  saveTeacher(): void {
    if (!this.teacherForm.name || !this.teacherForm.email) {
      alert('Please fill in Name and Email fields');
      return;
    }

    if (!this.isEdit && !this.teacherForm.department) {
      alert('Please select a department');
      return;
    }

    if (this.isEdit) {
      this.adminService.updateTeacher(this.currentTeacherId, this.teacherForm).subscribe({
        next: () => {
          this.showModal = false;
          this.loadTeachers();
          alert('Teacher updated successfully!');
        },
        error: (err) => {
          console.error('Error updating teacher:', err);
          alert(err.error?.message || 'Error updating teacher');
        }
      });
    } else {
      this.adminService.createTeacher(this.teacherForm).subscribe({
        next: () => {
          this.showModal = false;
          this.loadTeachers();
          alert('Teacher created successfully!');
        },
        error: (err) => {
          console.error('Error creating teacher:', err);
          alert(err.error?.message || 'Error creating teacher');
        }
      });
    }
  }

  deleteTeacher(id: string): void {
    if (confirm('Delete this teacher?')) {
      this.adminService.deleteTeacher(id).subscribe({
        next: () => this.loadTeachers(),
        error: (err) => console.error(err)
      });
    }
  }
}
