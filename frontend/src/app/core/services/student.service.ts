import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class StudentService {
  private apiUrl = `${environment.apiUrl}/student`;

  constructor(private http: HttpClient) { }

  getMyAttendance(): Observable<any> {
    return this.http.get(`${this.apiUrl}/attendance`);
  }

  getMyProfile(): Observable<any> {
    return this.http.get(`${this.apiUrl}/profile`);
  }

  updateMyProfile(data: any): Observable<any> {
    return this.http.put(`${this.apiUrl}/profile`, data);
  }

  getAttendanceBySubject(subjectId: string): Observable<any> {
    return this.http.get(`${this.apiUrl}/attendance/subject/${subjectId}`);
  }

  getMonthlyAttendance(year: number, month: number): Observable<any> {
    return this.http.get(`${this.apiUrl}/attendance/monthly/${year}/${month}`);
  }

  getAttendanceStats(): Observable<any> {
    return this.http.get(`${this.apiUrl}/attendance/stats`);
  }

  getMyLectures(): Observable<any> {
    return this.http.get(`${this.apiUrl}/lectures`);
  }
}
