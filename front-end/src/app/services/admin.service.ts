import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { User } from '../model/user';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class AdminService {

  constructor(private http: HttpClient) { }

  getUsers(): Observable<User[]> {
    return this.http.get<User[]>(environment.apiUrl + '/admin/users');
  }

  /** What these people put on the site, ready for a file. */
  getRecords(ids: number[]): Observable<object[]> {
    return this.http.post<object[]>(environment.apiUrl + '/admin/users/export', { ids });
  }
}
