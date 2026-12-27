import { Page, play, setUp, signIn } from '../../testing/page';
import { person } from '../../testing/samples';
import { TestBed } from '@angular/core/testing';
import { AuthenticationService } from '../authentication.service';
import { User } from '../model/user';
import { NavbarComponent } from './navbar.component';

describe('NavbarComponent', () => {
  let page: Page;

  const open = (address: string, more: Partial<User> = {}, ...roles: string[]) => {
    signIn(1, ...(roles.length ? roles : ['PROFESSIONAL']));
    setUp([], [NavbarComponent]);
    page = new Page(NavbarComponent).visit(address).answer('GET', '/in/1', person(1, 'Maya Rao', more));
  };
  const current = () => page.texts('[aria-current=page]');

  it('marks where you are', play(() => {
    open('/feed');
    expect(current()).toEqual(['Home']);
    page.visit('/messaging/2');
    expect(current()).toEqual(['Messages']);
    page.visit('/notifications');
    expect(current()).toEqual(['Notifications']);
    page.visit('/users/2');
    expect(current()).toEqual([]);
  }));

  it('gives recruiters and administrators their own area', play(() => {
    open('/recruiter/jobs/5/applicants', {}, 'RECRUITER');
    expect(page.texts('nav a')).toEqual(['Home', 'Network', 'Jobs', 'Messages', 'Recruiting']);
    expect(current()).toEqual(['Recruiting']);
  }));

  it('leaves out what administrators do not use', play(() => {
    open('/admin', {}, 'ADMIN');
    expect(page.texts('nav a')).toEqual(['Users']);
    expect(page.control('Notifications')).toBeUndefined();
    expect(page.find('form')).toBeNull();
  }));

  it('counts what is waiting', play(() => {
    open('/feed');
    page.answer('GET', '/in/1/unread', { messages: 1, notifications: 2 });
    expect(page.control('Messages, 1 unread')).toBeTruthy();
    expect(page.control('Notifications, 2 new')).toBeTruthy();
  }));

  it('finds out who I am once the server is back', play(() => {
    signIn(1, 'PROFESSIONAL');
    setUp([], [NavbarComponent]);
    page = new Page(NavbarComponent).visit('/feed').refuse('GET', '/in/1');
    page.answer('GET', '/in/1/unread', { messages: 0, notifications: 0 }).answer('GET', '/in/1', person(1, 'Maya Rao'));
    expect(page.control('Your account, Maya Rao')).toBeTruthy();
  }));

  it('searches jobs first, or people first on the network page', play(() => {
    open('/feed');
    page.type('Search jobs and people', 'designer');
    expect(page.texts('.find-menu button')).toEqual(['Jobs matching “designer”', 'People matching “designer”']);
    page.press('People matching “designer”');
    expect(page.address).toBe('/network?q=designer');

    page.type('Search jobs and people', 'priya');
    expect(page.texts('.find-menu button')[0]).toBe('People matching “priya”');
    page.find('form').dispatchEvent(new Event('submit'));
    page.settle();
    expect(page.address).toBe('/network?q=priya');
  }));

  it('opens the account menu and closes it with Escape', play(() => {
    open('/feed');
    const button = page.press('Your account, Maya Rao').control('Your account, Maya Rao');
    expect(button.getAttribute('aria-expanded')).toBe('true');
    expect(page.texts('.account-menu li')).toEqual(['Your profile', 'Settings', 'Sign out']);

    page.find('.account-menu').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    page.settle();
    expect(page.find('.account-menu')).toBeNull();
    expect(document.activeElement).toBe(button);
  }));

  it('signs out', play(() => {
    open('/feed');
    const logout = spyOn(TestBed.inject(AuthenticationService), 'logout');
    page.press('Your account, Maya Rao').press('Sign out');
    expect(logout).toHaveBeenCalled();
  }));
});
