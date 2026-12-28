import { ChangeDetectionStrategy, Component } from '@angular/core';
import { nothingElseSent, Page, play, sent, setUp, signIn, toast } from '../../../testing/page';
import { chat, message, person } from '../../../testing/samples';
import { ConversationComponent } from './conversation.component';

const [me, priya, tomas] = [person(1, 'Maya Rao'), person(2, 'Priya Nair'), person(3, 'Tomas Berg')];
const at = (day: number, hour: number, minute: number) => new Date(2026, 0, day, hour, minute);

@Component({
  template: `
    <app-conversation [chat]="chat" [messages]="chat.messages" [person]="person"></app-conversation>
    <button (click)="talkTo(tomas)">Tomas</button>
    <button (click)="talkTo(priya)">Priya</button>`,
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
class TwoConversationsComponent {
  readonly priya = priya;
  readonly tomas = tomas;
  readonly chats = [
    chat(10, [me, priya], [
      message(1, 'Hello', priya, at(5, 9, 0)), message(2, 'How are you?', priya, at(5, 9, 2)),
      message(3, 'Good, thanks', me, at(5, 9, 3)), message(4, 'Lunch?', me, at(6, 12, 0))
    ]),
    chat(11, [me, tomas], [])
  ];
  person = priya;
  chat = this.chats[0];

  talkTo(someone: typeof priya): void {
    this.person = someone;
    this.chat = this.chats[someone === priya ? 0 : 1];
  }
}

describe('ConversationComponent', () => {
  let page: Page;

  const press = (key: string, more: KeyboardEventInit = {}) => {
    page.find('textarea').dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...more }));
    page.settle();
  };

  beforeEach(() => {
    signIn(1, 'PROFESSIONAL');
    setUp([], [ConversationComponent, TwoConversationsComponent]);
  });

  it('keeps messages together that belong together', play(() => {
    page = new Page(TwoConversationsComponent).settle();
    expect(page.all('.run').map((run) => run.querySelectorAll('p').length)).toEqual([2, 1, 1]);
    expect(page.all('.run').map((run) => run.classList.contains('is-mine'))).toEqual([false, true, true]);
    expect(page.all('.day').length).toBe(2);
  }));

  it('sends with Enter and starts a new line with Shift and Enter', play(() => {
    page = new Page(TwoConversationsComponent).settle().type('Write to Priya Nair', ' See you there ');
    press('Enter', { shiftKey: true });
    press('Enter');
    const request = sent('POST', '/in/1/chat/10/new-message');
    expect(request.request.body.content).toBe('See you there');
    request.flush(message(9, 'See you there', me));
    page.settle();
    expect(page.field('Write to Priya Nair').value).toBe('');
  }));

  it('lets Enter finish a word in languages that are written that way', play(() => {
    page = new Page(TwoConversationsComponent).settle().type('Write to Priya Nair', 'こんにちは');
    press('Enter', { isComposing: true });
    // Safari has stopped composing by now, and only this number tells
    press('Enter', { keyCode: 229 });
    nothingElseSent();
    expect(page.field('Write to Priya Nair').value).toBe('こんにちは');
  }));

  it('keeps the words when a message didn’t arrive', play(() => {
    page = new Page(TwoConversationsComponent).settle().type('Write to Priya Nair', 'See you there').press('Send');
    page.refuse('POST', '/in/1/chat/10/new-message');
    expect(page.field('Write to Priya Nair').value).toBe('See you there');
    expect(toast()).toBe('Your message wasn’t sent. Please try again.');
    page.press('Send').refuse('POST', '/in/1/chat/10/new-message', 404, 'This conversation wasn’t found');
    expect(toast()).toBe('This conversation wasn’t found');
  }));

  it('gives the words back when I had moved on before it failed', play(() => {
    page = new Page(TwoConversationsComponent).settle().type('Write to Priya Nair', 'See you there').press('Send').press('Tomas');
    page.refuse('POST', '/in/1/chat/10/new-message').press('Priya');
    expect(page.field('Write to Priya Nair').value).toBe('See you there');
  }));

  it('keeps what you were writing to each person apart', play(() => {
    page = new Page(TwoConversationsComponent).settle().type('Write to Priya Nair', 'Dear Priya').press('Tomas');
    expect(page.field('Write to Tomas Berg').value).toBe('');
    page.press('Priya');
    expect(page.field('Write to Priya Nair').value).toBe('Dear Priya');
  }));
});
