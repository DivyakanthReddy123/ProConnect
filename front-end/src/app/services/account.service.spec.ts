import { HttpClientTestingModule } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { sent, signIn } from '../../testing/page';
import { asked, askedBy, chat, message, person } from '../../testing/samples';
import { AuthenticationService } from '../authentication.service';
import { Notification } from '../model/notification';
import { User } from '../model/user';
import { AccountService, Unread } from './account.service';

describe('AccountService', () => {
  const priya = person(2, 'Priya Nair');
  const note = (id: number, more: Partial<Notification> = {}) => ({ id, type: 'INTEREST', ...more } as Notification);
  let account: AccountService;
  let unread: Unread;
  let me: User;

  const start = (id?: number, ...roles: string[]) => {
    signIn(id, ...roles);
    TestBed.resetTestingModule().configureTestingModule({ imports: [HttpClientTestingModule, RouterTestingModule] });
    account = TestBed.inject(AccountService);
    account.me$.subscribe((user) => me = user);
    account.unread$.subscribe((counts) => unread = counts);
  };

  const load = (more: Partial<User>) => {
    account.refresh().subscribe();
    sent('GET', '/in/1').flush(person(1, 'Maya Rao', more));
  };

  it('starts every kind of member on their own page', () => {
    const startPage = (...roles: string[]) => {
      start(1, ...roles);
      return account.startPage;
    };
    expect(startPage('PROFESSIONAL')).toBe('/feed');
    expect(startPage('RECRUITER', 'PROFESSIONAL')).toBe('/recruiter/dashboard');
    expect(startPage('ADMIN')).toBe('/admin');
    start();
    expect([account.signedIn, account.id, account.startPage]).toEqual([false, null, '/login']);
  });

  it('counts the alerts and conversations nobody has looked at', () => {
    start(1, 'PROFESSIONAL');
    load({
      notifications: [note(5), note(6), note(7, { isShown: true }), note(8, { type: 'CONNECTION_REQUEST', connection_request: askedBy(3, priya, true) })],
      chats: [chat(1, [], [message(10, 'Hello', priya)]), chat(2, [], [message(11, 'Hi', priya), message(12, 'Hello', person(1, 'Maya Rao'))])]
    });
    expect(unread).toEqual({ notifications: 2, messages: 1 });
  });

  it('remembers what was seen on this device, for this member', () => {
    const [notes, talk] = [[note(5), note(6)], chat(1, [], [message(10, 'Hello', priya)])];
    start(1, 'PROFESSIONAL');
    load({ notifications: notes, chats: [talk] });
    expect(account.hasUnread(talk)).toBeTrue();

    account.sawNotifications(notes);
    account.sawChat(talk);
    expect(unread).toEqual({ notifications: 0, messages: 0 });
    expect(account.lastNotificationSeen).toBe(6);
    expect(account.hasUnread(talk)).toBeFalse();
    expect(localStorage.getItem('proconnect.seen.1')).toBe('{"notification":6,"messages":{"1":10}}');
    expect(localStorage.getItem('proconnect.seen.2')).toBeNull();
  });

  it('shows a change at once and loads the record again after a request is accepted', () => {
    start(1, 'PROFESSIONAL');
    load({ userFollowedBy: [askedBy(3, priya)] });
    account.update({ city: 'Boston' });
    expect(me.city).toBe('Boston');

    account.accepted(3);
    expect(me.userFollowedBy[0].isAccepted).toBeTrue();
    sent('GET', '/in/1').flush(person(1, 'Maya Rao', { chats: [chat(9, [priya], [])] }));
    expect(me.chats.length).toBe(1);
  });

  it('does not let an older reply undo a change', () => {
    start(1, 'PROFESSIONAL');
    load({});
    account.refresh().subscribe();
    account.asked(priya);
    sent('GET', '/in/1').flush(person(1, 'Maya Rao'));
    expect(me.usersFollowing.length).toBe(1);
    sent('GET', '/in/1').flush(person(1, 'Maya Rao', { city: 'Boston', usersFollowing: [asked(4, priya)] }));
    expect([me.city, me.usersFollowing[0].id]).toEqual(['Boston', 4]);
  });

  it('asks once for everyone who waits for the record, and again after a failure', () => {
    start(1, 'PROFESSIONAL');
    const seen: string[] = [];
    account.refresh().subscribe({ error: () => seen.push('menu') });
    account.load().subscribe({ error: () => seen.push('page') });
    sent('GET', '/in/1').flush(null, { status: 500, statusText: 'No' });
    expect(seen).toEqual(['menu', 'page']);

    account.load().subscribe((user) => seen.push(user.name));
    sent('GET', '/in/1').flush(person(1, 'Maya Rao'));
    account.load().subscribe((user) => seen.push(user.name)).unsubscribe();
    expect(seen.slice(2)).toEqual(['Maya', 'Maya']);
  });

  it('forgets the member when they sign out', () => {
    start(1, 'PROFESSIONAL');
    load({});
    TestBed.inject(AuthenticationService).setLoggedInUser(null);
    expect(account.signedIn).toBeFalse();

    let seen: User = null;
    account.me$.subscribe((user) => seen = user);
    expect(seen).toBeNull();
  });
});
