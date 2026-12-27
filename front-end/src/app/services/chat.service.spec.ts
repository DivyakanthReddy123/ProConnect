import { HttpClientTestingModule } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { sent } from '../../testing/page';
import { at, chat, message, person } from '../../testing/samples';
import { Chat } from '../model/chat';
import { Message } from '../model/message';
import { ChatService } from './chat.service';

describe('ChatService', () => {
  const priya = person(2, 'Priya Nair');
  let api: ChatService;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [HttpClientTestingModule] });
    api = TestBed.inject(ChatService);
  });

  it('gets the conversations with the oldest message first', () => {
    let chats: Chat[];
    api.getChats(1).subscribe((found) => chats = found);
    sent('GET', '/in/1/chats').flush([chat(5, [priya], [message(2, 'And you?', priya), message(1, 'Hello', priya)])]);
    expect(chats[0].messages.map((each) => each.content)).toEqual(['Hello', 'And you?']);
  });

  it('sends a message and returns it as the server kept it', () => {
    let kept: Message;
    api.newMessage({ content: 'Hello', timestamp: at(0) }, 1, 5).subscribe((found) => kept = found);
    const request = sent('POST', '/in/1/chat/5/new-message');
    expect(request.request.body).toEqual({ content: 'Hello', timestamp: at(0) });
    request.flush(message(9, 'Hello', person(1, 'Maya Rao')));
    expect([kept.id, kept.userMadeBy.id]).toEqual([9, 1]);
  });
});
