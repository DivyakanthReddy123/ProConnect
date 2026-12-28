import { ChangeDetectionStrategy, Component } from '@angular/core';
import { Router } from '@angular/router';

/** The way around the recruiting pages. */
@Component({
  selector: 'app-recruiter-tabs',
  template: `
    <nav class="page-head" aria-label="Recruiting">
      <div class="chips">
        <a *ngFor="let tab of tabs" class="chip" [routerLink]="tab.link" [attr.aria-current]="path.startsWith(tab.link) ? 'page' : null">{{ tab.name }}</a>
      </div>
      <a *ngIf="path !== '/recruiter/post-job'" class="btn btn-primary" routerLink="/recruiter/post-job"><app-icon name="plus"></app-icon>Post a job</a>
    </nav>`,
  styles: ['nav { margin-bottom: 32px; }'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class RecruiterTabsComponent {
  readonly path = this.router.url.split(/[?#]/)[0];
  readonly tabs = [
    { name: 'Dashboard', link: '/recruiter/dashboard' },
    { name: 'My jobs', link: '/recruiter/jobs' },
    { name: 'Company', link: '/recruiter/profile' }
  ];

  constructor(private router: Router) {}
}
