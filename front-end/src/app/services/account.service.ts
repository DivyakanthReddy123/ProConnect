import { Injectable } from '@angular/core';
import { BehaviorSubject, defer, Observable, of } from 'rxjs';
import { filter, finalize, share, switchMap, take, tap, timeout } from 'rxjs/operators';
import { AuthenticationService } from '../authentication.service';
import { Connection } from '../model/connection';
import { User } from '../model/user';
import { UserDetails } from '../model/user-details';
import { otherIn } from '../shared/people';
import { PATIENCE } from './recent.service';
import { UserService } from './user.service';

/** The signed-in member, loaded once and shared by the menu and every page. */
@Injectable({ providedIn: 'root' })
export class AccountService {
  private readonly me = new BehaviorSubject<User>(null);
  private details: UserDetails = null;
  /** Counts the changes made here, to notice a reply that is older than one of them. */
  private changes = 0;
  /** The first request for the record, while it is on its way. */
  private first: Observable<User> = null;

  /** The member's own record; waits until it has loaded. */
  readonly me$: Observable<User> = this.me.pipe(filter((user) => !!user));

  constructor(authentication: AuthenticationService, private users: UserService) {
    authentication.getLoggedInUser().subscribe((details) => {
      this.details = details;
      if (!details) {
        this.me.next(null);
      }
    });
  }

  get id(): number {
    return this.details ? this.details.id : null;
  }

  get signedIn(): boolean {
    return !!this.details;
  }

  hasRole(role: 'ADMIN' | 'RECRUITER' | 'PROFESSIONAL'): boolean {
    return !!this.details && (this.details.roles || []).indexOf(role) !== -1;
  }

  /** The first page for this kind of member. */
  get startPage(): string {
    if (this.hasRole('ADMIN')) {
      return '/admin';
    }
    if (this.hasRole('RECRUITER')) {
      return '/recruiter/dashboard';
    }
    return this.hasRole('PROFESSIONAL') ? '/feed' : '/login';
  }

  /** The member's own record for a page that cannot do without it. Fails when it does not arrive, and asks again next time. */
  load(): Observable<User> {
    return defer(() => this.me.value ? this.me$ : this.refresh().pipe(take(1), switchMap(() => this.me$)));
  }

  refresh(): Observable<User> {
    return defer(() => {
      if (this.me.value) {
        return this.latest();
      }
      // The menu and the page both ask at the start; one request is enough
      this.first = this.first || this.latest().pipe(finalize(() => this.first = null), share());
      return this.first;
    });
  }

  /** Shows a change everywhere at once, without asking the server for the whole record again. */
  update(change: Partial<User>): void {
    if (this.me.value) {
      this.changes++;
      this.me.next({ ...this.me.value, ...change });
    }
  }

  /** Someone was asked to connect or got a yes. This is now the one link between the two. */
  linked(link: Connection): void {
    const me = this.me.value;
    if (me) {
      const person = otherIn(link, me.id).id;
      const others = (links: Connection[]) => (links || []).filter((each) => otherIn(each, me.id).id !== person);
      const sent = link.userFollowing.id === me.id;
      this.update({
        usersFollowing: [...others(me.usersFollowing), ...(sent ? [link] : [])],
        userFollowedBy: [...others(me.userFollowedBy), ...(sent ? [] : [link])]
      });
    }
  }

  /** A reply that left the server before a change was made here would undo it, so the record is asked for once more. */
  private latest(): Observable<User> {
    return defer(() => {
      const changes = this.changes;
      return this.users.getUser(String(this.id)).pipe(
        timeout(PATIENCE),
        switchMap((user) => changes === this.changes ? of(user).pipe(tap(() => this.me.next(user))) : this.latest())
      );
    });
  }
}
