import { HTTP_INTERCEPTORS, HttpClient, provideHttpClient, withInterceptorsFromDi } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { environment } from '../../environments/environment';
import { sent, signIn } from '../../testing/page';
import { AuthenticationService } from '../authentication.service';
import { SessionInterceptor } from './session.interceptor';

describe('SessionInterceptor', () => {
  let authentication: AuthenticationService;
  let startOver: jasmine.Spy;
  let problems: number[];

  const start = () => {
    TestBed.configureTestingModule({
      imports: [RouterTestingModule],
      providers: [
        provideHttpClient(withInterceptorsFromDi()),
        provideHttpClientTesting(),
        { provide: HTTP_INTERCEPTORS, useClass: SessionInterceptor, multi: true }
      ]
    });
    authentication = TestBed.inject(AuthenticationService);
    startOver = spyOn(authentication, 'startOver');
    problems = [];
  };
  const ask = (address: string) => TestBed.inject(HttpClient).get(address).subscribe(() => null, (problem) => problems.push(problem.status));
  const tokenFor = (address: string) => {
    ask(address);
    return TestBed.inject(HttpTestingController).expectOne(address).request.headers.get('Authorization');
  };
  const refuse = (path: string, status: number) => sent('GET', path).flush({ message: 'No' }, { status, statusText: 'No' });

  it('shows the token to our own server only', () => {
    signIn(1, 'PROFESSIONAL');
    start();
    expect(tokenFor(`${environment.apiUrl}/in/1`)).toBe('first token');
    expect(tokenFor('https://example.com/in/1')).toBeNull();
  });

  it('starts over at the sign-in page when the session has ended', () => {
    signIn(1, 'PROFESSIONAL');
    start();
    ask(`${environment.apiUrl}/in/1/jobs`);
    refuse('/in/1/jobs', 401);
    expect(startOver).toHaveBeenCalledOnceWith('/login?returnUrl=%2F&ended=true');
    expect(localStorage.getItem('userDetails')).toBeNull();
    expect(problems).toEqual([]);
  });

  it('stays signed in when something is not allowed', () => {
    signIn(1, 'PROFESSIONAL');
    start();
    ask(`${environment.apiUrl}/admin/users`);
    refuse('/admin/users', 403);
    expect(problems).toEqual([403]);
    expect(startOver).not.toHaveBeenCalled();
  });

  it('does not mind an answer to a token that has been replaced since', () => {
    signIn(1, 'PROFESSIONAL');
    start();
    ask(`${environment.apiUrl}/in/1/unread`);
    authentication.renew('second token');
    refuse('/in/1/unread', 401);
    expect(problems).toEqual([401]);
    expect(startOver).not.toHaveBeenCalled();
  });

  it('leaves a wrong password to the sign-in page', () => {
    signIn();
    start();
    ask(`${environment.apiUrl}/login`);
    refuse('/login', 401);
    expect(problems).toEqual([401]);
    expect(startOver).not.toHaveBeenCalled();
  });
});
