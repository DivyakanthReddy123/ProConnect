import { ChangeDetectionStrategy, Component, OnDestroy, OnInit } from '@angular/core';
import { Subscription } from 'rxjs';
import { filter, skip } from 'rxjs/operators';
import { Notification } from '../model/notification';
import { User } from '../model/user';
import { AccountService } from '../services/account.service';
import { NotificationsService } from '../services/notifications.service';
import { RecentService } from '../services/recent.service';
import { UnreadService } from '../services/unread.service';
import { requestsTo } from '../shared/people';
import { News, newsFrom } from './news';

const STEP = 20;

@Component({
  selector: 'app-notifications',
  templateUrl: './notifications.component.html',
  styleUrls: ['./notifications.component.css'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class NotificationsComponent implements OnInit, OnDestroy {
  readonly requests = requestsTo;
  fresh: News[] = [];
  earlier: News[] = null;
  most = STEP;
  failed = false;

  /** What was new during this visit. It stays marked while the page is open; the next visit finds it among the earlier ones. */
  private readonly marked = new Set<number>();
  private loading = Subscription.EMPTY;
  private subscription: Subscription;

  constructor(
    public account: AccountService,
    private api: NotificationsService,
    private recent: RecentService,
    private unread: UnreadService
  ) {}

  ngOnInit(): void {
    this.load();
    // What happens while the page is open shows up by itself
    this.subscription = this.unread.counts$.pipe(skip(1), filter((counts) => counts.notifications > 0)).subscribe(() => this.load());
  }

  ngOnDestroy(): void {
    this.loading.unsubscribe();
    this.subscription.unsubscribe();
  }

  load(): void {
    this.failed = false;
    this.loading.unsubscribe();
    // Who wants to connect with me is in my own record
    this.account.refresh().subscribe({ error: () => null });
    this.loading = this.recent.load('notifications', this.api.getNotifications(this.account.id)).subscribe(
      (notes) => {
        notes.filter((note) => !note.isShown).forEach((note) => this.marked.add(note.id));
        const news = newsFrom(notes, this.marked);
        this.fresh = news.filter((item) => item.isNew);
        this.earlier = news.filter((item) => !item.isNew);
        this.markSeen(notes);
      },
      () => this.failed = !this.earlier
    );
  }

  more(): void {
    this.most += STEP;
  }

  byId(_: number, item: News | User): number {
    return item.id;
  }

  private markSeen(notes: Notification[]): void {
    if (notes.some((note) => !note.isShown)) {
      notes.forEach((note) => note.isShown = true);
      this.api.saw(this.account.id, Math.max(...notes.map((note) => note.id))).subscribe(() => this.unread.check(), () => null);
    }
  }
}
