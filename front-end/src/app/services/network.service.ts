import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { User } from '../model/user';
import { lightNeighbor, lightUser } from '../shared/light';

@Injectable({
  providedIn: 'root'
})
export class NetworkService {

  constructor(private http: HttpClient) {}

  addNewConnection(userId: number,connId: number): Observable<string> {
    return this.http.put<string>('https://localhost:8443/in/' + userId.toString() + '/new-connection/' + connId.toString(), {observe : 'response'});
  }

  getNetwork(userId: number): Observable<User[]> {
    return this.http.get<User[]>('https://localhost:8443/in/' + userId.toString() + '/network')
      .pipe(map((people) => people.map(lightNeighbor)));
  }

  search(userId: number,searchQuery: string): Observable<User[]> {
    return this.http.get<User[]>('https://localhost:8443/in/' + userId.toString() + '/search/' + encodeURIComponent(searchQuery))
      .pipe(map((people) => people.map(lightUser)));
  }

  hasSendRequest(mainUserId: number, otherUserId: number): Observable<boolean>{
    return this.http.get<boolean>('https://localhost:8443/in/' + mainUserId.toString() + '/request/'+otherUserId.toString());
  }

}
