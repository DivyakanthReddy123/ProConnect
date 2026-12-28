import { ChangeDetectionStrategy, Component, OnInit } from '@angular/core';
import { NgForm } from '@angular/forms';
import { Router } from '@angular/router';
import { take } from 'rxjs/operators';
import { Job } from '../../model/job';
import { AccountService } from '../../services/account.service';
import { JobsService } from '../../services/jobs.service';
import { focusFirstProblem, problemWith } from '../../shared/forms';
import { ToastService } from '../../shared/toast/toast.service';

@Component({
  selector: 'app-recruiter-post-job',
  templateUrl: './recruiter-post-job.component.html',
  styleUrls: ['./recruiter-post-job.component.css'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class RecruiterPostJobComponent implements OnInit {
  readonly types = ['Full-time', 'Internship', 'Part-time', 'Contract'];
  readonly modes = ['Remote', 'Hybrid', 'Onsite'];
  /** The most the server keeps in one line, in the list of skills and in the description. */
  readonly longest = { line: 255, skills: 1000, description: 1500 };
  job: Partial<Job> = { jobType: 'Full-time', workMode: 'Hybrid', status: 'ACTIVE', description: '' };
  sending = false;
  problem = '';

  constructor(private account: AccountService, private api: JobsService, private router: Router, private toast: ToastService) {}

  ngOnInit(): void {
    this.account.me$.pipe(take(1)).subscribe((me) => {
      this.job.companyName = this.job.companyName || me.currentCompany;
      this.job.location = this.job.location || me.city;
    });
  }

  publish(form: NgForm, submit: Event): void {
    this.problem = '';
    if (form.invalid || this.sending) {
      focusFirstProblem(submit);
      return;
    }
    this.sending = true;
    this.api.addJob(this.job, this.account.id).subscribe(
      () => {
        this.toast.success('Job published');
        // The new job is part of the member's own record too
        this.account.refresh().subscribe({ error: () => null });
        this.router.navigate(['/recruiter/jobs']);
      },
      (error) => {
        this.sending = false;
        this.problem = problemWith(error, 'Your job wasn’t published. Please try again.');
      }
    );
  }
}
