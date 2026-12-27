import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Notification } from '../model/notification';

@Injectable({ providedIn: 'root' })
export class NotificationsService {
  constructor(private http: HttpClient) {}

  /** The latest ones first. */
  getNotifications(userId: number): Observable<Notification[]> {
    return this.http.get<Notification[]>(`${environment.apiUrl}/in/${userId}/notifications`);
  }

  /** Everything up to this one has been on screen. */
  saw(userId: number, upTo: number): Observable<void> {
    return this.http.put<void>(`${environment.apiUrl}/in/${userId}/notifications/seen`, { upTo });
  }

  acceptConnection(userId: number, connectionId: number): Observable<string> {
    return this.http.put<string>(`${environment.apiUrl}/in/${userId}/notifications/${connectionId}/accept-connection`, {});
  }
}
