import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AccountService } from '../services/account.service';

@Component({
  selector: 'app-not-found',
  template: `
    <div class="page page-narrow">
      <app-empty-state [main]="true" heading="This page isn’t here" text="The link may be old, or there’s a typo in the address.">
        <a class="btn btn-primary" [routerLink]="account.startPage">{{ account.signedIn ? 'Go to your start page' : 'Sign in' }}</a>
      </app-empty-state>
    </div>`,
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class NotFoundComponent {
  constructor(public account: AccountService) {}
}
