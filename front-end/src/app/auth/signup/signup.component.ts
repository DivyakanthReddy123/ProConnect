import { Component, OnInit } from '@angular/core';
import { NgForm } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthenticationService } from '../../authentication.service';
import { User } from '../../model/user';
import { UserDetails } from '../../model/user-details';
import { AccountService } from '../../services/account.service';
import { focusFirstProblem, problemWith } from '../../shared/forms';
import { fitPhoto, isPhoto } from '../../shared/pictures';

@Component({
  selector: 'app-signup',
  templateUrl: './signup.component.html',
  styleUrls: ['./signup.component.css']
})
export class SignupComponent implements OnInit {
  readonly roles = [
    { value: 'PROFESSIONAL', name: 'A professional', about: 'Share your work and find jobs' },
    { value: 'RECRUITER', name: 'A recruiter', about: 'Post jobs and meet applicants' }
  ];
  user = new User();
  role = 'PROFESSIONAL';
  agreed = false;
  photo: File = null;
  photoUrl: string = null;
  photoProblem = '';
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

  async choosePhoto(input: HTMLInputElement): Promise<void> {
    const file = input.files[0];
    input.value = '';
    if (file) {
      this.photoProblem = isPhoto(file) ? '' : 'Please choose a JPEG or PNG photo';
      this.setPhoto(isPhoto(file) ? await fitPhoto(file) : null);
    }
  }

  setPhoto(file: File): void {
    if (this.photoUrl) {
      URL.revokeObjectURL(this.photoUrl);
    }
    this.photo = file;
    this.photoUrl = file ? URL.createObjectURL(file) : null;
  }

  signup(form: NgForm, submit: Event): void {
    this.problem = '';
    if (form.invalid || this.passwordsDiffer() || this.loading) {
      focusFirstProblem(submit);
      return;
    }
    this.user.signupRole = this.role;
    const data = new FormData();
    if (this.photo) {
      data.append('imageFile', this.photo, 'profilePhoto');
    }
    data.append('object', new Blob([JSON.stringify(this.user)], { type: 'application/json' }));

    this.loading = true;
    this.authentication.signup(data).subscribe(
      (response) => {
        const details = new UserDetails();
        details.id = response.body.id;
        details.token = response.headers.get('Authorization');
        details.roles = response.body.roles.map((role) => role.name);
        this.authentication.setLoggedInUser(details);
        this.router.navigateByUrl(this.account.startPage, { state: { isNew: true } });
      },
      (error) => {
        this.loading = false;
        const said = problemWith(error, 'We couldn’t create your account. Please try again in a moment.');
        this.problem = said === 'Email exists already!' ? 'There is already an account with this email. Try signing in instead.' : said;
      }
    );
  }
}
