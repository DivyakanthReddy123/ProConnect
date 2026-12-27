import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { Chat } from '../model/chat';
import { Message } from '../model/message';
import { lightChat, lightMessage } from '../shared/light';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class ChatService {

  constructor(private http: HttpClient) {}

  /** Returns the message as the server kept it. */
  newMessage(message: Partial<Message>, userId: number, chatId: number): Observable<Message> {
    return this.http.post<Message>(environment.apiUrl + '/in/' + userId.toString() + '/chat/' + chatId.toString() + '/new-message', message)
      .pipe(map(lightMessage));
  }

  getChats(userId: number): Observable<Chat[]> {
    return this.http.get<Chat[]>(environment.apiUrl + '/in/' + userId.toString() + '/chats')
      .pipe(map((chats) => chats.map(lightChat)));
  }

}
