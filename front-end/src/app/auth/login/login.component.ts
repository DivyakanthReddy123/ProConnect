import { Component, OnInit } from '@angular/core';
import { NgForm } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthenticationService } from '../../authentication.service';
import { Login } from '../../model/login';
import { AccountService } from '../../services/account.service';
import { focusFirstProblem, problemWith } from '../../shared/forms';

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html'
})
export class LoginComponent implements OnInit {
  model = new Login();
  loading = false;
  problem = '';
  private readonly sentWith = this.route.snapshot.queryParams;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private authentication: AuthenticationService,
    private account: AccountService
  ) {}

  ngOnInit(): void {
    if (this.account.signedIn) {
      this.router.navigateByUrl(this.nextPage, { replaceUrl: true });
    }
  }

  /** Why someone is here who wanted to be on another page. */
  get note(): string {
    if (this.sentWith.ended) {
      return 'You’ve been signed out. Sign in again to go on where you were.';
    }
    return this.sentWith.returnUrl ? 'Please sign in to open that page.' : '';
  }

  login(form: NgForm, submit: Event): void {
    this.problem = '';
    if (form.invalid || this.loading) {
      focusFirstProblem(submit);
      return;
    }
    this.loading = true;
    this.authentication.login(this.model.username, this.model.password).subscribe(
      () => this.router.navigateByUrl(this.nextPage),
      (error) => {
        this.loading = false;
        const said = problemWith(error, 'We couldn’t sign you in. Please try again in a moment.');
        this.problem = said === 'Bad credentials' ? 'That email and password don’t match. Please try again.' : said;
      }
    );
  }

  private get nextPage(): string {
    return this.sentWith.returnUrl || this.account.startPage;
  }
}
