import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

@Injectable({
    providedIn: 'root',
})
export class SuperAdminService {
    private apiUrl = `${environment.apiUrl}/superadmin`;

    constructor(private http: HttpClient) { }

    // Dashboard
    getDashboardStats(): Observable<any> {
        return this.http.get(`${this.apiUrl}/dashboard`);
    }

    // Institute CRUD
    getAllInstitutes(params?: any): Observable<any> {
        return this.http.get(`${this.apiUrl}/institutes`, { params });
    }

    getInstituteById(id: string): Observable<any> {
        return this.http.get(`${this.apiUrl}/institutes/${id}`);
    }

    createInstitute(data: any): Observable<any> {
        return this.http.post(`${this.apiUrl}/institutes`, data);
    }

    updateInstitute(id: string, data: any): Observable<any> {
        return this.http.put(`${this.apiUrl}/institutes/${id}`, data);
    }

    deactivateInstitute(id: string): Observable<any> {
        return this.http.delete(`${this.apiUrl}/institutes/${id}`);
    }

    reactivateInstitute(id: string): Observable<any> {
        return this.http.put(`${this.apiUrl}/institutes/${id}/reactivate`, {});
    }

    deleteInstitute(id: string): Observable<any> {
        return this.http.delete(`${this.apiUrl}/institutes/${id}/hard`);
    }

    getInstituteOverview(id: string): Observable<any> {
        return this.http.get(`${this.apiUrl}/institutes/${id}/overview`);
    }

    // Institute Owners
    createInstituteOwner(instituteId: string, data: any): Observable<any> {
        return this.http.post(`${this.apiUrl}/institutes/${instituteId}/owner`, data);
    }

    getInstituteOwners(instituteId: string, params?: any): Observable<any> {
        return this.http.get(`${this.apiUrl}/institutes/${instituteId}/owners`, { params });
    }

    updateInstituteOwner(instituteId: string, ownerId: string, data: any): Observable<any> {
        return this.http.put(`${this.apiUrl}/institutes/${instituteId}/owners/${ownerId}`, data);
    }
}
