import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { sent, signIn } from '../testing/page';
import { person, role } from '../testing/samples';
import { AuthenticationService } from './authentication.service';

describe('AuthenticationService', () => {
  let authentication: AuthenticationService;
  let startOver: jasmine.Spy;

  const start = () => {
    TestBed.configureTestingModule({
      imports: [RouterTestingModule],
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });
    authentication = TestBed.inject(AuthenticationService);
    startOver = spyOn(authentication, 'startOver');
  };
  const onDisk = () => JSON.parse(localStorage.getItem('userDetails'));
  const inAnotherTab = (change: () => void) => {
    change();
    authentication.followOtherTabs();
  };

  it('keeps whoever signs in', () => {
    signIn();
    start();
    authentication.login('maya@example.com', 'a password').subscribe();
    sent('POST', '/login').flush(person(1, 'Maya Rao', { roles: [role('PROFESSIONAL')] }), { headers: { Authorization: 'a token' } });
    expect(onDisk()).toEqual({ id: 1, token: 'a token', roles: ['PROFESSIONAL'] });
    expect(authentication.member).toEqual(onDisk());
  });

  it('takes a new token', () => {
    signIn(1, 'PROFESSIONAL');
    start();
    authentication.renew('second token');
    expect(onDisk()).toEqual({ id: 1, token: 'second token', roles: ['PROFESSIONAL'] });
    expect(authentication.member).toEqual(onDisk());
  });

  it('starts over at the sign-in page', () => {
    signIn(1, 'PROFESSIONAL');
    start();
    authentication.logout();
    expect(onDisk()).toBeNull();
    expect(startOver).toHaveBeenCalledOnceWith('/login');
  });

  it('goes along with other tabs', () => {
    signIn(1, 'PROFESSIONAL');
    start();
    inAnotherTab(() => localStorage.setItem('userDetails', JSON.stringify({ id: 1, token: 'second token', roles: ['PROFESSIONAL'] })));
    expect(authentication.member.token).toBe('second token');
    expect(startOver).not.toHaveBeenCalled();

    inAnotherTab(() => localStorage.clear());
    expect(startOver).toHaveBeenCalledOnceWith('/');
  });

  it('counts a damaged note as nobody', () => {
    localStorage.setItem('userDetails', '{"id":');
    start();
    expect(authentication.member).toBeNull();
  });
});
