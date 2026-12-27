import { Location } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Params, Router } from '@angular/router';
import { Observable } from 'rxjs';
import { map, switchMap, tap } from 'rxjs/operators';
import { environment } from '../environments/environment';
import { User } from './model/user';
import { UserDetails } from './model/user-details';
import { formWith } from './shared/pictures';

const NAME = 'userDetails';

/** Who is signed in on this browser, and the ways in and out. */
@Injectable({ providedIn: 'root' })
export class AuthenticationService {
  private details = kept();

  constructor(private http: HttpClient, private router: Router, private location: Location) {}

  /** The member who is signed in, or nobody. Never turns into someone else, because signing out loads the site anew. */
  get member(): UserDetails {
    return this.details;
  }

  login(username: string, password: string): Observable<User> {
    return this.enter('/login', { username, password });
  }

  signup(user: User, photo?: File): Observable<User> {
    return formWith(photo ? [photo] : [], user).pipe(switchMap((form) => this.enter('/signup', form)));
  }

  /** Asks for an email with a link to choose a new password. */
  forgotPassword(username: string): Observable<void> {
    return this.http.post<void>(environment.apiUrl + '/forgot-password', { username });
  }

  /** The token comes from that link. Nobody stays signed in after this, so it leads to the sign-in page. */
  resetPassword(token: string, newPassword: string, passwordConfirm: string): Observable<void> {
    return this.http.post<void>(environment.apiUrl + '/reset-password', { token, newPassword, passwordConfirm }).pipe(
      tap(() => this.leave({ changed: true }))
    );
  }

  /** The server gave this member a new token, because the one before has stopped working. */
  renew(token: string): void {
    this.keep({ ...this.details, token });
  }

  logout(): void {
    this.leave({});
  }

  /** The server no longer accepts the token: it ran out, or the password was changed somewhere else. */
  ended(): void {
    this.leave({ returnUrl: this.router.url, ended: true });
  }

  /** Signing in or out in another tab counts here too, and so does a new token. */
  followOtherTabs(): void {
    const now = kept();
    if (now?.id === this.details?.id) {
      this.details = now;
    } else {
      this.startOver(this.router.url);
    }
  }

  /** Loads the site anew, so nothing of the last member stays in memory or comes back with the back button. */
  startOver(address: string): void {
    window.location.replace(this.location.prepareExternalUrl(address));
  }

  private enter(path: string, body: any): Observable<User> {
    return this.http.post<User>(environment.apiUrl + path, body, { observe: 'response' }).pipe(map((response) => {
      const user = response.body;
      this.keep({ id: user.id, token: response.headers.get('Authorization'), roles: user.roles.map((role) => role.name) });
      return user;
    }));
  }

  private keep(details: UserDetails): void {
    localStorage.setItem(NAME, JSON.stringify(details));
    this.details = details;
  }

  private leave(queryParams: Params): void {
    localStorage.removeItem(NAME);
    this.startOver(this.router.serializeUrl(this.router.createUrlTree(['/login'], { queryParams })));
  }
}

function kept(): UserDetails {
  try {
    return JSON.parse(localStorage.getItem(NAME));
  } catch {
    return null;
  }
}
