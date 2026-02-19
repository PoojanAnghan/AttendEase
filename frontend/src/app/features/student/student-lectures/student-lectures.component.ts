import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { StudentService } from '../../../core/services/student.service';

@Component({
    selector: 'app-student-lectures',
    standalone: true,
    imports: [CommonModule, FormsModule],
    templateUrl: './student-lectures.component.html',
    styleUrls: ['./student-lectures.component.css']
})
export class StudentLecturesComponent implements OnInit {
    lectures: any[] = [];
    filteredLectures: any[] = [];
    loading = true;

    filterStatus: 'all' | 'upcoming' | 'present' | 'absent' | 'not_marked' = 'all';
    selectedDate = '';

    stats = { total: 0, upcoming: 0, present: 0, absent: 0, not_marked: 0 };

    constructor(private studentService: StudentService) { }

    ngOnInit(): void {
        this.studentService.getMyLectures().subscribe({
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
        this.stats.upcoming = this.lectures.filter(l => l.status === 'upcoming').length;
        this.stats.present = this.lectures.filter(l => l.status === 'present').length;
        this.stats.absent = this.lectures.filter(l => l.status === 'absent').length;
        this.stats.not_marked = this.lectures.filter(l => l.status === 'not_marked').length;
    }

    applyFilter(): void {
        let result = this.filterStatus === 'all'
            ? [...this.lectures]
            : this.lectures.filter(l => l.status === this.filterStatus);

        if (this.selectedDate) {
            result = result.filter(l =>
                new Date(l.date).toDateString() === new Date(this.selectedDate).toDateString()
            );
        }

        this.filteredLectures = result;
    }

    clearDate(): void {
        this.selectedDate = '';
        this.applyFilter();
    }

    setFilter(f: typeof this.filterStatus): void {
        this.filterStatus = f;
        this.applyFilter();
    }

    statusLabel(status: string): string {
        const map: any = { upcoming: 'Upcoming', present: 'Present', absent: 'Absent', not_marked: 'Not Marked' };
        return map[status] || status;
    }

    statusClass(status: string): string {
        const map: any = { upcoming: 'upcoming', present: 'present', absent: 'absent', not_marked: 'not-marked' };
        return map[status] || '';
    }

    attendancePercentage(): string {
        const past = this.stats.present + this.stats.absent + this.stats.not_marked;
        if (past === 0) return '0';
        return ((this.stats.present / past) * 100).toFixed(1);
    }
}
