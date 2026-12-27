import { Component } from '@angular/core';
import { map } from 'rxjs/operators';
import { Job } from '../../model/job';
import { User } from '../../model/user';
import { AccountService } from '../../services/account.service';
import { lastApplication } from '../../jobs/kept-jobs';
import { isOpen } from '../../jobs/job-facts';

interface Highlight {
  heading: string;
  text: string;
  steps?: { name: string; reached: boolean }[];
  action: string;
  link: string;
  query?: { job: number };
}

/** The dark card beside the feed: the one thing about work worth a look today. */
@Component({
  selector: 'app-highlight',
  templateUrl: './highlight.component.html',
  styleUrls: ['./highlight.component.css']
})
export class HighlightComponent {
  readonly card$ = this.account.me$.pipe(map((me) => this.account.hasRole('RECRUITER') ? forRecruiter(me) : forProfessional(me)));

  constructor(private account: AccountService) {}
}

function forRecruiter(me: User): Highlight {
  const open = (me.jobsCreated || []).filter(isOpen).length;
  return open
    ? { heading: open === 1 ? '1 open job' : `${open} open jobs`, text: 'See who applied and keep your posts up to date.', action: 'Go to my jobs', link: '/recruiter/jobs' }
    : { heading: 'Looking for someone?', text: 'Every professional on ProConnect hears about a new job.', action: 'Post a job', link: '/recruiter/post-job' };
}

function forProfessional(me: User): Highlight {
  const sent = lastApplication(me.id);
  if (sent) {
    return {
      heading: sent.title,
      text: sent.company ? `Your application to ${sent.company}` : 'Your application',
      steps: [{ name: 'Sent', reached: true }, { name: sent.open ? 'Job still open' : 'Job closed', reached: sent.open }],
      action: 'See the job', link: '/jobs', query: { job: sent.id }
    };
  }
  const job = newestJobAlert(me);
  if (job) {
    return {
      heading: job.title, text: job.companyName ? `New at ${job.companyName}` : 'New on ProConnect',
      action: 'See the job', link: '/jobs', query: { job: job.id }
    };
  }
  return { heading: 'Find your next role', text: 'See who is hiring right now.', action: 'See open jobs', link: '/jobs' };
}

function newestJobAlert(me: User): Job {
  const alerts = (me.notifications || []).filter((note) => note.type === 'JOB_POST' && note.new_job && isOpen(note.new_job));
  return alerts.length ? alerts.sort((a, b) => b.id - a.id)[0].new_job : null;
}
