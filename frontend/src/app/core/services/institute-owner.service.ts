import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

@Injectable({
    providedIn: 'root',
})
export class InstituteOwnerService {
    private apiUrl = `${environment.apiUrl}/institute-owner`;

    constructor(private http: HttpClient) { }

    // Dashboard
    getDashboardStats(): Observable<any> {
        return this.http.get(`${this.apiUrl}/dashboard`);
    }

    // Institute
    getMyInstitute(): Observable<any> {
        return this.http.get(`${this.apiUrl}/institute`);
    }

    updateMyInstitute(data: any): Observable<any> {
        return this.http.put(`${this.apiUrl}/institute`, data);
    }

    // Admin management
    getAllAdmins(): Observable<any> {
        return this.http.get(`${this.apiUrl}/admins`);
    }

    createAdmin(data: any): Observable<any> {
        return this.http.post(`${this.apiUrl}/admins`, data);
    }

    updateAdmin(id: string, data: any): Observable<any> {
        return this.http.put(`${this.apiUrl}/admins/${id}`, data);
    }

    deactivateAdmin(id: string): Observable<any> {
        return this.http.delete(`${this.apiUrl}/admins/${id}`);
    }

    reactivateAdmin(id: string): Observable<any> {
        return this.http.put(`${this.apiUrl}/admins/${id}/reactivate`, {});
    }

    deleteAdmin(id: string): Observable<any> {
        return this.http.delete(`${this.apiUrl}/admins/${id}/permanent`);
    }
}
