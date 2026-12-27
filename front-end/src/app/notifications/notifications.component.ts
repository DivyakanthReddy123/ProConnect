import { Component, OnInit } from '@angular/core';
import { User } from '../model/user';
import { AccountService } from '../services/account.service';
import { NotificationsService } from '../services/notifications.service';
import { RecentService } from '../services/recent.service';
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

  /** What was new when the page opened stays marked while it is open. */
  private readonly lastSeen = this.account.lastNotificationSeen;

  constructor(public account: AccountService, private api: NotificationsService, private recent: RecentService) {}

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.failed = false;
    this.recent.load('notifications', this.api.getNotifications(this.account.id)).subscribe(
      (notes) => {
        const news = newsFrom(notes, this.lastSeen);
        this.fresh = news.filter((item) => item.isNew);
        this.earlier = news.filter((item) => !item.isNew);
        this.account.sawNotifications(notes);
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
}
