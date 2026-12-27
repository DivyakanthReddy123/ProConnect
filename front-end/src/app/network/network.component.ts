import { Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { combineLatest, of, Subscription } from 'rxjs';
import { catchError, distinctUntilChanged, map, switchMap, take, tap } from 'rxjs/operators';
import { User } from '../model/user';
import { AccountService } from '../services/account.service';
import { NetworkService } from '../services/network.service';
import { RecentService } from '../services/recent.service';
import { connectionsOf, matchPeople, peopleToMeet, requestsTo, Suggestion } from '../shared/people';

const STEP = 10;

@Component({
  selector: 'app-network',
  templateUrl: './network.component.html',
  styleUrls: ['./network.component.css']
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

    // My own record as it was when the page opened: someone you just asked stays in the list
    combineLatest([this.account.me$.pipe(take(1)), this.recent.load('network', this.network.getNetwork(this.account.id))])
      .subscribe(([me, network]) => this.suggestions = peopleToMeet(me, network).slice(0, 8), () => null);
  }

  ngOnDestroy(): void {
    this.subscription.unsubscribe();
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
    // The server only takes plain words
    const words = query.replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
    if (!words) {
      return of([] as User[]);
    }
    return this.network.search(this.account.id, words).pipe(
      // It sends back nearly everyone, so the matching happens here
      map((people) => matchPeople(people.filter((person) => person.id !== this.account.id), words)),
      catchError(() => {
        this.failed = true;
        return of([] as User[]);
      })
    );
  }
}
