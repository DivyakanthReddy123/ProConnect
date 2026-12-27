import { TestBed, tick } from '@angular/core/testing';
import { nothingElseSent, play, sent, setUp, signIn } from '../../testing/page';
import { AuthenticationService } from '../authentication.service';
import { Unread, UnreadService } from './unread.service';

describe('UnreadService', () => {
  let service: UnreadService;
  let counts: Unread;

  beforeEach(() => {
    signIn(1, 'PROFESSIONAL');
    setUp([], []);
    service = TestBed.inject(UnreadService);
    service.counts$.subscribe((latest) => counts = latest);
  });

  it('asks right away and then every half minute, until it is stopped', play(() => {
    const watching = service.watch();
    sent('GET', '/in/1/unread').flush({ messages: 1, notifications: 2 });
    expect(counts).toEqual({ messages: 1, notifications: 2 });

    tick(30 * 1000);
    sent('GET', '/in/1/unread').flush(null, { status: 500, statusText: 'No' });
    expect(counts).toEqual({ messages: 1, notifications: 2 });

    watching.unsubscribe();
    tick(60 * 1000);
    nothingElseSent();
  }));

  it('waits while the page is out of sight and asks once it is back', play(() => {
    const visibility = spyOnProperty(document, 'visibilityState').and.returnValue('hidden');
    service.watch();
    sent('GET', '/in/1/unread');
    tick(90 * 1000);
    nothingElseSent();

    visibility.and.returnValue('visible');
    document.dispatchEvent(new Event('visibilitychange'));
    expect(sent('GET', '/in/1/unread')).toBeTruthy();
  }));

  it('starts from nothing for the next person', () => {
    service.check();
    sent('GET', '/in/1/unread').flush({ messages: 1, notifications: 2 });
    TestBed.inject(AuthenticationService).setLoggedInUser(null);
    expect(counts).toEqual({ messages: 0, notifications: 0 });
    service.check();
    nothingElseSent();
  });
});
