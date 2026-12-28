import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { User } from '../../model/user';

/** A person in a list: photo, name and what they do. Put what can be done about them inside. */
@Component({
  selector: 'app-person',
  host: { class: 'row' },
  template: `
    <app-avatar [user]="person"></app-avatar>
    <div class="row-text">
      <strong><a *ngIf="linked; else name" class="plain-link" [routerLink]="['/users', person?.id]">{{ person | fullName }}</a><ng-template #name>{{ person | fullName }}</ng-template></strong>
      <span class="muted">{{ person | roleLine }}</span>
      <span class="muted small" *ngIf="note">{{ note }}</span>
    </div>
    <div class="row-end"><ng-content></ng-content></div>`,
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class PersonComponent {
  @Input() person: User;
  /** One more line, such as how many connections you share. */
  @Input() note = '';
  /** Whether the name opens the profile. */
  @Input() linked = true;
}
