import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class StudentService {
  private apiUrl = `${environment.apiUrl}/student`;

  constructor(private http: HttpClient) { }

  getMyAttendance(params?: any): Observable<any> {
    return this.http.get(`${this.apiUrl}/attendance`, { params });
  }

  getMyProfile(): Observable<any> {
    return this.http.get(`${this.apiUrl}/profile`);
  }

  updateMyProfile(data: any): Observable<any> {
    return this.http.put(`${this.apiUrl}/profile`, data);
  }

  getAttendanceBySubject(subjectId: string, params?: any): Observable<any> {
    return this.http.get(`${this.apiUrl}/attendance/subject/${subjectId}`, { params });
  }

  getMonthlyAttendance(year: number, month: number, params?: any): Observable<any> {
    return this.http.get(`${this.apiUrl}/attendance/monthly/${year}/${month}`, { params });
  }

  getAttendanceStats(): Observable<any> {
    return this.http.get(`${this.apiUrl}/attendance/stats`);
  }

  getMyLectures(params?: any): Observable<any> {
    return this.http.get(`${this.apiUrl}/lectures`, { params });
  }
}
