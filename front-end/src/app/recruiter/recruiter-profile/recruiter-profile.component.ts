import { ChangeDetectionStrategy, Component, OnInit } from '@angular/core';
import { take } from 'rxjs/operators';
import { AccountService } from '../../services/account.service';
import { UserService } from '../../services/user.service';
import { problemWith } from '../../shared/forms';
import { ToastService } from '../../shared/toast/toast.service';

/** The company details people see on a recruiter's profile and jobs. */
@Component({
  selector: 'app-recruiter-profile',
  templateUrl: './recruiter-profile.component.html',
  styleUrls: ['./recruiter-profile.component.css'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class RecruiterProfileComponent implements OnInit {
  readonly longest = 255;
  /** For recruiters the server keeps the company page under "twitter" and the industry under "github". */
  details = { currentJob: '', currentCompany: '', city: '', website: '', twitter: '', github: '' };
  ready = false;
  failed = false;
  saving = false;
  problem = '';

  constructor(public account: AccountService, private users: UserService, private toast: ToastService) {}

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.failed = false;
    this.account.load().pipe(take(1)).subscribe((me) => {
      Object.keys(this.details).forEach((name) => this.details[name] = me[name] || '');
      this.ready = true;
    }, () => this.failed = true);
  }

  save(): void {
    if (this.saving) {
      return;
    }
    const details = { ...this.details };
    this.problem = '';
    this.saving = true;
    this.users.editUserJob({ id: this.account.id, ...details }).subscribe(
      () => {
        this.saving = false;
        this.account.update(details);
        this.toast.success('Company profile saved');
      },
      (error) => {
        this.saving = false;
        this.problem = problemWith(error, 'This wasn’t saved. Please try again.');
      }
    );
  }
}
