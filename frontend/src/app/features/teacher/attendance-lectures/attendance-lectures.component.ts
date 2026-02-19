import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { TeacherService } from '../../../core/services/teacher.service';

@Component({
    selector: 'app-attendance-lectures',
    standalone: true,
    imports: [CommonModule, FormsModule, RouterModule],
    templateUrl: './attendance-lectures.component.html',
    styleUrls: ['./attendance-lectures.component.css']
})
export class AttendanceLecturesComponent implements OnInit {
    lectures: any[] = [];
    filteredLectures: any[] = [];
    loading = true;

    filterStatus: 'all' | 'pending' | 'partial' | 'completed' | 'upcoming' = 'all';
    filterDate = '';

    stats = { total: 0, pending: 0, partial: 0, completed: 0, upcoming: 0 };

    constructor(private teacherService: TeacherService) { }

    ngOnInit(): void {
        this.teacherService.getAttendanceLectures().subscribe({
            next: (res) => {
                this.lectures = res.lectures || [];
                this.computeStats();
                this.applyFilter();
                this.loading = false;
            },
            error: () => { this.loading = false; }
        });
    }

    computeStats(): void {
        this.stats.total = this.lectures.length;
        this.stats.pending = this.lectures.filter(l => l.attendanceStatus === 'pending').length;
        this.stats.partial = this.lectures.filter(l => l.attendanceStatus === 'partial').length;
        this.stats.completed = this.lectures.filter(l => l.attendanceStatus === 'completed').length;
        this.stats.upcoming = this.lectures.filter(l => l.attendanceStatus === 'upcoming').length;
    }

    applyFilter(): void {
        let result = this.filterStatus === 'all'
            ? [...this.lectures]
            : this.lectures.filter(l => l.attendanceStatus === this.filterStatus);

        if (this.filterDate) {
            result = result.filter(l =>
                new Date(l.date).toDateString() === new Date(this.filterDate).toDateString()
            );
        }
        this.filteredLectures = result;
    }

    setFilter(f: typeof this.filterStatus): void {
        this.filterStatus = f;
        this.applyFilter();
    }

    clearDate(): void {
        this.filterDate = '';
        this.applyFilter();
    }

    statusLabel(s: string): string {
        return s === 'pending' ? 'Pending' : s === 'partial' ? 'Partial' : s === 'completed' ? 'Completed' : 'Upcoming';
    }

    statusClass(s: string): string {
        return s === 'pending' ? 'pending' : s === 'partial' ? 'partial' : s === 'completed' ? 'completed' : 'upcoming';
    }
}
