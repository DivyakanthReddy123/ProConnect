import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Connection } from '../model/connection';
import { Suggestion } from '../model/suggestion';
import { User } from '../model/user';

@Injectable({ providedIn: 'root' })
export class NetworkService {
  constructor(private http: HttpClient) {}

  /** People by name, work or city. */
  search(userId: number, words: string): Observable<User[]> {
    return this.http.get<User[]>(`${environment.apiUrl}/in/${userId}/search/${encodeURIComponent(words)}`);
  }

  /** People my connections know and I do not, the best known first. */
  getSuggestions(userId: number): Observable<Suggestion[]> {
    return this.http.get<Suggestion[]>(`${environment.apiUrl}/in/${userId}/network/suggestions`);
  }

  /** Asks someone to connect. If they asked first, this is a yes. */
  connect(userId: number, otherId: number): Observable<Connection> {
    return this.http.put<Connection>(`${environment.apiUrl}/in/${userId}/new-connection/${otherId}`, {});
  }

  accept(userId: number, connectionId: number): Observable<Connection> {
    return this.http.put<Connection>(`${environment.apiUrl}/in/${userId}/notifications/${connectionId}/accept-connection`, {});
  }
}
