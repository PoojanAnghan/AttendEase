import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { TeacherService } from '../../../core/services/teacher.service';

@Component({
  selector: 'app-filled-attendance',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './filled-attendance.component.html',
  styleUrls: ['./filled-attendance.component.css']
})
export class FilledAttendanceComponent implements OnInit {
  allGroups: any[] = [];
  filteredGroups: any[] = [];
  loading = true;

  // Filter state
  filterSubject = '';
  filterClass = '';
  filterDate = '';
  filterStatus: 'all' | 'present' | 'absent' = 'all';

  // Unique values for dropdowns (populated from data)
  subjects: any[] = [];
  classes: any[] = [];

  // Stats
  stats = { total: 0, present: 0, absent: 0 };

  // Collapsed state per group key
  collapsed: Record<string, boolean> = {};

  // delete confirmation
  deletingKey = '';
  successMessage = '';
  errorMessage = '';

  // Confirm modal state
  showConfirmModal = false;
  confirmTitle = '';
  confirmMessage = '';
  confirmDetails: string[] = [];
  confirmCallback: (() => void) | null = null;

  constructor(private teacherService: TeacherService) { }

  ngOnInit(): void {
    this.loading = true;
    // content loading...
    const p1 = this.teacherService.getMyFilledAttendance({});
    const p2 = this.teacherService.getAttendanceLectures();

    import('rxjs').then(({ forkJoin }) => {
      forkJoin([p1, p2]).subscribe({
        next: ([attendanceRes, lecturesRes]) => {
          const records: any[] = attendanceRes.attendance || [];
          const lectures: any[] = lecturesRes.lectures || [];
          this.buildGroups(records, lectures);
          this.buildFilterOptions();
          this.computeStats();
          this.filteredGroups = [...this.allGroups];
          this.loading = false;
        },
        error: () => { this.loading = false; }
      });
    });
  }

  buildGroups(records: any[], lectures: any[]): void {
    // Create a logical map of lectures: Subject_Class_Date -> LectureID
    const lectureMap = new Map<string, string>();
    lectures.forEach(l => {
      const key = `${l.subject?._id}_${l.class?._id}_${new Date(l.date).toDateString()}`;
      lectureMap.set(key, l._id);
    });

    const groups = new Map<string, any>();
    records.forEach(r => {
      // Prefer exact lecture mapping, fallback to legacy grouping
      const fallbackKey = `${r.subject?._id}_${r.class?._id}_${new Date(r.date).toDateString()}`;
      const lectureId = r.lecture || lectureMap.get(fallbackKey);
      const key = lectureId || fallbackKey;

      if (!groups.has(key)) {
        groups.set(key, {
          key,
          subjectId: r.subject?._id,
          subjectName: r.subject?.name || '—',
          classId: r.class?._id,
          className: r.class?.className || r.class?.name || '—',
          date: r.date,
          lectureId: lectureId,
          records: []
        });
      }
      groups.get(key).records.push(r);
    });

    this.allGroups = Array.from(groups.values()).sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
    );
    // Initialize collapsed state to true
    this.allGroups.forEach(g => this.collapsed[g.key] = true);
  }

  buildFilterOptions(): void {
    const subMap = new Map<string, any>();
    const clsMap = new Map<string, any>();
    this.allGroups.forEach(g => {
      if (!subMap.has(g.subjectId)) subMap.set(g.subjectId, { _id: g.subjectId, name: g.subjectName });
      if (!clsMap.has(g.classId)) clsMap.set(g.classId, { _id: g.classId, name: g.className });
    });
    this.subjects = Array.from(subMap.values());
    this.classes = Array.from(clsMap.values());
  }

  computeStats(): void {
    let present = 0, absent = 0;
    this.allGroups.forEach(g => {
      g.records.forEach((r: any) => {
        if (r.status === 'present') present++;
        if (r.status === 'absent') absent++;
      });
    });
    this.stats = { total: present + absent, present, absent };
  }

  applyFilter(): void {
    this.filteredGroups = this.allGroups.filter(g => {
      const matchSub = !this.filterSubject || g.subjectId === this.filterSubject;
      const matchCls = !this.filterClass || g.classId === this.filterClass;
      const matchDate = !this.filterDate ||
        new Date(g.date).toDateString() === new Date(this.filterDate).toDateString();
      return matchSub && matchCls && matchDate;
    });
  }

  clearFilters(): void {
    this.filterSubject = '';
    this.filterClass = '';
    this.filterDate = '';
    this.filteredGroups = [...this.allGroups];
  }

  isCollapsed(key: string): boolean {
    return !!this.collapsed[key];
  }
  toggleCollapse(key: string): void {
    this.collapsed[key] = !this.collapsed[key];
  }

  presentCount(group: any): number {
    return group.records.filter((r: any) => r.status === 'present').length;
  }
  absentCount(group: any): number {
    return group.records.filter((r: any) => r.status === 'absent').length;
  }

  deleteGroup(group: any): void {
    const detail = `${group.subjectName} – ${group.className} on ${new Date(group.date).toLocaleDateString()}`;

    this.openConfirmModal(
      'Delete Attendance',
      'Are you sure you want to delete all attendance for this lecture?',
      [detail],
      () => {
        this.deletingKey = group.key;

        this.teacherService.deleteAttendance(
          group.subjectId, group.classId, group.date, group.records[0]?.lectureNumber || 1, group.lectureId
        ).subscribe({
          next: () => {
            this.deletingKey = '';
            this.allGroups = this.allGroups.filter(g => g.key !== group.key);
            this.filteredGroups = this.filteredGroups.filter(g => g.key !== group.key);
            this.computeStats();
            this.successMessage = 'Attendance deleted successfully.';
            setTimeout(() => this.successMessage = '', 3000);
          },
          error: (err) => {
            this.deletingKey = '';
            this.errorMessage = err.error?.message || 'Failed to delete attendance.';
            setTimeout(() => this.errorMessage = '', 3000);
          }
        });
      }
    );
  }

  // --- Confirm Modal ---
  openConfirmModal(title: string, message: string, details: string[], callback: () => void): void {
    this.confirmTitle = title;
    this.confirmMessage = message;
    this.confirmDetails = details;
    this.confirmCallback = callback;
    this.showConfirmModal = true;
  }

  onConfirm(): void {
    this.showConfirmModal = false;
    if (this.confirmCallback) this.confirmCallback();
  }

  onCancelConfirm(): void {
    this.showConfirmModal = false;
    this.confirmCallback = null;
  }
}
