import { Injectable } from '@angular/core';
import { concat, EMPTY, Observable, of } from 'rxjs';
import { tap, timeout } from 'rxjs/operators';
import { AuthenticationService } from '../authentication.service';

/** After this long a page offers "Try again" instead of waiting on. */
export const PATIENCE = 20 * 1000;

/** Shows a list as it was last time at once, then brings it up to date, so moving between pages feels instant. */
@Injectable({ providedIn: 'root' })
export class RecentService {
  private readonly kept = new Map<string, any>();
  private signedIn = false;

  constructor(authentication: AuthenticationService) {
    authentication.getLoggedInUser().subscribe((details) => {
      this.signedIn = !!details;
      // The next person to sign in starts with nothing
      this.kept.clear();
    });
  }

  load<T>(name: string, latest: Observable<T>): Observable<T> {
    if (!this.signedIn) {
      return EMPTY;
    }
    const fresh = latest.pipe(timeout(PATIENCE), tap((value) => this.kept.set(name, value)));
    return this.kept.has(name) ? concat(of(this.kept.get(name) as T), fresh) : fresh;
  }
}
