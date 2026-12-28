import { ChangeDetectionStrategy, Component } from '@angular/core';
import { NgForm } from '@angular/forms';
import { AuthenticationService } from '../../authentication.service';
import { focusFirstProblem, problemWith } from '../../shared/forms';

/** Sends a link to choose a new password. The server never says whether there is an account, so neither does the page. */
@Component({
  selector: 'app-forgot-password',
  templateUrl: './forgot-password.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class ForgotPasswordComponent {
  /** What someone had typed already when they noticed. */
  email: string = history.state?.email || '';
  sending = false;
  sentTo = '';
  problem = '';

  constructor(private authentication: AuthenticationService) {}

  send(form: NgForm, submit: Event): void {
    this.problem = '';
    if (form.invalid || this.sending) {
      focusFirstProblem(submit);
      return;
    }
    const email = this.email.trim();
    this.sending = true;
    this.authentication.forgotPassword(email).subscribe(
      () => {
        this.sending = false;
        this.sentTo = email;
      },
      (error) => {
        this.sending = false;
        this.problem = problemWith(error, 'The link wasn’t sent. Please try again in a moment.');
      }
    );
  }
}
