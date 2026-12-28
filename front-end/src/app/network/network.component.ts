import { ChangeDetectionStrategy, Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { of, Subscription } from 'rxjs';
import { catchError, distinctUntilChanged, map, switchMap, take, tap } from 'rxjs/operators';
import { Suggestion } from '../model/suggestion';
import { User } from '../model/user';
import { AccountService } from '../services/account.service';
import { NetworkService } from '../services/network.service';
import { RecentService } from '../services/recent.service';
import { connectionsOf, requestsTo } from '../shared/people';

const STEP = 10;

@Component({
  selector: 'app-network',
  templateUrl: './network.component.html',
  styleUrls: ['./network.component.css'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class NetworkComponent implements OnInit, OnDestroy {
  readonly connections = connectionsOf;
  readonly requests = requestsTo;
  typed = '';
  query = '';
  /** Null while searching. */
  results: User[] = null;
  most = STEP;
  failed = false;
  /** My own record, which my connections are in, did not arrive. */
  mineFailed = false;
  suggestions: Suggestion[] = [];

  private subscription: Subscription;

  constructor(
    public account: AccountService,
    private network: NetworkService,
    private recent: RecentService,
    private route: ActivatedRoute,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.subscription = this.route.queryParamMap.pipe(
      map((params) => (params.get('q') || '').trim()),
      distinctUntilChanged(),
      tap((query) => {
        this.typed = this.query = query;
        this.results = null;
        this.most = STEP;
        this.failed = false;
      }),
      switchMap((query) => this.find(query))
    ).subscribe((people) => this.results = people);

    this.loadMine();
    // Someone you just asked stays in the list with the words "Request sent"
    this.recent.load('suggestions', this.network.getSuggestions(this.account.id))
      .subscribe((suggestions) => this.suggestions = suggestions, () => null);
  }

  ngOnDestroy(): void {
    this.subscription.unsubscribe();
  }

  loadMine(): void {
    this.mineFailed = false;
    this.subscription.add(this.account.load().pipe(take(1)).subscribe({ error: () => this.mineFailed = true }));
  }

  search(): void {
    const q = this.typed.trim();
    this.router.navigate([], { queryParams: { q: q || null } });
  }

  again(): void {
    const query = this.query;
    this.failed = false;
    this.results = null;
    this.find(query).subscribe((people) => this.results = query === this.query ? people : this.results);
  }

  more(): void {
    this.most += STEP;
  }

  shared(count: number): string {
    return `${count} shared connection${count === 1 ? '' : 's'}`;
  }

  byId(_: number, person: User): number {
    return person.id;
  }

  byUser(_: number, suggestion: Suggestion): number {
    return suggestion.user.id;
  }

  private find(query: string) {
    // The server only takes plain words. In many scripts the vowels are marks on a letter, so those belong to them.
    const words = query.replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim();
    if (!words) {
      return of([] as User[]);
    }
    return this.network.search(this.account.id, words).pipe(
      catchError(() => {
        this.failed = true;
        return of([] as User[]);
      })
    );
  }
}
