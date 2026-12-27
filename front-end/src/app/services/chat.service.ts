import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Chat } from '../model/chat';
import { Message } from '../model/message';

/** How many messages each conversation in the list comes with at most. */
export const LISTED = 50;

@Injectable({ providedIn: 'root' })
export class ChatService {
  constructor(private http: HttpClient) {}

  /** Every conversation with its latest messages. */
  getChats(userId: number): Observable<Chat[]> {
    return this.http.get<Chat[]>(`${environment.apiUrl}/in/${userId}/chats`);
  }

  /** One conversation from its start. */
  getChat(userId: number, chatId: number): Observable<Chat> {
    return this.http.get<Chat>(`${environment.apiUrl}/in/${userId}/chat/${chatId}`);
  }

  /** What was written in any conversation after this message. */
  getNewMessages(userId: number, after: number): Observable<Message[]> {
    return this.http.get<Message[]>(`${environment.apiUrl}/in/${userId}/messages`, { params: { after } });
  }

  /** Returns the message as the server kept it. */
  newMessage(content: string, userId: number, chatId: number): Observable<Message> {
    return this.http.post<Message>(`${environment.apiUrl}/in/${userId}/chat/${chatId}/new-message`, { content });
  }

  /** Everything up to this message has been on screen. */
  saw(userId: number, chatId: number, upTo: number): Observable<void> {
    return this.http.put<void>(`${environment.apiUrl}/in/${userId}/chat/${chatId}/seen`, { upTo });
  }
}
