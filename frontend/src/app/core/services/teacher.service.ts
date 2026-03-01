import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class TeacherService {
  private apiUrl = `${environment.apiUrl}/teacher`;

  constructor(private http: HttpClient) { }

  getMySubjects(): Observable<any> {
    return this.http.get(`${this.apiUrl}/subjects`);
  }

  getMyProfile(): Observable<any> {
    return this.http.get(`${this.apiUrl}/profile`);
  }

  updateMyProfile(data: any): Observable<any> {
    return this.http.put(`${this.apiUrl}/profile`, data);
  }

  getStudentsByClass(classId: string): Observable<any> {
    return this.http.get(`${this.apiUrl}/students/${classId}`);
  }

  markAttendance(attendanceRecords: any[]): Observable<any> {
    return this.http.post(`${this.apiUrl}/attendance`, { attendanceRecords });
  }

  getAttendanceByDate(subjectId: string, date: string): Observable<any> {
    return this.http.get(`${this.apiUrl}/attendance/${subjectId}/${date}`);
  }

  getMyFilledAttendance(params?: any): Observable<any> {
    let queryParams = '';
    if (params) {
      const searchParams = new URLSearchParams();
      if (params.subject) searchParams.append('subject', params.subject);
      if (params.class) searchParams.append('class', params.class);
      if (params.date) searchParams.append('date', params.date);
      queryParams = searchParams.toString();
    }
    return this.http.get(`${this.apiUrl}/filled-attendance${queryParams ? '?' + queryParams : ''}`);
  }

  getAttendanceReport(subjectId: string, startDate?: string, endDate?: string): Observable<any> {
    let url = `${this.apiUrl}/attendance/report/${subjectId}`;
    if (startDate && endDate) {
      url += `?startDate=${startDate}&endDate=${endDate}`;
    }
    return this.http.get(url);
  }

  deleteAttendance(subjectId: string, classId: string, date: string, lectureNumber: number, lectureId?: string): Observable<any> {
    if (lectureId) {
      return this.http.delete(`${this.apiUrl}/attendance/${lectureId}`);
    }
    return this.http.delete(`${this.apiUrl}/attendance/${subjectId}/${classId}/${date}/${lectureNumber}`);
  }

  // Lecture scheduling
  selfAssignLecture(data: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/lectures`, data);
  }

  getMyLectures(params?: any): Observable<any> {
    let queryParams = '';
    if (params) {
      const searchParams = new URLSearchParams();
      if (params.date) searchParams.append('date', params.date);
      queryParams = searchParams.toString();
    }
    return this.http.get(`${this.apiUrl}/lectures${queryParams ? '?' + queryParams : ''}`);
  }

  deleteMyLecture(id: string): Observable<any> {
    return this.http.delete(`${this.apiUrl}/lectures/${id}`);
  }

  // Class & subject lookup
  getClasses(): Observable<any> {
    return this.http.get(`${this.apiUrl}/classes`);
  }

  getSubjectsByClass(classId: string): Observable<any> {
    return this.http.get(`${this.apiUrl}/classes/${classId}/subjects`);
  }

  getLectureStudents(lectureId: string): Observable<any> {
    return this.http.get(`${this.apiUrl}/lectures/${lectureId}/students`);
  }

  markLectureAttendance(lectureId: string, attendance: any[]): Observable<any> {
    return this.http.post(`${this.apiUrl}/lectures/${lectureId}/attendance`, { attendance });
  }

  getAttendanceLectures(): Observable<any> {
    return this.http.get(`${this.apiUrl}/attendance-lectures`);
  }
}

