import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { sent } from '../../testing/page';
import { message, person } from '../../testing/samples';
import { Message } from '../model/message';
import { ChatService } from './chat.service';

describe('ChatService', () => {
  let api: ChatService;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    api = TestBed.inject(ChatService);
  });

  it('sends a message and returns it as the server kept it', () => {
    let kept: Message;
    api.newMessage('Hello', 1, 5).subscribe((found) => kept = found);
    const request = sent('POST', '/in/1/chat/5/new-message');
    expect(request.request.body).toEqual({ content: 'Hello' });
    request.flush(message(9, 'Hello', person(1, 'Maya Rao')));
    expect([kept.id, kept.userMadeBy.id]).toEqual([9, 1]);
  });

  it('asks only for what is new', () => {
    api.getNewMessages(1, 9).subscribe();
    expect(sent('GET', '/in/1/messages?after=9')).toBeTruthy();
  });
});
