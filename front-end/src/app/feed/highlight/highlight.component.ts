import { ChangeDetectionStrategy, Component } from '@angular/core';
import { map } from 'rxjs/operators';
import { User } from '../../model/user';
import { AccountService } from '../../services/account.service';
import { companyOf, isOpen } from '../../jobs/job-facts';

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
  styleUrls: ['./highlight.component.css'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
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
  const sent = me.lastApplication;
  if (sent) {
    return {
      heading: sent.title,
      text: companyOf(sent) ? `Your application to ${companyOf(sent)}` : 'Your application',
      steps: [{ name: 'Sent', reached: true }, { name: isOpen(sent) ? 'Job still open' : 'Job closed', reached: isOpen(sent) }],
      action: 'See the job', link: '/jobs', query: { job: sent.id }
    };
  }
  const job = me.newestJob;
  if (job) {
    return {
      heading: job.title, text: job.companyName ? `New at ${job.companyName}` : 'New on ProConnect',
      action: 'See the job', link: '/jobs', query: { job: job.id }
    };
  }
  return { heading: 'Find your next role', text: 'See who is hiring right now.', action: 'See open jobs', link: '/jobs' };
}
