import { Component } from '@angular/core';
import { NgForm } from '@angular/forms';
import { take } from 'rxjs/operators';
import { AuthenticationService } from '../authentication.service';
import { UserDetails } from '../model/user-details';
import { AccountService } from '../services/account.service';
import { UserService } from '../services/user.service';
import { focusFirstProblem, problemWith } from '../shared/forms';
import { ToastService } from '../shared/toast/toast.service';

type Part = 'email' | 'password';

/** Change the email or the password you sign in with. Both ask for the current password first. */
@Component({
  selector: 'app-usersettings',
  templateUrl: './usersettings.component.html',
  styleUrls: ['./usersettings.component.css']
})
export class UsersettingsComponent {
  email = { address: '', password: '' };
  password = { current: '', next: '', again: '' };
  saving: Part = null;
  /** The form whose current password was wrong. */
  mistyped: Part = null;
  /** Someone else signs in with the new email. */
  taken = false;
  problem: { part: Part, text: string } = null;

  constructor(
    public account: AccountService,
    private authentication: AuthenticationService,
    private users: UserService,
    private toast: ToastService
  ) {}

  changeEmail(form: NgForm, submit: Event): void {
    if (this.cannotSave(form, submit)) {
      return;
    }
    const address = this.email.address.trim();
    this.saving = 'email';
    this.users.changeUsername({ id: this.account.id, currentPassword: this.email.password, newUsername: address }).subscribe(
      () => {
        this.account.update({ username: address });
        this.saved(form, 'Email changed');
      },
      (error) => this.fail('email', error, submit)
    );
  }

  passwordsDiffer(): boolean {
    return this.password.next !== this.password.again;
  }

  changePassword(form: NgForm, submit: Event): void {
    if (this.cannotSave(form, submit, this.passwordsDiffer())) {
      return;
    }
    this.saving = 'password';
    this.users.changePassword({
      id: this.account.id, currentPassword: this.password.current, newPassword: this.password.next, passwordConfirm: this.password.again
    }).subscribe(
      (response) => {
        // Every token from before the change has stopped working, so the server sends a new one
        const token = response.headers.get('Authorization');
        this.authentication.getLoggedInUser().pipe(take(1)).subscribe((details) => {
          this.authentication.setLoggedInUser(Object.assign(new UserDetails(), details, { token }));
        });
        this.saved(form, 'Password changed');
      },
      (error) => this.fail('password', error, submit)
    );
  }

  private cannotSave(form: NgForm, submit: Event, alsoWrong = false): boolean {
    this.problem = null;
    this.mistyped = null;
    this.taken = false;
    if (form.invalid || alsoWrong) {
      focusFirstProblem(submit);
    }
    return form.invalid || alsoWrong || !!this.saving;
  }

  private saved(form: NgForm, message: string): void {
    this.saving = null;
    form.resetForm();
    this.toast.success(message);
  }

  private fail(part: Part, error: any, submit: Event): void {
    this.saving = null;
    const text = problemWith(error, 'This wasn’t saved. Please try again.');
    if (text === 'Wrong password!') {
      this.mistyped = part;
    } else if (text === 'Email exists already!') {
      this.taken = true;
    } else {
      this.problem = { part, text };
      return;
    }
    focusFirstProblem(submit);
  }
}
