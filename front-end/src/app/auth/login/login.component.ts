import { Component, OnInit } from '@angular/core';
import { NgForm } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthenticationService } from '../../authentication.service';
import { Login } from '../../model/login';
import { UserDetails } from '../../model/user-details';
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

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private authentication: AuthenticationService,
    private account: AccountService
  ) {}

  ngOnInit(): void {
    if (this.account.signedIn) {
      this.router.navigateByUrl(this.account.startPage, { replaceUrl: true });
    }
  }

  login(form: NgForm, submit: Event): void {
    this.problem = '';
    if (form.invalid || this.loading) {
      focusFirstProblem(submit);
      return;
    }
    this.loading = true;
    this.authentication.login(this.model.username, this.model.password).subscribe(
      (response) => {
        const details = new UserDetails();
        details.id = response.body.id;
        details.token = response.headers.get('Authorization');
        details.roles = response.body.roles.map((role) => role.name);
        this.authentication.setLoggedInUser(details);
        this.router.navigateByUrl(this.route.snapshot.queryParams.returnUrl || this.account.startPage);
      },
      (error) => {
        this.loading = false;
        const said = problemWith(error, 'We couldn’t sign you in. Please try again in a moment.');
        this.problem = said === 'Bad credentials' ? 'That email and password don’t match. Please try again.' : said;
      }
    );
  }
}
