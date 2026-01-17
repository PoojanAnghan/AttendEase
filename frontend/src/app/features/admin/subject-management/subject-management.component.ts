import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminService } from '../../../core/services/admin.service';

@Component({
  selector: 'app-subject-management',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './subject-management.component.html',
  styleUrls: ['./subject-management.component.css']
})
export class SubjectManagementComponent implements OnInit {
  subjects: any[] = [];
  filteredSubjects: any[] = [];
  classes: any[] = [];
  loading = true;
  showModal = false;
  showBulkUpdateModal = false;
  isEdit = false;
  currentSubjectId = '';
  searchText = '';
  filterDepartment = '';
  selectedSubjects: Set<string> = new Set();
  selectAll = false;
  showClassDropdown = false;
  showBulkClassDropdown = false;

  subjectForm = {
    code: '',
    name: '',
    department: '',
    classes: [] as string[],
    credits: 3
  };

  bulkUpdateForm = {
    department: '',
    classes: [] as string[],
    credits: null as number | null
  };

  constructor(private adminService: AdminService) {}

  ngOnInit(): void {
    this.loadData();
  }

  loadData(): void {
    this.loading = true;
    let subjectsLoaded = false;
    let classesLoaded = false;

    this.adminService.getAllSubjects().subscribe({
      next: (subjects) => {
        this.subjects = subjects.subjects || [];
        this.filteredSubjects = [...this.subjects];
        subjectsLoaded = true;
        if (classesLoaded) {
          this.loading = false;
          this.applyFilters();
        }
      }
    });

    this.adminService.getAllClasses().subscribe({
      next: (classes) => {
        this.classes = classes.classes || [];
        classesLoaded = true;
        if (subjectsLoaded) {
          this.loading = false;
          this.applyFilters();
        }
      }
    });
  }

  applyFilters(): void {
    this.filteredSubjects = this.subjects.filter(subject => {
      const matchesSearch = !this.searchText || 
        subject.name?.toLowerCase().includes(this.searchText.toLowerCase()) ||
        subject.code?.toLowerCase().includes(this.searchText.toLowerCase());
      
      const matchesDepartment = !this.filterDepartment || 
        subject.department === this.filterDepartment;
      
      return matchesSearch && matchesDepartment;
    });
  }

  getDepartments(): string[] {
    const departments = this.subjects.map(s => s.department).filter(Boolean);
    return [...new Set(departments)];
  }

  toggleClassSelection(classId: string, isBulk: boolean = false): void {
    const classesArray = isBulk ? this.bulkUpdateForm.classes : this.subjectForm.classes;
    const index = classesArray.indexOf(classId);
    
    if (index > -1) {
      classesArray.splice(index, 1);
    } else {
      classesArray.push(classId);
    }
  }

  isClassSelected(classId: string, isBulk: boolean = false): boolean {
    const classesArray = isBulk ? this.bulkUpdateForm.classes : this.subjectForm.classes;
    return classesArray.includes(classId);
  }

  getSelectedClassNames(isBulk: boolean = false): string {
    const classesArray = isBulk ? this.bulkUpdateForm.classes : this.subjectForm.classes;
    if (classesArray.length === 0) return 'Select Classes';
    if (classesArray.length === 1) {
      const cls = this.classes.find(c => c._id === classesArray[0]);
      return cls ? (cls.className || cls.name) : '1 class selected';
    }
    return `${classesArray.length} classes selected`;
  }

  toggleSelectAll(): void {
    if (this.selectAll) {
      this.filteredSubjects.forEach(s => this.selectedSubjects.add(s._id));
    } else {
      this.selectedSubjects.clear();
    }
  }

  toggleSelection(subjectId: string): void {
    if (this.selectedSubjects.has(subjectId)) {
      this.selectedSubjects.delete(subjectId);
    } else {
      this.selectedSubjects.add(subjectId);
    }
    this.selectAll = this.selectedSubjects.size === this.filteredSubjects.length;
  }

  deleteSelected(): void {
    if (this.selectedSubjects.size === 0) {
      alert('Please select subjects to delete');
      return;
    }
    
    if (confirm(`Delete ${this.selectedSubjects.size} selected subject(s)?`)) {
      let deletedCount = 0;
      const totalToDelete = this.selectedSubjects.size;
      
      Array.from(this.selectedSubjects).forEach(id => {
        this.adminService.deleteSubject(id).subscribe({
          next: () => {
            deletedCount++;
            if (deletedCount === totalToDelete) {
              this.selectedSubjects.clear();
              this.selectAll = false;
              this.loadData();
            }
          },
          error: (err) => {
            console.error(err);
            deletedCount++;
            if (deletedCount === totalToDelete) {
              this.selectedSubjects.clear();
              this.selectAll = false;
              this.loadData();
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

  openEditModal(subject: any): void {
    this.isEdit = true;
    this.currentSubjectId = subject._id;
    this.subjectForm = {
      code: subject.code || '',
      name: subject.name || '',
      department: subject.department || '',
      classes: subject.classes?.map((c: any) => c._id || c) || [],
      credits: subject.credits || 3
    };
    this.showModal = true;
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

  saveSubject(): void {
    if (this.isEdit) {
      this.adminService.updateSubject(this.currentSubjectId, this.subjectForm).subscribe({
        next: () => {
          this.showModal = false;
          this.loadData();
        },
        error: (err) => console.error(err)
      });
    } else {
      this.adminService.createSubject(this.subjectForm).subscribe({
        next: () => {
          this.showModal = false;
          this.loadData();
        },
        error: (err) => console.error(err)
      });
    }
  }

  deleteSubject(id: string): void {
    if (confirm('Delete this subject?')) {
      this.adminService.deleteSubject(id).subscribe({
        next: () => this.loadData(),
        error: (err) => console.error(err)
      });
    }
  }

  openBulkUpdateModal(): void {
    this.bulkUpdateForm = {
      department: '',
      classes: [],
      credits: null
    };
    this.showBulkUpdateModal = true;
  }

  bulkUpdateSubjects(): void {
    if (this.selectedSubjects.size === 0) {
      alert('Please select subjects to update');
      return;
    }

    // Build update data only with filled fields
    const updateData: any = {};
    if (this.bulkUpdateForm.department) updateData.department = this.bulkUpdateForm.department;
    if (this.bulkUpdateForm.classes && this.bulkUpdateForm.classes.length > 0) updateData.classes = this.bulkUpdateForm.classes;
    if (this.bulkUpdateForm.credits !== null) updateData.credits = this.bulkUpdateForm.credits;

    if (Object.keys(updateData).length === 0) {
      alert('Please fill at least one field to update');
      return;
    }

    if (confirm(`Update ${this.selectedSubjects.size} selected subject(s)?`)) {
      let updatedCount = 0;
      const totalToUpdate = this.selectedSubjects.size;
      
      Array.from(this.selectedSubjects).forEach(id => {
        this.adminService.updateSubject(id, updateData).subscribe({
          next: () => {
            updatedCount++;
            if (updatedCount === totalToUpdate) {
              this.selectedSubjects.clear();
              this.selectAll = false;
              this.showBulkUpdateModal = false;
              this.loadData();
            }
          },
          error: (err) => {
            console.error(err);
            updatedCount++;
            if (updatedCount === totalToUpdate) {
              alert('Error updating some subjects');
              this.showBulkUpdateModal = false;
            }
          }
        });
      });
    }
  }
}
