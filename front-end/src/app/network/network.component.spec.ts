import { nothingElseSent, Page, play, setUp, signIn, toast } from '../../testing/page';
import { asked, askedBy, person } from '../../testing/samples';
import { NetworkComponent } from './network.component';

describe('NetworkComponent', () => {
  const [priya, tomas, grace] = [person(2, 'Priya Nair'), person(3, 'Tomas Berg'), person(4, 'Grace Kim')];
  const me = person(1, 'Maya Rao', { usersFollowing: [asked(9, priya, true)], userFollowedBy: [askedBy(10, grace)] });
  let page: Page;

  const open = (address: string) => {
    signIn(1, 'PROFESSIONAL');
    setUp([{ path: 'network', component: NetworkComponent }], [NetworkComponent]);
    page = new Page().visit(address);
  };
  const people = () => page.texts('app-person strong');

  it('shows who is waiting for an answer, then who I know, then who I may know', play(() => {
    open('/network');
    page.load(me).answer('GET', '/in/1/network', [{ ...priya, usersFollowing: [asked(8, tomas, true)] }]);
    expect(page.texts('h2')).toEqual(['1 person wants to connect', 'People you may know']);
    expect(people()).toEqual(['Grace Kim', 'Priya Nair', 'Tomas Berg']);
    expect(page.text).toContain('1 shared connection');
  }));

  it('accepts a request', play(() => {
    open('/network');
    page.load(me).press('Accept the request from Grace Kim').answer('PUT', '/in/1/notifications/10/accept-connection', null);
    expect(toast()).toBe('You and Grace are now connected');
    expect(page.text).toContain('2 connections');
    expect(page.control('Message Grace Kim')).toBeTruthy();
  }));

  it('asks someone to connect', play(() => {
    open('/network');
    page.load(me).answer('GET', '/in/1/network', [{ ...priya, usersFollowing: [asked(8, tomas, true)] }]);
    page.press('Connect with Tomas Berg').answer('PUT', '/in/1/new-connection/3', null);
    expect(toast()).toBe('Request sent to Tomas');
    expect(page.text).toContain('Request sent');
  }));

  it('asks two people at once', play(() => {
    open('/network');
    page.load(me).answer('GET', '/in/1/network', [{ ...priya, usersFollowing: [asked(8, tomas, true), asked(7, person(5, 'Ben Lee'), true)] }]);
    page.press('Connect with Tomas Berg').press('Connect with Ben Lee');
    page.answer('PUT', '/in/1/new-connection/3', null).answer('PUT', '/in/1/new-connection/5', null);
    expect(page.control('Connect with Tomas Berg')).toBeUndefined();
    expect(page.control('Connect with Ben Lee')).toBeUndefined();
  }));

  it('brings the suggestions up to date on the next visit', play(() => {
    open('/network');
    page.load(me).answer('GET', '/in/1/network', [{ ...priya, usersFollowing: [asked(8, tomas, true)] }]);
    page.visit('/elsewhere').visit('/network');
    expect(page.control('Connect with Tomas Berg')).toBeTruthy();
    page.answer('GET', '/in/1/network', [{ ...priya, usersFollowing: [asked(7, person(5, 'Ben Lee'), true)] }]);
    expect(page.control('Connect with Ben Lee')).toBeTruthy();
    expect(page.control('Connect with Tomas Berg')).toBeUndefined();
  }));

  it('searches, and leaves me out', play(() => {
    open('/network');
    page.load(me).type('Search people by name, work or city', ' Ma ').press('Search people');
    expect(page.address).toBe('/network?q=Ma');
    page.answer('GET', '/in/1/search/Ma', [me, priya, person(5, 'Marcus Webb')]);
    expect(page.find('h1').textContent).toBe('People matching “Ma”');
    expect(people()).toEqual(['Marcus Webb']);
  }));

  it('says when nobody matches or the search didn’t work', play(() => {
    open('/network?q=zzz');
    page.refuse('GET', '/in/1/search/zzz');
    expect(page.text).toContain('The search didn’t work');
    page.press('Try again').answer('GET', '/in/1/search/zzz', []);
    expect(page.text).toContain('Nobody matches “zzz”');
    page.press('Search jobs instead');
    expect(page.address).toBe('/jobs?q=zzz');
  }));

  it('does not bother the server with a search without words', play(() => {
    open('/network');
    page.answer('GET', '/in/1/network', []).visit('/network?q=%3F%21');
    expect(page.text).toContain('Nobody matches');
    nothingElseSent();
  }));
});
