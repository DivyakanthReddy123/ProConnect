import { Injectable } from '@angular/core';
import { HttpClient, HttpResponse } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { User } from '../model/user';
import { UserSettings } from '../model/usersettings';
import { lightProfile } from '../shared/light';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class UserService {

  constructor(private http: HttpClient) {}

  getUser(id: string): Observable<User> {
    return this.http.get<User>(environment.apiUrl + '/in/' + id);
  }

  getOtherUser(id: string, otherId: string): Observable<User> {
    return this.http.get<User>(environment.apiUrl + '/in/' + id + '/user-profile/' + otherId)
      .pipe(map(lightProfile));
  }

  changeUsername(usersettings: Partial<UserSettings>): Observable<HttpResponse<any>> {
    return this.http.put<UserSettings>(environment.apiUrl + '/in/' + usersettings.id.toString() + '/settings/change-username', usersettings, {observe : 'response'});
  }

  changePassword(usersettings: Partial<UserSettings>): Observable<HttpResponse<any>> {
    return this.http.put<UserSettings>(environment.apiUrl + '/in/' + usersettings.id.toString() + '/settings/change-password', usersettings, {observe : 'response'});
  }

  /** Changes the work, city and links in the record; anything left out stays as it was. */
  editUserJob(user: Partial<User>): Observable<HttpResponse<any>> {
    return this.http.put<UserSettings>(environment.apiUrl + '/in/' + user.id.toString() + '/editJob', user, {observe : 'response'});
  }

}
