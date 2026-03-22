import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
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

  getStudentsByClass(classId: string, params?: any): Observable<any> {
    return this.http.get(`${this.apiUrl}/students/${classId}`, { params });
  }

  markAttendance(attendanceRecords: any[]): Observable<any> {
    return this.http.post(`${this.apiUrl}/attendance`, { attendanceRecords });
  }

  getAttendanceByDate(subjectId: string, date: string, params?: any): Observable<any> {
    return this.http.get(`${this.apiUrl}/attendance/${subjectId}/${date}`, { params });
  }

  getMyFilledAttendance(params?: any): Observable<any> {
    return this.http.get(`${this.apiUrl}/filled-attendance`, { params });
  }

  getAttendanceReport(subjectId: string, params?: any): Observable<any> {
    return this.http.get(`${this.apiUrl}/attendance/report/${subjectId}`, { params });
  }

  getStudentAttendanceStats(studentId: string, params?: any): Observable<any> {
    return this.http.get(`${this.apiUrl}/students/${studentId}/attendance`, { params });
  }

  deleteAttendance(subjectId: string, classId: string, date: string, lectureNumber: number, lectureId?: string): Observable<any> {
    if (lectureId) {
      return this.http.delete(`${this.apiUrl}/attendance/${lectureId}`);
    }
    return this.http.delete(`${this.apiUrl}/attendance/${subjectId}/${classId}/${date}/${lectureNumber}`);
  }

  // Teacher assignments (subject-class mappings)
  getMyAssignments(): Observable<any> {
    return this.http.get(`${this.apiUrl}/assignments`);
  }

  // Lecture scheduling
  selfAssignLecture(data: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/lectures`, data);
  }

  updateMyLecture(id: string, data: any): Observable<any> {
    return this.http.put(`${this.apiUrl}/lectures/${id}`, data);
  }

  getMyLectures(params?: any): Observable<any> {
    return this.http.get(`${this.apiUrl}/lectures`, { params });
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

  getAttendanceLectures(params?: any): Observable<any> {
    return this.http.get(`${this.apiUrl}/attendance-lectures`, { params });
  }
}

