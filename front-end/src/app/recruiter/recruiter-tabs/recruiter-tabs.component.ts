import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { AccountService } from '../../services/account.service';

/** The way around the recruiting pages. Takes people who are not signed in to the sign-in page. */
@Component({
  selector: 'app-recruiter-tabs',
  template: `
    <nav class="page-head" aria-label="Recruiting">
      <div class="chips">
        <a *ngFor="let tab of tabs" class="chip" [routerLink]="tab.link" [attr.aria-current]="path.startsWith(tab.link) ? 'page' : null">{{ tab.name }}</a>
      </div>
      <a *ngIf="path !== '/recruiter/post-job'" class="btn btn-primary" routerLink="/recruiter/post-job"><app-icon name="plus"></app-icon>Post a job</a>
    </nav>`,
  styles: ['nav { margin-bottom: 32px; }']
})
export class RecruiterTabsComponent implements OnInit {
  readonly path = this.router.url.split(/[?#]/)[0];
  readonly tabs = [
    { name: 'Dashboard', link: '/recruiter/dashboard' },
    { name: 'My jobs', link: '/recruiter/jobs' },
    { name: 'Company', link: '/recruiter/profile' }
  ];

  constructor(private account: AccountService, private router: Router) {}

  ngOnInit(): void {
    if (!this.account.signedIn) {
      this.router.navigate(['/login']);
    }
  }
}
