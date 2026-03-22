import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-course-overview-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './course-overview-modal.component.html',
  styleUrls: ['./course-overview-modal.component.css']
})
export class CourseOverviewModalComponent {
  @Input() show: boolean = false;
  @Input() loading: boolean = false;
  @Input() course: any = null;
  @Input() summary: any = null;

  @Output() close = new EventEmitter<void>();
  @Output() addSubject = new EventEmitter<void>();
  @Output() deleteSubject = new EventEmitter<{id: string, name: string}>();

  selectedSemester: string = '';

  get availableSemesters(): number[] {
    if (!this.summary?.subjects) return [];
    const sems = this.summary.subjects.map((s: any) => s.semester);
    return Array.from(new Set(sems)).sort((a: any, b: any) => a - b) as number[];
  }

  get filteredSubjects(): any[] {
    if (!this.summary?.subjects) return [];
    if (!this.selectedSemester) return this.summary.subjects;
    return this.summary.subjects.filter((s: any) => s.semester.toString() === this.selectedSemester.toString());
  }
}
