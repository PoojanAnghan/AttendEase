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

  getStudentAttendanceStats(id: string, params?: any): Observable<any> {
    return this.http.get(`${this.apiUrl}/students/${id}/attendance`, { params });
  }

  getNextRollNumber(classId: string): Observable<any> {
    return this.http.get(`${this.apiUrl}/students/next-roll-number`, {
      params: { classId }
    });
  }

  importStudents(csvData: string, classId?: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/students/import`, { csvData, classId });
  }

  exportStudents(): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/students/export`, { responseType: 'blob' });
  }

  // Teachers
  getAllTeachers(params?: any): Observable<any> {
    return this.http.get(`${this.apiUrl}/teachers`, { params });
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

  importTeachers(csvData: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/teachers/import`, { csvData });
  }

  exportTeachers(): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/teachers/export`, { responseType: 'blob' });
  }

  getTeacherLectures(teacherId: string): Observable<any> {
    return this.http.get(`${this.apiUrl}/teachers/${teacherId}/lectures`);
  }

  // Classes
  getAllClasses(params?: any): Observable<any> {
    return this.http.get(`${this.apiUrl}/classes`, { params });
  }

  getClassMembers(id: string): Observable<any> {
    return this.http.get(`${this.apiUrl}/classes/${id}`);
  }

  createClass(data: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/classes`, data);
  }

  // Subjects
  getAllSubjects(params?: any): Observable<any> {
    return this.http.get(`${this.apiUrl}/subjects`, { params });
  }

  createSubject(data: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/subjects`, data);
  }

  // Stats
  getAttendanceStats(): Observable<any> {
    return this.http.get(`${this.apiUrl}/attendance/stats`);
  }

  getAllUsers(params?: any): Observable<any> {
    return this.http.get(`${this.apiUrl}/users`, { params });
  }

  // Teacher Assignments
  getAllTeacherAssignments(params?: any): Observable<any> {
    return this.http.get(`${this.apiUrl}/teacher-assignments`, { params });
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
  getAllDepartments(params?: any): Observable<any> {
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

  getDepartmentSummary(id: string): Observable<any> {
    return this.http.get(`${this.apiUrl}/departments/${id}/summary`);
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

  getCourseSummary(id: string): Observable<any> {
    return this.http.get(`${this.apiUrl}/courses/${id}/summary`);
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
