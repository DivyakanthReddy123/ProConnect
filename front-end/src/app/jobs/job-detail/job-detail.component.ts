import { Component, EventEmitter, Input, Output } from '@angular/core';
import { Job } from '../../model/job';
import { User } from '../../model/user';
import { AccountService } from '../../services/account.service';
import { JobsService } from '../../services/jobs.service';
import { problemWith } from '../../shared/forms';
import { ToastService } from '../../shared/toast/toast.service';
import { companyOf, factsOf, hasApplied, isMine, isOpen } from '../job-facts';

/** Everything about one job, with the button to apply. */
@Component({
  selector: 'app-job-detail',
  templateUrl: './job-detail.component.html',
  styleUrls: ['./job-detail.component.css']
})
export class JobDetailComponent {
  readonly company = companyOf;
  readonly facts = factsOf;
  /** Who may apply; the server turns recruiters away. */
  readonly jobSeeker = this.account.hasRole('PROFESSIONAL') && !this.account.hasRole('RECRUITER');
  @Input() job: Job;
  @Input() saved = false;
  @Output() save = new EventEmitter<void>();
  @Output() applied = new EventEmitter<Job>();
  @Output() back = new EventEmitter<void>();
  /** The job an application is on its way to. */
  sending: Job = null;

  constructor(private account: AccountService, private api: JobsService, private toast: ToastService) {}

  get state(): 'mine' | 'applied' | 'closed' | 'open' | 'others' {
    if (isMine(this.job, this.account.id)) {
      return 'mine';
    }
    if (hasApplied(this.job, this.account.id)) {
      return 'applied';
    }
    return !isOpen(this.job) ? 'closed' : this.jobSeeker ? 'open' : 'others';
  }

  apply(): void {
    const job = this.job;
    if (this.sending) {
      return;
    }
    this.sending = job;
    this.api.apply(job.id, this.account.id).subscribe(
      () => {
        this.sending = null;
        job.usersApplied = [...(job.usersApplied || []), { id: this.account.id } as User];
        this.applied.emit(job);
        this.toast.success(companyOf(job) ? `Application sent to ${companyOf(job)}` : 'Application sent');
      },
      (error) => {
        this.sending = null;
        this.toast.error(problemWith(error, 'Your application wasn’t sent. Please try again.'));
      }
    );
  }
}
