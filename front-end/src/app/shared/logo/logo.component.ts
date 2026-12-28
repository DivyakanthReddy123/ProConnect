import { ChangeDetectionStrategy, Component } from '@angular/core';

/** The ProConnect mark: two rings that hold on to each other. */
@Component({
  selector: 'app-logo',
  template: `
    <svg width="30" height="30" viewBox="0 0 30 30" fill="none" stroke="currentColor" stroke-width="4" aria-hidden="true" focusable="false">
      <circle cx="11" cy="11" r="8"></circle><circle cx="19" cy="19" r="8"></circle>
    </svg>`,
  styles: [':host { display: inline-flex; flex: none; color: var(--gold); }'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: false
})
export class LogoComponent {}
