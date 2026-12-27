import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, Subscription } from 'rxjs';
import { startWith } from 'rxjs/operators';
import { environment } from '../../environments/environment';
import { AuthenticationService } from '../authentication.service';
import { whileVisible } from '../shared/while-visible';
import { AccountService } from './account.service';

export interface Unread {
  /** Conversations with something new in them. */
  messages: number;
  notifications: number;
}

const NOTHING: Unread = { messages: 0, notifications: 0 };
const OFTEN = 30 * 1000;

/** The numbers in the menu. */
@Injectable({ providedIn: 'root' })
export class UnreadService {
  private readonly latest = new BehaviorSubject<Unread>(NOTHING);
  readonly counts$: Observable<Unread> = this.latest.asObservable();

  constructor(private http: HttpClient, private account: AccountService, authentication: AuthenticationService) {
    // The next person to sign in starts from nothing
    authentication.getLoggedInUser().subscribe(() => this.latest.next(NOTHING));
  }

  /** Keeps the numbers up to date until it is stopped. */
  watch(): Subscription {
    return whileVisible(OFTEN).pipe(startWith(null as unknown)).subscribe(() => this.check());
  }

  check(): void {
    if (this.account.signedIn) {
      this.http.get<Unread>(`${environment.apiUrl}/in/${this.account.id}/unread`)
        .subscribe((counts) => this.latest.next(counts), () => null);
    }
  }
}
