import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { Notification } from '../model/notification';
import { lightNotification } from '../shared/light';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class NotificationsService {

  constructor(private http: HttpClient) {}

  acceptConnection(userId: number, connId: number): Observable<string> {
    return this.http.put<string>(environment.apiUrl + '/in/' + userId.toString() + '/notifications/' + connId.toString() + '/accept-connection', {observe : 'response'});
  }

  getNotifications(userId: number): Observable<Notification[]> {
    return this.http.get<Notification[]>(environment.apiUrl + '/in/' + userId.toString() + '/notifications')
      .pipe(map((notes) => notes.map(lightNotification)));
  }

}
