import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { User } from '../model/user';
import { lightNeighbor, lightUser } from '../shared/light';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class NetworkService {

  constructor(private http: HttpClient) {}

  addNewConnection(userId: number,connId: number): Observable<string> {
    return this.http.put<string>(environment.apiUrl + '/in/' + userId.toString() + '/new-connection/' + connId.toString(), {observe : 'response'});
  }

  getNetwork(userId: number): Observable<User[]> {
    return this.http.get<User[]>(environment.apiUrl + '/in/' + userId.toString() + '/network')
      .pipe(map((people) => people.map(lightNeighbor)));
  }

  search(userId: number,searchQuery: string): Observable<User[]> {
    return this.http.get<User[]>(environment.apiUrl + '/in/' + userId.toString() + '/search/' + encodeURIComponent(searchQuery))
      .pipe(map((people) => people.map(lightUser)));
  }

  hasSendRequest(mainUserId: number, otherUserId: number): Observable<boolean>{
    return this.http.get<boolean>(environment.apiUrl + '/in/' + mainUserId.toString() + '/request/'+otherUserId.toString());
  }

}
