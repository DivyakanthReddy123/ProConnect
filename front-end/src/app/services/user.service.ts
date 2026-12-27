import { Injectable } from '@angular/core';
import { HttpClient, HttpResponse } from '@angular/common/http';
import { Observable } from 'rxjs';
import { switchMap } from 'rxjs/operators';
import { Picture } from '../model/picture';
import { User } from '../model/user';
import { UserSettings } from '../model/usersettings';
import { formWith } from '../shared/pictures';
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
    return this.http.get<User>(environment.apiUrl + '/in/' + id + '/user-profile/' + otherId);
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

  /** Shows this photo from now on, or none. The answer is what to show. */
  changePhoto(photo: File, userId: number): Observable<Picture> {
    const address = `${environment.apiUrl}/in/${userId}/profile/photo`;
    return photo ? formWith([photo]).pipe(switchMap((form) => this.http.post<Picture>(address, form))) : this.http.delete<Picture>(address);
  }

}
