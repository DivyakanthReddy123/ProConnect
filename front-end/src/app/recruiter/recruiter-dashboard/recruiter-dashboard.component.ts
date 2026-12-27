import { Component, OnInit } from '@angular/core';
import { isOpen, placeOf } from '../../jobs/job-facts';
import { Job } from '../../model/job';
import { AccountService } from '../../services/account.service';
import { JobsService } from '../../services/jobs.service';
import { RecentService } from '../../services/recent.service';

const applicants = (job: Job): number => job.usersApplied.length;

/** Where recruiters start: how their jobs are doing, at a glance. */
@Component({
  selector: 'app-recruiter-dashboard',
  templateUrl: './recruiter-dashboard.component.html',
  styleUrls: ['./recruiter-dashboard.component.css']
})
export class RecruiterDashboardComponent implements OnInit {
  /** Set by the sign-up page: nobody comes "back" on their first visit. */
  readonly isNew = !!(history.state && history.state.isNew);
  readonly open = isOpen;
  readonly place = placeOf;
  readonly applicants = applicants;
  jobs: Job[] = null;
  stats: { name: string, value: number }[] = [];
  /** The newest jobs, with the most applicants any of them has. */
  latest: Job[] = [];
  most = 0;
  failed = false;

  constructor(public account: AccountService, private api: JobsService, private recent: RecentService) {}

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.failed = false;
    this.recent.load('recruiter.jobs', this.api.getRecruiterJobs(this.account.id)).subscribe(
      (jobs) => {
        this.jobs = jobs;
        this.stats = [
          { name: 'Open jobs', value: jobs.filter(isOpen).length },
          { name: 'Applicants', value: jobs.reduce((sum, job) => sum + applicants(job), 0) },
          { name: 'Jobs posted', value: jobs.length }
        ];
        this.latest = jobs.slice(0, 5);
        this.most = Math.max(1, ...this.latest.map(applicants));
      },
      () => this.failed = !this.jobs
    );
  }

  byId(_: number, job: Job): number {
    return job.id;
  }
}
