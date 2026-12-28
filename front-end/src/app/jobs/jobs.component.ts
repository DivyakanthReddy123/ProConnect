import { ChangeDetectionStrategy, Component, ElementRef, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { finalize } from 'rxjs/operators';
import { Job } from '../model/job';
import { AccountService } from '../services/account.service';
import { JobsService } from '../services/jobs.service';
import { RecentService } from '../services/recent.service';
import { newestFirst } from '../shared/dates';
import { ToastService } from '../shared/toast/toast.service';
import { Turns } from '../shared/turns';
import { FILTERS, isMine, isOpen, JobFilter, matchesSearch, placeOf, typeOf } from './job-facts';

type Order = 'latest' | 'relevant';

/** A list of jobs with the chosen one beside it, or on its own on a phone. */
@Component({
  selector: 'app-jobs',
  templateUrl: './jobs.component.html',
  styleUrls: ['./jobs.component.css'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class JobsComponent implements OnInit, OnDestroy {
  readonly place = placeOf;
  readonly type = typeOf;
  readonly recruiter = this.account.hasRole('RECRUITER');
  order: Order = 'latest';
  filter = FILTERS[0];
  filters: JobFilter[] = FILTERS.filter((filter) => filter.usual);
  query = '';
  jobs: Job[] = null;
  shown: Job[] = [];
  /** The job in the address; on a phone it takes the place of the list. */
  openId: number = null;
  selected: Job = null;
  /** Counts choices, so the details can play their entrance every time. */
  turn = 0;
  failed = false;

  /** The list has arrived from the server; until then it can be the one from last time. */
  private upToDate = false;
  /** What I did to jobs on this page. A list that left the server before that doesn’t know about it. */
  private readonly done = new Map<number, Partial<Job>>();
  private saving = false;
  private readonly turns: Turns;
  private subscription: Subscription;

  constructor(
    public account: AccountService,
    private api: JobsService,
    private recent: RecentService,
    private route: ActivatedRoute,
    private router: Router,
    private toast: ToastService,
    host: ElementRef<HTMLElement>
  ) {
    this.turns = new Turns(host.nativeElement);
  }

  ngOnInit(): void {
    this.subscription = this.route.queryParamMap.subscribe((params) => {
      const query = (params.get('q') || '').trim();
      if (query !== this.query) {
        this.query = query;
        this.filter = FILTERS[0];
      }
      this.openFromAddress(Number(params.get('job')) || null);
      this.arrange();
      this.findMissing();
    });
    this.load();
  }

  ngOnDestroy(): void {
    this.subscription.unsubscribe();
  }

  sort(order: Order): void {
    if (order !== this.order) {
      this.order = order;
      this.jobs = null;
      this.load();
    }
  }

  load(): void {
    const order = this.order;
    this.failed = false;
    this.upToDate = false;
    this.recent
      .load(`jobs.${order}`, order === 'latest' ? this.api.getJobs(this.account.id) : this.api.getRecommendedJobs(this.account.id))
      .subscribe(
        (jobs) => {
          if (order === this.order) {
            this.jobs = jobs;
            jobs.forEach((job) => Object.assign(job, this.done.get(job.id)));
            this.arrange();
          }
        },
        () => this.failed = this.failed || (order === this.order && (!this.jobs || this.missing)),
        () => {
          if (order === this.order) {
            this.upToDate = true;
            this.findMissing();
          }
        }
      );
  }

  pick(filter: JobFilter): void {
    this.filter = filter;
    this.arrange();
    if (this.openId && !this.shown.some((job) => job.id === this.openId)) {
      this.router.navigate([], { queryParams: { job: null }, queryParamsHandling: 'merge', replaceUrl: true });
    }
  }

  choose(job: Job): void {
    this.turns.leaveList();
    this.router.navigate([], { queryParams: { job: job.id }, queryParamsHandling: 'merge', replaceUrl: !this.turns.onPhone });
  }

  backToList(): void {
    if (!this.turns.goBack()) {
      this.router.navigate([], { queryParams: { job: null }, queryParamsHandling: 'merge', replaceUrl: true });
    }
  }

  showAll(): void {
    this.filter = FILTERS[0];
    this.router.navigate([], { queryParams: {} });
    this.arrange();
  }

  note(job: Job): string {
    if (job.applied) {
      return 'Applied';
    }
    return !isOpen(job) ? 'Closed' : isMine(job, this.account.id) ? 'Your post' : '';
  }

  /** The job in the address is not in the list, or not yet. */
  get missing(): boolean {
    return !!this.openId && !this.selected;
  }

  get emptyHeading(): string {
    if (this.filter.name === 'Saved') {
      return 'No saved jobs yet';
    }
    if (this.query) {
      return `No jobs match “${this.query}”`;
    }
    return this.filter.name === 'All' ? 'No open jobs right now' : 'No jobs match this filter';
  }

  get emptyText(): string {
    if (this.filter.name === 'Saved') {
      return 'Use the bookmark on a job to keep it here.';
    }
    return !this.query && this.filter.name === 'All' ? 'New jobs show up here, and you’ll get a notification.' : '';
  }

  /** Shows it at once, and takes it back when it didn’t arrive. */
  save(job: Job): void {
    if (this.saving) {
      return;
    }
    const saved = !job.saved;
    this.saving = true;
    this.mark(job, { saved });
    this.toast.info(saved ? 'Job saved' : 'Removed from saved');
    this.api.save(job.id, this.account.id, saved).pipe(finalize(() => this.saving = false)).subscribe({
      error: () => {
        this.mark(job, { saved: !saved });
        this.toast.error('That didn’t work. Please try again.');
      }
    });
  }

  applied(job: Job): void {
    this.mark(job, { applied: true, applicants: job.applicants });
    this.account.update({ lastApplication: job });
  }

  byId(_: number, job: Job): number {
    return job.id;
  }

  private mark(job: Job, change: Partial<Job>): void {
    this.done.set(job.id, { ...this.done.get(job.id), ...change });
    // The list may have been brought up to date in the meantime
    const current = (this.jobs || []).find((each) => each.id === job.id) || job;
    Object.assign(current, change);
    this.arrange();
  }

  /** Puts the right jobs in the list and one of them in the details. */
  private arrange(): void {
    const jobs = this.jobs || [];
    const mine = (job: Job) => isMine(job, this.account.id) || job.applied || job.saved;
    const inReach = jobs.filter((job) => (isOpen(job) || mine(job)) && matchesSearch(job, this.query));
    this.filters = FILTERS.filter((filter) => filter.usual || inReach.some((job) => filter.fits(job)));
    this.shown = inReach.filter((job) => this.filter.fits(job));

    const before = this.selected;
    this.selected = this.openId ? jobs.find((job) => job.id === this.openId) || null
      : (before && this.shown.find((job) => job.id === before.id)) || this.shown[0] || null;
    if (before && this.selected && before.id !== this.selected.id) {
      this.turn++;
    }
  }

  private openFromAddress(id: number): void {
    const before = this.openId;
    this.openId = id;
    if (before !== id && this.jobs) {
      this.turns.arrive(!!id, id ? '.split-detail' : `[data-job="${before}"]`);
    }
  }

  /** A link can lead to a job that is not in the list, such as a closed one, or to one that is gone. */
  private findMissing(): void {
    const id = this.openId;
    if (!this.upToDate || !this.missing) {
      return;
    }
    const stillMissing = () => this.upToDate && this.missing && this.openId === id;
    this.api.getJob(id, this.account.id).subscribe(
      (job) => {
        if (stillMissing()) {
          this.jobs = [...this.jobs, job];
          if (this.order === 'latest') {
            this.jobs.sort(newestFirst);
          }
          this.arrange();
        }
      },
      (error) => {
        if (!stillMissing()) {
          return;
        }
        if (error.status === 404) {
          this.toast.info('That job isn’t here anymore');
          this.router.navigate([], { queryParams: { job: null }, queryParamsHandling: 'merge', replaceUrl: true });
        } else {
          this.failed = true;
        }
      }
    );
  }
}
