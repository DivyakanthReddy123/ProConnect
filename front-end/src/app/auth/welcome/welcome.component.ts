import { ChangeDetectionStrategy, Component } from '@angular/core';

/** The dark half of the sign-in and sign-up pages. */
@Component({
  selector: 'app-welcome',
  templateUrl: './welcome.component.html',
  styleUrls: ['./welcome.component.css'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class WelcomeComponent {}
