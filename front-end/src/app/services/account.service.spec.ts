import { HttpClientTestingModule } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { sent, signIn } from '../../testing/page';
import { asked, askedBy, link, person } from '../../testing/samples';
import { AuthenticationService } from '../authentication.service';
import { User } from '../model/user';
import { AccountService } from './account.service';

describe('AccountService', () => {
  const priya = person(2, 'Priya Nair');
  let account: AccountService;
  let me: User;

  const start = (id?: number, ...roles: string[]) => {
    signIn(id, ...roles);
    TestBed.resetTestingModule().configureTestingModule({ imports: [HttpClientTestingModule, RouterTestingModule] });
    account = TestBed.inject(AccountService);
    account.me$.subscribe((user) => me = user);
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

  it('shows a change at once', () => {
    start(1, 'PROFESSIONAL');
    load({});
    account.update({ city: 'Boston' });
    expect(me.city).toBe('Boston');
  });

  it('keeps one link with each person', () => {
    start(1, 'PROFESSIONAL');
    const omar = person(5, 'Omar Haddad');
    // Two requests with Priya, one each way, from before the server put an end to that
    load({ usersFollowing: [asked(3, priya), asked(6, omar)], userFollowedBy: [askedBy(4, priya)] });
    account.linked(link(4, priya, me, true));
    expect(me.usersFollowing.map((each) => each.id)).toEqual([6]);
    expect(me.userFollowedBy).toEqual([link(4, priya, jasmine.any(Object) as any, true)]);

    account.linked(link(9, me, person(7, 'Ana Diaz')));
    expect(me.usersFollowing.map((each) => each.id)).toEqual([6, 9]);
  });

  it('does not let an older reply undo a change', () => {
    start(1, 'PROFESSIONAL');
    load({});
    account.refresh().subscribe();
    account.linked(link(4, me, priya));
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
