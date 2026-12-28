import { ChangeDetectionStrategy, Component, OnInit } from '@angular/core';
import { NgForm } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthenticationService } from '../../authentication.service';
import { User } from '../../model/user';
import { AccountService } from '../../services/account.service';
import { focusFirstProblem, problemWith } from '../../shared/forms';

@Component({
  selector: 'app-signup',
  templateUrl: './signup.component.html',
  styleUrls: ['./signup.component.css'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class SignupComponent implements OnInit {
  readonly roles = [
    { value: 'PROFESSIONAL', name: 'A professional', about: 'Share your work and find jobs' },
    { value: 'RECRUITER', name: 'A recruiter', about: 'Post jobs and meet applicants' }
  ];
  user = new User();
  role = 'PROFESSIONAL';
  agreed = false;
  photo: File;
  loading = false;
  problem = '';

  constructor(
    private router: Router,
    private authentication: AuthenticationService,
    private account: AccountService
  ) {}

  ngOnInit(): void {
    if (this.account.signedIn) {
      this.router.navigateByUrl(this.account.startPage, { replaceUrl: true });
    }
  }

  passwordsDiffer(): boolean {
    return this.user.password !== this.user.passwordConfirm;
  }

  signup(form: NgForm, submit: Event): void {
    this.problem = '';
    if (form.invalid || this.passwordsDiffer() || this.loading) {
      focusFirstProblem(submit);
      return;
    }
    this.user.signupRole = this.role;
    this.loading = true;
    this.authentication.signup(this.user, this.photo).subscribe(
      () => this.router.navigateByUrl(this.account.startPage, { state: { isNew: true } }),
      (error) => {
        this.loading = false;
        const said = problemWith(error, 'We couldn’t create your account. Please try again in a moment.');
        this.problem = said === 'Email exists already!' ? 'There is already an account with this email. Try signing in instead.' : said;
      }
    );
  }
}
