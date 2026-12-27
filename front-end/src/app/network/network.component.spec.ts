import { nothingElseSent, Page, play, setUp, signIn, toast } from '../../testing/page';
import { asked, askedBy, link, person } from '../../testing/samples';
import { NetworkComponent } from './network.component';

describe('NetworkComponent', () => {
  const [priya, tomas, grace, ben] = [person(2, 'Priya Nair'), person(3, 'Tomas Berg'), person(4, 'Grace Kim'), person(5, 'Ben Lee')];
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
    page.load(me).answer('GET', '/in/1/network/suggestions', [{ user: tomas, shared: 1 }]);
    expect(page.texts('h2')).toEqual(['1 person wants to connect', 'People you may know']);
    expect(people()).toEqual(['Grace Kim', 'Priya Nair', 'Tomas Berg']);
    expect(page.text).toContain('1 shared connection');
  }));

  it('accepts a request', play(() => {
    open('/network');
    page.load(me).press('Accept the request from Grace Kim').answer('PUT', '/in/1/notifications/10/accept-connection', link(10, grace, me, true));
    expect(toast()).toBe('You and Grace are now connected');
    expect(page.text).toContain('2 connections');
    expect(page.control('Message Grace Kim')).toBeTruthy();
  }));

  it('asks someone to connect', play(() => {
    open('/network');
    page.load(me).answer('GET', '/in/1/network/suggestions', [{ user: tomas, shared: 1 }]);
    page.press('Connect with Tomas Berg').answer('PUT', '/in/1/new-connection/3', link(11, me, tomas));
    expect(toast()).toBe('Request sent to Tomas');
    expect(page.text).toContain('Request sent');
  }));

  it('asks two people at once', play(() => {
    open('/network');
    page.load(me).answer('GET', '/in/1/network/suggestions', [{ user: tomas, shared: 1 }, { user: ben, shared: 1 }]);
    page.press('Connect with Tomas Berg').press('Connect with Ben Lee');
    page.answer('PUT', '/in/1/new-connection/3', link(11, me, tomas)).answer('PUT', '/in/1/new-connection/5', link(12, me, ben));
    expect(page.control('Connect with Tomas Berg')).toBeUndefined();
    expect(page.control('Connect with Ben Lee')).toBeUndefined();
  }));

  it('brings the suggestions up to date on the next visit', play(() => {
    open('/network');
    page.load(me).answer('GET', '/in/1/network/suggestions', [{ user: tomas, shared: 1 }]);
    page.visit('/elsewhere').visit('/network');
    expect(page.control('Connect with Tomas Berg')).toBeTruthy();
    page.answer('GET', '/in/1/network/suggestions', [{ user: ben, shared: 2 }]);
    expect(page.control('Connect with Ben Lee')).toBeTruthy();
    expect(page.control('Connect with Tomas Berg')).toBeUndefined();
  }));

  it('is connected at once with someone who asked first in the meantime', play(() => {
    open('/network');
    page.load(me).answer('GET', '/in/1/network/suggestions', [{ user: tomas, shared: 1 }]);
    page.press('Connect with Tomas Berg').answer('PUT', '/in/1/new-connection/3', link(11, tomas, me, true));
    expect(toast()).toBe('You and Tomas are now connected');
    expect(page.text).toContain('2 connections');
  }));

  it('searches for people', play(() => {
    open('/network');
    page.load(me).type('Search people by name, work or city', ' Ma ').press('Search people');
    expect(page.address).toBe('/network?q=Ma');
    page.answer('GET', '/in/1/search/Ma', [person(5, 'Marcus Webb')]);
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

  it('finds names with marks on their letters', play(() => {
    open('/network?q=' + encodeURIComponent('प्रिया!'));
    page.answer('GET', '/in/1/search/' + encodeURIComponent('प्रिया'), [person(6, 'प्रिया नायर')]);
    expect(people()).toEqual(['प्रिया नायर']);
  }));

  it('says when my network didn’t load', play(() => {
    open('/network');
    page.refuse('GET', '/in/1');
    expect(page.text).toContain('Your network didn’t load');
    page.press('Try again').answer('GET', '/in/1', me);
    expect(people()).toEqual(['Grace Kim', 'Priya Nair']);
  }));

  it('does not bother the server with a search without words', play(() => {
    open('/network');
    page.load(me).answer('GET', '/in/1/network/suggestions', []).visit('/network?q=%3F%21');
    expect(page.text).toContain('Nobody matches');
    nothingElseSent();
  }));
});
