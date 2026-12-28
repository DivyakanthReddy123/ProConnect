import { ChangeDetectionStrategy, Component, OnInit } from '@angular/core';
import { Suggestion } from '../../model/suggestion';
import { AccountService } from '../../services/account.service';
import { NetworkService } from '../../services/network.service';
import { RecentService } from '../../services/recent.service';

/** People the member's connections know. */
@Component({
  selector: 'app-suggestions',
  template: `
    <section class="rise" *ngIf="people">
      <h2>Grow your network</h2>
      <ul *ngIf="people.length; else nobody">
        <li *ngFor="let suggestion of people; trackBy: byUser">
          <app-avatar [user]="suggestion.user" [size]="44"></app-avatar>
          <span class="row-text">
            <strong><a class="plain-link" [routerLink]="['/users', suggestion.user.id]">{{ suggestion.user | fullName }}</a></strong>
            <span class="muted">{{ suggestion.user | roleLine }}</span>
          </span>
          <app-connect [person]="suggestion.user" [compact]="true"></app-connect>
        </li>
      </ul>
      <ng-template #nobody><p class="muted">Connect with people you know, and we’ll suggest more from there.</p></ng-template>
      <a class="all" routerLink="/network">Find people</a>
    </section>`,
  styles: [`
    h2 { margin-bottom: 4px; font-size: 18px; }
    li { display: flex; align-items: center; gap: 12px; padding: 12px 0; }
    .row-text, .row-text strong { font-size: 15px; }
    .row-text .muted { font-size: 14px; }
    .all { display: inline-block; padding: 10px 0; }
  `],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class SuggestionsComponent implements OnInit {
  people: Suggestion[] = null;

  constructor(private account: AccountService, private network: NetworkService, private recent: RecentService) {}

  ngOnInit(): void {
    // Someone you just asked stays in the list with a check mark
    this.recent.load('suggestions', this.network.getSuggestions(this.account.id))
      .subscribe((people) => this.people = people.slice(0, 3), () => this.people = this.people || []);
  }

  byUser(_: number, suggestion: Suggestion): number {
    return suggestion.user.id;
  }
}
