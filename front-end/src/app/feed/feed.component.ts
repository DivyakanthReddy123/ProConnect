import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { Post } from '../model/post';
import { AccountService } from '../services/account.service';
import { FeedService, POSTS_AT_ONCE } from '../services/feed.service';
import { RecentService } from '../services/recent.service';
import { ToastService } from '../shared/toast/toast.service';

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
  /** Whether there are older posts than the ones on the page. */
  more = false;
  loadingMore = false;
  private pages = 1;

  constructor(
    public account: AccountService,
    private feed: FeedService,
    private recent: RecentService,
    private route: ActivatedRoute,
    private toast: ToastService
  ) {}

  ngOnInit(): void {
    this.load(this.wanted);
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

  load(wanted = 0): void {
    const order = this.order;
    const latest = order === 'latest';
    this.failed = false;
    this.recent
      .load(`posts.${order}`, latest ? this.feed.getFeedPosts(this.account.id, wanted) : this.feed.getRecommendedPosts(this.account.id))
      .subscribe(
        (posts) => {
          if (order === this.order) {
            this.posts = posts;
            this.pages = 1;
            this.more = latest && posts.length >= POSTS_AT_ONCE;
          }
        },
        () => this.failed = this.failed || (order === this.order && !this.posts)
      );
  }

  showMore(): void {
    const shown = this.posts;
    this.loadingMore = true;
    this.feed.getOlderPosts(this.account.id, this.pages).subscribe(
      (older) => {
        this.loadingMore = false;
        if (shown === this.posts) {
          // Posts written in the meantime push some of these onto the next page
          const known = new Set(shown.map((post) => post.id));
          this.posts = [...shown, ...older.filter((post) => !known.has(post.id))];
          this.pages++;
          this.more = older.length >= POSTS_AT_ONCE;
        }
      },
      () => {
        this.loadingMore = false;
        this.toast.error('The older posts didn’t load. Please try again.');
      }
    );
  }

  byId(_: number, post: Post): number {
    return post.id;
  }
}
