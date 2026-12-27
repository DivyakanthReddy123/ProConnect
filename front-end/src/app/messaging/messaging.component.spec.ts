import { nothingElseSent, Page, play, sent, setUp, signIn } from '../../testing/page';
import { chat, message, person } from '../../testing/samples';
import { Message } from '../model/message';
import { Turns } from '../shared/turns';
import { ConversationComponent } from './conversation/conversation.component';
import { MessagingComponent } from './messaging.component';
import { anyone } from './messaging.module';

describe('MessagingComponent', () => {
  const [me, priya, tomas, grace] = [person(1, 'Maya Rao'), person(2, 'Priya Nair'), person(3, 'Tomas Berg'), person(4, 'Grace Kim')];
  const [hello, reply, question] = [message(1, 'Hello', priya), message(2, 'Hi Priya', me), message(3, 'Are you there?', tomas)];
  /** The list only brings the last message of each conversation. */
  const chats = () => [chat(10, [me, priya], [reply]), chat(11, [tomas, me], [question], true), chat(12, [me, grace], [])];
  let onPhone: jasmine.Spy;
  let page: Page;

  const visit = (address: string) => {
    signIn(1, 'PROFESSIONAL');
    setUp([{ path: 'messaging', children: [{ matcher: anyone, component: MessagingComponent }] }], [MessagingComponent, ConversationComponent]);
    page = new Page().visit(address);
  };
  const open = (address: string) => {
    visit(address);
    page.answer('GET', '/in/1/chats', chats());
  };
  /** Everything that was said with someone comes when their conversation opens. */
  const withPriya = (...messages: Message[]) => page.answer('GET', '/in/1/chat/10', chat(10, [me, priya], messages.length ? messages : [hello, reply]));
  const withTomas = () => page.answer('GET', '/in/1/chat/11', chat(11, [tomas, me], [question]));
  const people = () => page.texts('.list .who strong');
  const talkingTo = () => page.find('app-conversation h2').textContent;
  const said = () => page.texts('.run p');

  beforeEach(() => onPhone = spyOnProperty(Turns.prototype, 'onPhone').and.returnValue(false));

  it('shows the latest conversation first and opens it', play(() => {
    open('/messaging');
    expect(people()).toEqual(['Tomas Berg', 'Priya Nair', 'Grace Kim']);
    expect(page.texts('.list .clip:not(strong)')).toEqual(['Are you there?', 'You: Hi Priya', 'Say hello']);
    expect(talkingTo()).toBe('Tomas Berg');
  }));

  it('shows only the list first on a phone', play(() => {
    onPhone.and.returnValue(true);
    open('/messaging');
    expect(page.find('app-conversation')).toBeNull();
    expect(page.find('.list .new').textContent).toBe('Unread');
  }));

  it('opens the conversation with the person in the address', play(() => {
    open('/messaging/2');
    expect(talkingTo()).toBe('Priya Nair');
    page.visit('/messaging/4');
    expect(page.text).toContain('Say hello to Grace');
  }));

  it('brings in what was said before, all at once, when a conversation opens', play(() => {
    const many = Array.from({ length: 60 }, (_, i) => message(i + 1, `Message ${i + 1}`, priya));
    visit('/messaging/2');
    page.answer('GET', '/in/1/chats', [chat(10, [me, priya], many.slice(-1))]);
    expect(said()).toEqual([]);
    expect(page.find('app-conversation app-skeleton')).toBeTruthy();
    withPriya(...many);
    expect(said().length).toBe(60);
    page.visit('/messaging').visit('/messaging/2');
    nothingElseSent();
  }));

  it('says when the earlier messages didn’t load', play(() => {
    open('/messaging/2');
    page.refuse('GET', '/in/1/chat/10');
    expect(page.text).toContain('The earlier messages didn’t load.');
    expect(said()).toEqual(['Hi Priya']);
    page.press('Try again');
    withPriya();
    expect(said()).toEqual(['Hello', 'Hi Priya']);
  }));

  it('marks a conversation as read once it is open', play(() => {
    open('/messaging/2');
    expect(page.all('.list .new').length).toBe(1);
    page.visit('/messaging/3');
    expect(page.all('.list .new').length).toBe(0);
    const request = sent('PUT', '/in/1/chat/11/seen');
    expect(request.request.body).toEqual({ upTo: 3 });
    request.flush(null);
    expect(sent('GET', '/in/1/unread')).toBeTruthy();
  }));

  it('shows a new message without being asked', play(() => {
    open('/messaging/3');
    withTomas().answer('PUT', '/in/1/chat/11/seen', null).settle(5000);
    page.answer('GET', '/in/1/messages?after=3', [message(4, 'Tomorrow at nine?', tomas, undefined, 11), message(5, 'Lunch?', priya, undefined, 10)]);
    expect(said()).toEqual(['Are you there?', 'Tomorrow at nine?']);
    expect(sent('PUT', '/in/1/chat/11/seen').request.body).toEqual({ upTo: 4 });
    expect(people()).toEqual(['Priya Nair', 'Tomas Berg', 'Grace Kim']);
    expect(page.all('.list .new').length).toBe(1);
  }));

  it('marks a message as read that arrived while the conversation was opening', play(() => {
    const late = message(4, 'And one more thing', priya, undefined, 10);
    open('/messaging/2');
    withPriya(hello, reply, late).settle(5000).answer('GET', '/in/1/messages?after=3', [late]);
    expect(said()).toEqual(['Hello', 'Hi Priya', 'And one more thing']);
    expect(sent('PUT', '/in/1/chat/10/seen').request.body).toEqual({ upTo: 4 });
  }));

  it('does not miss what was written right before my own message', play(() => {
    open('/messaging/2');
    withPriya().type('Write to Priya Nair', 'See you there').press('Send');
    const mine = message(20, 'See you there', me, undefined, 10);
    page.answer('POST', '/in/1/chat/10/new-message', mine).settle(5000);
    page.answer('GET', '/in/1/messages?after=3', [message(19, 'Are you coming?', priya, undefined, 10), mine]);
    expect(said()).toEqual(['Hello', 'Hi Priya', 'Are you coming?', 'See you there']);
  }));

  it('finds the conversation of someone who only just accepted', play(() => {
    const omar = person(5, 'Omar Haddad');
    open('/messaging/3');
    page.settle(5000).answer('GET', '/in/1/messages?after=3', [message(9, 'Hi there', omar, undefined, 13)]);
    page.refuse('GET', '/in/1/chats').settle(5000);
    page.answer('GET', '/in/1/chats', [...chats(), chat(13, [me, omar], [message(9, 'Hi there', omar)], true)]);
    expect(people()[0]).toBe('Omar Haddad');
    page.settle(5000);
    expect(sent('GET', '/in/1/messages?after=9')).toBeTruthy();
  }));

  it('keeps going when the server cannot be reached for a moment', play(() => {
    open('/messaging/2');
    page.settle(5000).refuse('GET', '/in/1/messages?after=3').settle(5000);
    expect(sent('GET', '/in/1/messages?after=3')).toBeTruthy();
  }));

  it('moves a conversation to the top when I write', play(() => {
    open('/messaging/2');
    withPriya().type('Write to Priya Nair', 'See you there').press('Send');
    const request = sent('POST', '/in/1/chat/10/new-message');
    expect(request.request.body.content).toBe('See you there');
    request.flush(message(20, 'See you there', me, undefined, 10));
    page.settle();
    expect(people()).toEqual(['Priya Nair', 'Tomas Berg', 'Grace Kim']);
    expect(said().pop()).toBe('See you there');
  }));

  it('keeps the open conversation when a newer list arrives', play(() => {
    open('/messaging');
    withTomas().visit('/elsewhere').visit('/messaging').type('Write to Tomas Berg', 'On my way');
    const newer = chats();
    newer[0].messages = [message(8, 'Lunch?', priya)];
    page.answer('GET', '/in/1/chats', newer);
    expect(people()[0]).toBe('Priya Nair');
    expect(talkingTo()).toBe('Tomas Berg');
    expect(said()).toEqual(['Are you there?']);
    expect(page.field('Write to Tomas Berg').value).toBe('On my way');
  }));

  it('keeps a message in its conversation when I open another one before it arrives', play(() => {
    open('/messaging/2');
    withPriya().type('Write to Priya Nair', 'See you there').press('Send').visit('/messaging/3');
    withTomas().answer('POST', '/in/1/chat/10/new-message', message(20, 'See you there', me, undefined, 10));
    expect(talkingTo()).toBe('Tomas Berg');
    expect(said()).toEqual(['Are you there?']);
    page.visit('/messaging/2');
    expect(said().pop()).toBe('See you there');
  }));

  it('keeps what I was writing while I look at another page', play(() => {
    open('/messaging/2');
    page.type('Write to Priya Nair', 'Dear Priya').visit('/elsewhere').visit('/messaging/2');
    expect(page.field('Write to Priya Nair').value).toBe('Dear Priya');
  }));

  it('says when you are not connected with someone yet', play(() => {
    open('/messaging/99');
    expect(page.text).toContain('You’re not connected yet');
    page.press('See their profile');
    expect(page.address).toBe('/users/99');
  }));

  it('waits for the latest list before it says so', play(() => {
    const omar = person(5, 'Omar Haddad');
    open('/messaging');
    page.visit('/elsewhere').visit('/messaging/5');
    expect(page.text).not.toContain('You’re not connected yet');
    page.refuse('GET', '/in/1/chats');
    expect(page.text).toContain('This conversation didn’t load');
    page.press('Try again').answer('GET', '/in/1/chats', [...chats(), chat(13, [me, omar], [])]);
    expect(talkingTo()).toBe('Omar Haddad');
  }));

  it('says when the messages didn’t load', play(() => {
    visit('/messaging');
    page.refuse('GET', '/in/1/chats');
    expect(page.text).toContain('Your messages didn’t load');
    page.press('Try again').answer('GET', '/in/1/chats', []);
    expect(page.text).toContain('No conversations yet');
  }));

  it('takes one person in the address at most', () => {
    const at = (...parts: string[]) => anyone(parts.map((path) => ({ path } as any)));
    expect(at().posParams).toEqual({});
    expect(at('2').posParams.id.path).toBe('2');
    expect(at('2', 'more')).toBeNull();
  });
});
