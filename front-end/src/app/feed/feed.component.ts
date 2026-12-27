import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { Post } from '../model/post';
import { AccountService } from '../services/account.service';
import { FeedService } from '../services/feed.service';
import { RecentService } from '../services/recent.service';
import { newestFirst } from '../shared/dates';

type Order = 'latest' | 'relevant';

@Component({
  selector: 'app-feed',
  templateUrl: './feed.component.html',
  styleUrls: ['./feed.component.css']
})
export class FeedComponent implements OnInit {
  /** Set by the sign-up page: nobody comes "back" on their first visit. */
  readonly isNew = !!(history.state && history.state.isNew);
  /** The post a notification is about: the page opens there, with its comments. */
  readonly wanted = Number(this.route.snapshot.queryParamMap.get('post'));
  order: Order = 'latest';
  posts: Post[] = null;
  failed = false;

  constructor(public account: AccountService, private feed: FeedService, private recent: RecentService, private route: ActivatedRoute) {}

  ngOnInit(): void {
    this.load();
  }

  sort(order: Order): void {
    if (order !== this.order) {
      this.order = order;
      this.posts = null;
      this.load();
    }
  }

  /** Brings in the new post, at the top of the latest ones. */
  shared(): void {
    if (this.order === 'relevant') {
      this.sort('latest');
    } else {
      this.load();
    }
  }

  load(): void {
    const order = this.order;
    const latest = order === 'latest';
    this.failed = false;
    this.recent
      .load(`posts.${order}`, latest ? this.feed.getFeedPosts(this.account.id) : this.feed.getRecommendedPosts(this.account.id))
      .subscribe(
        (posts) => {
          if (order === this.order) {
            this.posts = latest ? [...posts].sort(newestFirst) : posts;
          }
        },
        () => this.failed = this.failed || (order === this.order && !this.posts)
      );
  }

  byId(_: number, post: Post): number {
    return post.id;
  }
}
