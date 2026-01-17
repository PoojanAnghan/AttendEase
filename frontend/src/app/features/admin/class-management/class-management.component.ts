import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminService } from '../../../core/services/admin.service';

@Component({
  selector: 'app-class-management',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './class-management.component.html',
  styleUrls: ['./class-management.component.css']
})
export class ClassManagementComponent implements OnInit {
  classes: any[] = [];
  filteredClasses: any[] = [];
  loading = true;
  showModal = false;
  showBulkUpdateModal = false;
  showStudentsModal = false;
  isEdit = false;
  currentClassId = '';
  currentClass: any = null;
  classStudents: any[] = [];
  searchText = '';
  filterYear = '';
  selectedClasses: Set<string> = new Set();
  selectAll = false;

  classForm = {
    className: '',
    department: '',
    year: 1,
    semester: 1,
    division: '',
    academicYear: '2025-2026'
  };

  bulkUpdateForm = {
    department: '',
    year: null as number | null,
    semester: null as number | null,
    academicYear: ''
  };

  constructor(private adminService: AdminService) {}

  ngOnInit(): void {
    this.loadClasses();
  }

  loadClasses(): void {
    this.loading = true;
    this.adminService.getAllClasses().subscribe({
      next: (res) => {
        this.classes = res.classes || [];
        this.filteredClasses = [...this.classes];
        this.loading = false;
        this.applyFilters();
      }
    });
  }

  applyFilters(): void {
    this.filteredClasses = this.classes.filter(cls => {
      const matchesSearch = !this.searchText || 
        (cls.className && cls.className.toLowerCase().includes(this.searchText.toLowerCase())) ||
        (cls.name && cls.name.toLowerCase().includes(this.searchText.toLowerCase())) ||
        (cls.department && cls.department.toLowerCase().includes(this.searchText.toLowerCase()));
      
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
    this.isEdit = false;
    this.resetForm();
    this.showModal = true;
  }

  openEditModal(cls: any): void {
    this.isEdit = true;
    this.currentClassId = cls._id;
    this.classForm = {
      className: cls.className || cls.name || '',
      department: cls.department || '',
      year: cls.year || 1,
      semester: cls.semester || 1,
      division: cls.division || '',
      academicYear: cls.academicYear || '2025-2026'
    };
    this.showModal = true;
  }

  resetForm(): void {
    this.classForm = {
      className: '',
      department: '',
      year: 1,
      semester: 1,
      division: '',
      academicYear: '2025-2026'
    };
  }

  saveClass(): void {
    if (this.isEdit) {
      // When editing, check if there are students and warn about auto-update
      this.adminService.updateClass(this.currentClassId, this.classForm).subscribe({
        next: () => {
          // Auto-update all students in this class
          this.adminService.getAllStudents().subscribe({
            next: (res) => {
              const studentsInClass = (res.students || []).filter(
                (s: any) => s.class?._id === this.currentClassId
              );
              
              if (studentsInClass.length > 0) {
                // Update class reference for all students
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
                        this.loadClasses();
                      }
                    },
                    error: (err) => {
                      console.error('Error updating students:', err);
                      updatedCount++;
                      if (updatedCount === studentsInClass.length) {
                        alert('Class updated but some students may not have been updated.');
                        this.showModal = false;
                        this.loadClasses();
                      }
                    }
                  });
                });
              } else {
                this.showModal = false;
                this.loadClasses();
              }
            },
            error: (err) => {
              console.error(err);
              this.showModal = false;
              this.loadClasses();
            }
          });
        },
        error: (err) => console.error(err)
      });
    } else {
      this.adminService.createClass(this.classForm).subscribe({
        next: () => {
          this.showModal = false;
          this.loadClasses();
        },
        error: (err) => console.error(err)
      });
    }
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
      department: '',
      year: null,
      semester: null,
      academicYear: ''
    };
    this.showBulkUpdateModal = true;
  }

  bulkUpdateClasses(): void {
    if (this.selectedClasses.size === 0) {
      alert('Please select classes to update');
      return;
    }

    // Build update data only with filled fields
    const updateData: any = {};
    if (this.bulkUpdateForm.department) updateData.department = this.bulkUpdateForm.department;
    if (this.bulkUpdateForm.year !== null) updateData.year = this.bulkUpdateForm.year;
    if (this.bulkUpdateForm.semester !== null) updateData.semester = this.bulkUpdateForm.semester;
    if (this.bulkUpdateForm.academicYear) updateData.academicYear = this.bulkUpdateForm.academicYear;

    if (Object.keys(updateData).length === 0) {
      alert('Please fill at least one field to update');
      return;
    }

    if (confirm(`Update ${this.selectedClasses.size} selected class(es)?`)) {
      let updatedCount = 0;
      const totalToUpdate = this.selectedClasses.size;
      
      Array.from(this.selectedClasses).forEach(id => {
        this.adminService.updateClass(id, updateData).subscribe({
          next: () => {
            updatedCount++;
            if (updatedCount === totalToUpdate) {
              this.selectedClasses.clear();
              this.selectAll = false;
              this.showBulkUpdateModal = false;
              this.loadClasses();
            }
          },
          error: (err) => {
            console.error(err);
            updatedCount++;
            if (updatedCount === totalToUpdate) {
              alert('Error updating some classes');
              this.showBulkUpdateModal = false;
            }
          }
        });
      });
    }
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
