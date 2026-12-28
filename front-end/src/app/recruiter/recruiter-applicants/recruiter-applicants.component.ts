import { ChangeDetectionStrategy, Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { Job } from '../../model/job';
import { User } from '../../model/user';
import { AccountService } from '../../services/account.service';
import { JobsService } from '../../services/jobs.service';
import { RecentService } from '../../services/recent.service';

/** Everyone who applied for one job. */
@Component({
  selector: 'app-recruiter-applicants',
  templateUrl: './recruiter-applicants.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class RecruiterApplicantsComponent implements OnInit {
  readonly jobId = Number(this.route.snapshot.paramMap.get('jobId'));
  people: User[] = null;
  failed = false;

  constructor(public account: AccountService, private api: JobsService, private recent: RecentService, private route: ActivatedRoute) {}

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.failed = false;
    this.recent.load(`applicants.${this.jobId}`, this.api.getApplicants(this.account.id, this.jobId)).subscribe(
      (people) => this.people = people,
      () => this.failed = !this.people
    );
  }

  job(me: User): Job {
    return (me.jobsCreated || []).find((job) => job.id === this.jobId);
  }

  skills(person: User): string {
    return person.skills.map((skill) => skill.description).join(', ');
  }

  byId(_: number, person: User): number {
    return person.id;
  }
}
