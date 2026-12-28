import { ChangeDetectionStrategy, Component, OnInit, ViewChild } from '@angular/core';
import { isOpen, placeOf, typeOf } from '../../jobs/job-facts';
import { Job } from '../../model/job';
import { AccountService } from '../../services/account.service';
import { JobsService } from '../../services/jobs.service';
import { RecentService } from '../../services/recent.service';
import { DialogComponent } from '../../shared/dialog/dialog.component';
import { ToastService } from '../../shared/toast/toast.service';

/** Every job you posted, with its applicants. Jobs can be closed, opened again or deleted. */
@Component({
  selector: 'app-recruiter-my-jobs',
  templateUrl: './recruiter-my-jobs.component.html',
  styleUrls: ['./recruiter-my-jobs.component.css'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class RecruiterMyJobsComponent implements OnInit {
  readonly open = isOpen;
  jobs: Job[] = null;
  failed = false;
  /** The job a change is on its way for. */
  busy: Job = null;
  /** The job someone is asked about before it is deleted. */
  leaving: Job = null;

  @ViewChild('sure') private sure: DialogComponent;

  constructor(private account: AccountService, private api: JobsService, private recent: RecentService, private toast: ToastService) {}

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.failed = false;
    this.recent.load('recruiter.jobs', this.api.getRecruiterJobs(this.account.id)).subscribe(
      (jobs) => this.jobs = jobs,
      () => this.failed = !this.jobs
    );
  }

  about(job: Job): string {
    return [placeOf(job), typeOf(job)].filter(Boolean).join(', ');
  }

  applicants({ applicants }: Job): string {
    return `${applicants} applicant${applicants === 1 ? '' : 's'}`;
  }

  turn(job: Job): void {
    const status = isOpen(job) ? 'CLOSED' : 'ACTIVE';
    this.busy = job;
    this.api.updateJob(this.account.id, job.id, { status }).subscribe(
      () => {
        this.busy = null;
        this.current(job).status = status;
        this.refreshAccount();
        this.toast.success(status === 'CLOSED' ? 'Job closed' : 'Job is open again');
      },
      () => {
        this.busy = null;
        this.toast.error('That didn’t work. Please try again.');
      }
    );
  }

  ask(job: Job): void {
    this.leaving = job;
    this.sure.open();
  }

  remove(): void {
    const job = this.leaving;
    this.busy = job;
    this.api.deleteJob(this.account.id, job.id).subscribe(
      () => {
        this.busy = null;
        // In place, because the other pages start with this list too
        const at = this.jobs.indexOf(this.current(job));
        if (at !== -1) {
          this.jobs.splice(at, 1);
        }
        this.refreshAccount();
        this.sure.close();
        this.toast.success('Job deleted');
      },
      () => {
        this.busy = null;
        this.sure.close();
        this.toast.error('This job couldn’t be deleted. You can close it instead.');
      }
    );
  }

  byId(_: number, job: Job): number {
    return job.id;
  }

  /** The same job in the list on screen, which may have been brought up to date in the meantime. */
  private current(job: Job): Job {
    return this.jobs.find((each) => each.id === job.id) || job;
  }

  /** The jobs are part of the member's own record, which the feed counts them from. */
  private refreshAccount(): void {
    this.account.refresh().subscribe({ error: () => null });
  }
}
