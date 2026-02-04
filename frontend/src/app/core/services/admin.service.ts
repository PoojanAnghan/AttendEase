import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class AdminService {
  private apiUrl = `${environment.apiUrl}/admin`;

  constructor(private http: HttpClient) { }

  // Students
  getAllStudents(params?: any): Observable<any> {
    return this.http.get(`${this.apiUrl}/students`, { params });
  }

  createStudent(data: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/students`, data);
  }

  updateStudent(id: string, data: any): Observable<any> {
    return this.http.put(`${this.apiUrl}/students/${id}`, data);
  }

  deleteStudent(id: string): Observable<any> {
    return this.http.delete(`${this.apiUrl}/students/${id}`);
  }

  getNextRollNumber(courseId: string, year: number, semester: number, division: string): Observable<any> {
    return this.http.get(`${this.apiUrl}/students/next-roll-number`, {
      params: { courseId, year: year.toString(), semester: semester.toString(), division }
    });
  }

  // Teachers
  getAllTeachers(): Observable<any> {
    return this.http.get(`${this.apiUrl}/teachers`);
  }

  createTeacher(data: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/teachers`, data);
  }

  updateTeacher(id: string, data: any): Observable<any> {
    return this.http.put(`${this.apiUrl}/teachers/${id}`, data);
  }

  deleteTeacher(id: string): Observable<any> {
    return this.http.delete(`${this.apiUrl}/teachers/${id}`);
  }

  // Classes
  getAllClasses(includeInactive: boolean = false): Observable<any> {
    let params = new HttpParams();
    if (includeInactive) {
      params = params.set('includeInactive', 'true');
    }
    return this.http.get(`${this.apiUrl}/classes`, { params });
  }

  createClass(data: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/classes`, data);
  }

  // Subjects
  getAllSubjects(): Observable<any> {
    return this.http.get(`${this.apiUrl}/subjects`);
  }

  createSubject(data: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/subjects`, data);
  }

  // Stats
  getAttendanceStats(): Observable<any> {
    return this.http.get(`${this.apiUrl}/attendance/stats`);
  }

  getAllUsers(): Observable<any> {
    return this.http.get(`${this.apiUrl}/users`);
  }

  // Teacher Assignments
  getAllTeacherAssignments(teacherId?: string): Observable<any> {
    const url = teacherId
      ? `${this.apiUrl}/teacher-assignments?teacherId=${teacherId}`
      : `${this.apiUrl}/teacher-assignments`;
    return this.http.get(url);
  }

  createTeacherAssignment(data: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/teacher-assignments`, data);
  }

  deleteTeacherAssignment(id: string): Observable<any> {
    return this.http.delete(`${this.apiUrl}/teacher-assignments/${id}`);
  }

  // Subject methods
  updateSubject(id: string, data: any): Observable<any> {
    return this.http.put(`${this.apiUrl}/subjects/${id}`, data);
  }

  deleteSubject(id: string): Observable<any> {
    return this.http.delete(`${this.apiUrl}/subjects/${id}`);
  }

  // Class methods
  updateClass(id: string, classData: any): Observable<any> {
    return this.http.put(`${this.apiUrl}/classes/${id}`, classData);
  }

  updateClassStatus(id: string, isActive: boolean): Observable<any> {
    return this.http.put(`${this.apiUrl}/classes/${id}/status`, { isActive });
  }

  deleteClass(id: string): Observable<any> {
    return this.http.delete(`${this.apiUrl}/classes/${id}`);
  }

  // Departments
  getAllDepartments(activeOnly?: boolean): Observable<any> {
    let params: any = {};
    if (activeOnly) {
      params.activeOnly = 'true';
    }
    return this.http.get(`${this.apiUrl}/departments`, { params });
  }

  getDepartmentById(id: string): Observable<any> {
    return this.http.get(`${this.apiUrl}/departments/${id}`);
  }

  createDepartment(data: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/departments`, data);
  }

  updateDepartment(id: string, data: any): Observable<any> {
    return this.http.put(`${this.apiUrl}/departments/${id}`, data);
  }

  deleteDepartment(id: string): Observable<any> {
    return this.http.delete(`${this.apiUrl}/departments/${id}`);
  }

  // Courses
  getAllCourses(params?: any): Observable<any> {
    return this.http.get(`${this.apiUrl}/courses`, { params });
  }

  getCourseById(id: string): Observable<any> {
    return this.http.get(`${this.apiUrl}/courses/${id}`);
  }

  createCourse(data: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/courses`, data);
  }

  updateCourse(id: string, data: any): Observable<any> {
    return this.http.put(`${this.apiUrl}/courses/${id}`, data);
  }

  deleteCourse(id: string): Observable<any> {
    return this.http.delete(`${this.apiUrl}/courses/${id}`);
  }

  // Promotion
  getEligibleStudents(filters: any): Observable<any> {
    return this.http.get(`${this.apiUrl}/promotion/eligible`, { params: filters });
  }

  previewPromotion(config: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/promotion/preview`, config);
  }

  executePromotion(config: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/promotion/execute`, config);
  }

  getPromotionHistory(filters?: any): Observable<any> {
    return this.http.get(`${this.apiUrl}/promotion/history`, { params: filters || {} });
  }

  getPromotionLogDetails(logId: string): Observable<any> {
    return this.http.get(`${this.apiUrl}/promotion/history/${logId}`);
  }
}
