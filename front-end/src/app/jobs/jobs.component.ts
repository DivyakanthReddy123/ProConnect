import { Component, ElementRef, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { Job } from '../model/job';
import { AccountService } from '../services/account.service';
import { JobsService } from '../services/jobs.service';
import { RecentService } from '../services/recent.service';
import { newestFirst } from '../shared/dates';
import { ToastService } from '../shared/toast/toast.service';
import { Turns } from '../shared/turns';
import { FILTERS, hasApplied, isMine, isOpen, JobFilter, matchesSearch, placeOf, typeOf } from './job-facts';
import { keepApplication, keepSavedJobs, lastApplication, savedJobs } from './kept-jobs';

type Order = 'latest' | 'relevant';

/** A list of jobs with the chosen one beside it, or on its own on a phone. */
@Component({
  selector: 'app-jobs',
  templateUrl: './jobs.component.html',
  styleUrls: ['./jobs.component.css']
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
  saved = savedJobs(this.account.id);
  failed = false;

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
    const latest = order === 'latest';
    this.failed = false;
    this.recent
      .load(`jobs.${order}`, latest ? this.api.getJobs(this.account.id) : this.api.getRecommendedJobs(this.account.id))
      .subscribe(
        (jobs) => {
          if (order === this.order) {
            this.jobs = latest ? [...jobs].sort(newestFirst) : jobs;
            if (latest) {
              this.rememberApplication();
            }
            this.arrange();
          }
        },
        () => this.failed = this.failed || (order === this.order && (!this.jobs || this.missing)),
        () => this.checkAddress(order)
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
    if (hasApplied(job, this.account.id)) {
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

  isSaved(job: Job): boolean {
    return this.saved.indexOf(job.id) !== -1;
  }

  save(job: Job): void {
    const saved = this.isSaved(job);
    this.saved = saved ? this.saved.filter((id) => id !== job.id) : [...this.saved, job.id];
    keepSavedJobs(this.account.id, this.saved);
    this.toast.info(saved ? 'Removed from saved' : 'Job saved');
    this.arrange();
  }

  applied(job: Job): void {
    // The list may have been brought up to date while the application was on its way
    const current = (this.jobs || []).find((each) => each.id === job.id);
    if (current && !hasApplied(current, this.account.id)) {
      current.usersApplied = job.usersApplied;
    }
    keepApplication(this.account.id, job);
  }

  byId(_: number, job: Job): number {
    return job.id;
  }

  /** Puts the right jobs in the list and one of them in the details. */
  private arrange(): void {
    const jobs = this.jobs || [];
    const mine = (job: Job) => isMine(job, this.account.id) || hasApplied(job, this.account.id) || this.isSaved(job);
    const inReach = jobs.filter((job) => (isOpen(job) || mine(job)) && matchesSearch(job, this.query));
    this.filters = FILTERS.filter((filter) => filter.usual || inReach.some((job) => filter.fits(job, this.saved)));
    this.shown = inReach.filter((job) => this.filter.fits(job, this.saved));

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

  /** A link can be older than the job it leads to. Only the latest jobs hold every one of them. */
  private checkAddress(order: Order): void {
    if (order === this.order && this.missing) {
      if (order === 'latest') {
        this.toast.info('That job isn’t here anymore');
      }
      this.router.navigate([], { queryParams: { job: null }, queryParamsHandling: 'merge', replaceUrl: true });
    }
  }

  /** The feed shows how the last application is doing. */
  private rememberApplication(): void {
    const kept = lastApplication(this.account.id);
    const sent = this.jobs.filter((job) => hasApplied(job, this.account.id));
    keepApplication(this.account.id, sent.find((job) => kept && job.id === kept.id) || sent[0] || null);
  }
}
