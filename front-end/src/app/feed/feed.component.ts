import { ChangeDetectionStrategy, Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { Subscription } from 'rxjs';
import { finalize } from 'rxjs/operators';
import { Post } from '../model/post';
import { AccountService } from '../services/account.service';
import { FeedService, POSTS_AT_ONCE } from '../services/feed.service';
import { RecentService } from '../services/recent.service';
import { together } from '../shared/lists';
import { ToastService } from '../shared/toast/toast.service';

type Order = 'latest' | 'relevant';

@Component({
  selector: 'app-feed',
  templateUrl: './feed.component.html',
  styleUrls: ['./feed.component.css'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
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
  /** The list on the page can be the one from last time, and the server’s is on its way. */
  refreshing = false;
  private loading = Subscription.EMPTY;
  private pages = 1;
  /** The posts I did something to in the meantime. A list that left the server before that doesn’t know about it. */
  private readonly touched = new Set<number>();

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
    const { id } = this.account;
    const latest = this.order === 'latest';
    this.loading.unsubscribe();
    this.failed = false;
    this.refreshing = true;
    this.touched.clear();
    this.loading = this.recent
      .load(`posts.${this.order}`, latest ? this.feed.getFeedPosts(id, wanted) : this.feed.getRecommendedPosts(id))
      .pipe(finalize(() => this.refreshing = false))
      .subscribe(
        (posts) => {
          posts.forEach((post) => this.keep(post));
          this.posts = posts;
          this.pages = 1;
          this.more = latest && posts.length >= POSTS_AT_ONCE;
        },
        () => this.failed = !this.posts
      );
  }

  /** Remembers that I liked a post or wrote a comment. */
  touch(post: Post): void {
    this.touched.add(post.id);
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

  /** A newer list doesn’t take away the comments that are on the page, nor a like it doesn’t know about. */
  private keep(post: Post): void {
    const shown = (this.posts || []).find((each) => each.id === post.id);
    if (shown) {
      post.comments = together(shown.comments, post.comments);
      post.commentCount = Math.max(post.commentCount, shown.commentCount);
      if (this.touched.has(post.id)) {
        post.liked = shown.liked;
        post.likes = shown.likes;
      }
    }
  }
}
