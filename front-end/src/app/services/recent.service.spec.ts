import { HttpClientTestingModule } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { NEVER, of, Subject } from 'rxjs';
import { play, signIn } from '../../testing/page';
import { tick } from '@angular/core/testing';
import { AuthenticationService } from '../authentication.service';
import { UserDetails } from '../model/user-details';
import { RecentService } from './recent.service';

describe('RecentService', () => {
  let recent: RecentService;
  let shown: string[];
  const show = (list: string) => shown.push(list);

  beforeEach(() => {
    signIn(1, 'PROFESSIONAL');
    TestBed.configureTestingModule({ imports: [HttpClientTestingModule, RouterTestingModule] });
    recent = TestBed.inject(RecentService);
    shown = [];
  });

  it('shows a list as it was last time, then brings it up to date', () => {
    recent.load('jobs', of('one job')).subscribe(show);
    expect(shown).toEqual(['one job']);

    const server = new Subject<string>();
    recent.load('jobs', server).subscribe(show);
    expect(shown).toEqual(['one job', 'one job']);
    server.next('two jobs');
    expect(shown).toEqual(['one job', 'one job', 'two jobs']);
  });

  it('keeps nothing for the next member', () => {
    recent.load('jobs', of('one job')).subscribe();
    TestBed.inject(AuthenticationService).setLoggedInUser({ id: 2, token: 'token', roles: ['PROFESSIONAL'] } as UserDetails);
    recent.load('jobs', NEVER).subscribe(show).unsubscribe();
    expect(shown).toEqual([]);
  });

  it('asks for nothing when nobody is signed in', () => {
    TestBed.inject(AuthenticationService).setLoggedInUser(null);
    recent.load('jobs', of('one job')).subscribe(show);
    expect(shown).toEqual([]);
  });

  it('gives up after 20 seconds, so a page can offer to try again', play(() => {
    let failed = false;
    recent.load('jobs', NEVER).subscribe({ error: () => failed = true });
    tick(19000);
    expect(failed).toBeFalse();
    tick(1000);
    expect(failed).toBeTrue();
  }));
});
