import { ChangeDetectionStrategy, Component, OnInit } from '@angular/core';
import { NgForm } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthenticationService } from '../../authentication.service';
import { focusFirstProblem, problemWith } from '../../shared/forms';

/** Where the link in the email leads. */
@Component({
  selector: 'app-reset-password',
  templateUrl: './reset-password.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class ResetPasswordComponent implements OnInit {
  password = { next: '', again: '' };
  saving = false;
  problem = '';
  /** The link was used already, or it is too old. */
  tooLate = false;
  private readonly token: string = this.route.snapshot.queryParams.token;

  constructor(private route: ActivatedRoute, private router: Router, private authentication: AuthenticationService) {}

  ngOnInit(): void {
    if (!this.token) {
      this.router.navigateByUrl('/forgot-password', { replaceUrl: true });
    }
  }

  passwordsDiffer(): boolean {
    return this.password.next !== this.password.again;
  }

  save(form: NgForm, submit: Event): void {
    this.problem = '';
    if (form.invalid || this.passwordsDiffer() || this.saving) {
      focusFirstProblem(submit);
      return;
    }
    this.saving = true;
    this.authentication.resetPassword(this.token, this.password.next, this.password.again).subscribe({
      error: (error) => {
        this.saving = false;
        this.tooLate = error.status === 400;
        this.problem = problemWith(error, 'Your password wasn’t saved. Please try again in a moment.');
      }
    });
  }
}
