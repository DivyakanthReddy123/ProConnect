import { Component, OnInit } from '@angular/core';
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
  styleUrls: ['./notifications.component.css']
})
export class NotificationsComponent implements OnInit {
  readonly requests = requestsTo;
  fresh: News[] = [];
  earlier: News[] = null;
  most = STEP;
  failed = false;

  constructor(
    public account: AccountService,
    private api: NotificationsService,
    private recent: RecentService,
    private unread: UnreadService
  ) {}

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.failed = false;
    this.recent.load('notifications', this.api.getNotifications(this.account.id)).subscribe(
      (notes) => {
        const news = newsFrom(notes);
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

  /** What was new stays marked while the page is open; the next visit finds it among the earlier ones. */
  private markSeen(notes: Notification[]): void {
    if (notes.some((note) => !note.isShown)) {
      notes.forEach((note) => note.isShown = true);
      this.api.saw(this.account.id, Math.max(...notes.map((note) => note.id))).subscribe(() => this.unread.check(), () => null);
    }
  }
}
