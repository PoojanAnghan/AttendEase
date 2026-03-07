import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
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
    getAllInstitutes(params?: { search?: string; status?: string }): Observable<any> {
        let qs = '';
        if (params) {
            const queryParams = [];
            if (params.search) queryParams.push(`search=${encodeURIComponent(params.search)}`);
            if (params.status && params.status !== 'All') queryParams.push(`status=${encodeURIComponent(params.status)}`);
            if (queryParams.length > 0) qs = `?${queryParams.join('&')}`;
        }
        return this.http.get(`${this.apiUrl}/institutes${qs}`);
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

    getInstituteOwners(instituteId: string): Observable<any> {
        return this.http.get(`${this.apiUrl}/institutes/${instituteId}/owners`);
    }

    updateInstituteOwner(instituteId: string, ownerId: string, data: any): Observable<any> {
        return this.http.put(`${this.apiUrl}/institutes/${instituteId}/owners/${ownerId}`, data);
    }
}
