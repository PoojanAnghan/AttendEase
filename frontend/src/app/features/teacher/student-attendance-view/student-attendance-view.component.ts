import { Component, OnInit } from '@angular/core';
import { CommonModule, Location } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { TeacherService } from '../../../core/services/teacher.service';

@Component({
  selector: 'app-teacher-student-attendance-view',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './student-attendance-view.component.html',
  styleUrls: ['./student-attendance-view.component.css']
})
export class TeacherStudentAttendanceViewComponent implements OnInit {
  studentId: string = '';
  loading: boolean = true;
  error: string = '';
  stats: any = null;
  subjectStats: any[] = [];
  studentName: string = 'Student';

  // Filters
  selectedSubject: string = '';
  selectedMonth: string = '';
  availableSubjects: any[] = [];
  availableMonths: any[] = [];

  constructor(
    private route: ActivatedRoute,
    private teacherService: TeacherService,
    private location: Location
  ) {}

  ngOnInit(): void {
    this.route.params.subscribe(params => {
      this.studentId = params['id'];
      if (this.studentId) {
        this.loadAttendanceData();
      }
    });

    this.route.queryParams.subscribe(params => {
      if (params['name']) {
        this.studentName = params['name'];
      }
    });
  }

  loadAttendanceData(): void {
    this.loading = true;
    
    // Construct query params
    const params: any = {};
    if (this.selectedSubject) {
      params.subjectId = this.selectedSubject;
    }
    if (this.selectedMonth) {
      const [year, month] = this.selectedMonth.split('-');
      params.month = month;
      params.year = year;
    }

    this.teacherService.getStudentAttendanceStats(this.studentId, params).subscribe({
      next: (res) => {
        this.stats = res.overall;
        
        // Populate available filters only once to avoid resetting the dropdowns on change
        if (this.availableSubjects.length === 0 && res.availableSubjects) {
          this.availableSubjects = res.availableSubjects;
        }
        if (this.availableMonths.length === 0 && res.availableMonths) {
          this.availableMonths = res.availableMonths;
        }

        if (res.records && res.records.length > 0 && res.records[0].student && res.records[0].student.userId) {
          this.studentName = res.records[0].student.userId.name || this.studentName;
        }

        this.subjectStats = Object.keys(res.bySubject).map(key => ({
          id: key,
          ...res.bySubject[key],
          percentage: res.bySubject[key].total > 0 
            ? ((res.bySubject[key].present / res.bySubject[key].total) * 100).toFixed(2) 
            : 0
        }));
        
        this.loading = false;
      },
      error: (err) => {
        console.error('Error fetching student attendance', err);
        this.error = 'Failed to load attendance data. Please try again later or verify you teach this student.';
        this.loading = false;
      }
    });
  }

  onFilterChange(): void {
    this.loadAttendanceData();
  }

  clearFilters(): void {
    this.selectedSubject = '';
    this.selectedMonth = '';
    this.loadAttendanceData();
  }

  getAttendanceClass(percentage: number): string {
    if (percentage >= 75) return 'text-success';
    if (percentage >= 60) return 'text-warning';
    return 'text-danger';
  }

  getBadgeClass(percentage: number): string {
    if (percentage >= 75) return 'bg-success';
    if (percentage >= 60) return 'bg-warning text-dark';
    return 'bg-danger';
  }

  goBack(): void {
    this.location.back();
  }
}
