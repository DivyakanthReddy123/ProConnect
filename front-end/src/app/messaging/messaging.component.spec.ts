import { Page, play, sent, setUp, signIn } from '../../testing/page';
import { chat, message, person } from '../../testing/samples';
import { Turns } from '../shared/turns';
import { ConversationComponent } from './conversation/conversation.component';
import { MessagingComponent } from './messaging.component';
import { anyone } from './messaging.module';

describe('MessagingComponent', () => {
  const [me, priya, tomas, grace] = [person(1, 'Maya Rao'), person(2, 'Priya Nair'), person(3, 'Tomas Berg'), person(4, 'Grace Kim')];
  const chats = () => [
    chat(10, [me, priya], [message(1, 'Hello', priya), message(2, 'Hi Priya', me)]),
    chat(11, [tomas, me], [message(3, 'Are you there?', tomas)]),
    chat(12, [me, grace], [])
  ];
  let onPhone: jasmine.Spy;
  let page: Page;

  const open = (address: string) => {
    signIn(1, 'PROFESSIONAL');
    setUp([{ path: 'messaging', children: [{ matcher: anyone, component: MessagingComponent }] }], [MessagingComponent, ConversationComponent]);
    page = new Page().visit(address).answer('GET', '/in/1/chats', chats());
  };
  const people = () => page.texts('.list .who strong');
  const talkingTo = () => page.find('app-conversation h2').textContent;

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

  it('marks a conversation as read once it is open', play(() => {
    open('/messaging/2');
    expect(page.all('.list .new').length).toBe(1);
    page.visit('/messaging/3');
    expect(page.all('.list .new').length).toBe(0);
  }));

  it('moves a conversation to the top when I write', play(() => {
    open('/messaging/2');
    page.type('Write to Priya Nair', 'See you there').press('Send');
    const request = sent('POST', '/in/1/chat/10/new-message');
    expect(request.request.body.content).toBe('See you there');
    request.flush(message(20, 'See you there', me));
    page.settle();
    expect(people()).toEqual(['Priya Nair', 'Tomas Berg', 'Grace Kim']);
    expect(page.texts('.run p').pop()).toBe('See you there');
  }));

  it('keeps the open conversation when a newer list arrives', play(() => {
    open('/messaging');
    page.visit('/elsewhere').visit('/messaging').type('Write to Tomas Berg', 'On my way');
    const newer = chats();
    newer[0].messages.push(message(8, 'Lunch?', priya));
    page.answer('GET', '/in/1/chats', newer);
    expect(people()[0]).toBe('Priya Nair');
    expect(talkingTo()).toBe('Tomas Berg');
    expect(page.field('Write to Tomas Berg').value).toBe('On my way');
  }));

  it('keeps a message in its conversation when I open another one before it arrives', play(() => {
    open('/messaging/2');
    page.type('Write to Priya Nair', 'See you there').press('Send').visit('/messaging/3');
    page.answer('POST', '/in/1/chat/10/new-message', message(20, 'See you there', me));
    expect(talkingTo()).toBe('Tomas Berg');
    expect(page.texts('.run p')).toEqual(['Are you there?']);
    page.visit('/messaging/2');
    expect(page.texts('.run p').pop()).toBe('See you there');
  }));

  it('says when you are not connected with someone yet', play(() => {
    open('/messaging/99');
    expect(page.text).toContain('You’re not connected yet');
    page.press('See their profile');
    expect(page.address).toBe('/users/99');
  }));

  it('takes one person in the address at most', () => {
    const at = (...parts: string[]) => anyone(parts.map((path) => ({ path } as any)));
    expect(at().posParams).toEqual({});
    expect(at('2').posParams.id.path).toBe('2');
    expect(at('2', 'more')).toBeNull();
  });
});
