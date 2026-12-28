import { ChangeDetectionStrategy, Component, ElementRef, EventEmitter, Input, OnInit, Output, ViewChild } from '@angular/core';
import { Comment } from '../model/comment';
import { Post } from '../model/post';
import { AccountService } from '../services/account.service';
import { FeedService } from '../services/feed.service';
import { problemWith } from '../shared/forms';
import { together } from '../shared/lists';
import { ToastService } from '../shared/toast/toast.service';

/** One post in the feed, with its likes and comments. */
@Component({
  selector: 'app-post',
  templateUrl: './post.component.html',
  styleUrls: ['./post.component.css'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class PostComponent implements OnInit {
  /** The most the server keeps. */
  readonly longest = 255;
  @Input() post: Post;
  /** Opened from a notification: brings the post into view with its comments. */
  @Input() wanted = false;
  /** I liked it or wrote a comment. */
  @Output() changed = new EventEmitter<void>();
  /** Plays the small jump of the heart, only when it was just pressed. */
  popped = false;
  open = false;
  /** Comments are put on the page the first time someone opens them. */
  opened = false;
  comment = '';
  liking = false;
  sending = false;
  loadingEarlier = false;

  @ViewChild('field') private field: ElementRef<HTMLInputElement>;

  constructor(private account: AccountService, private feed: FeedService, private toast: ToastService, private host: ElementRef<HTMLElement>) {}

  ngOnInit(): void {
    if (this.wanted) {
      this.open = this.opened = true;
      setTimeout(() => this.host.nativeElement.scrollIntoView({ block: 'start' }));
    }
  }

  get commentsLabel(): string {
    const count = this.post.commentCount;
    return count ? `${count} comment${count === 1 ? '' : 's'}` : 'Comment';
  }

  like(): void {
    if (this.liking) {
      return;
    }
    const { liked, likes } = this.post;
    this.liking = true;
    this.popped = !liked;
    this.show({ liked: !liked, likes: likes + (liked ? -1 : 1) });
    this.feed.like(this.account.id, this.post.id).subscribe(
      (now) => {
        this.liking = false;
        this.show(now);
      },
      (error) => {
        this.liking = false;
        this.show({ liked, likes });
        this.toast.error(problemWith(error, 'That didn’t work. Please try again.'));
      }
    );
  }

  toggleComments(): void {
    this.open = !this.open;
    this.opened = true;
    if (this.open && !this.post.comments.length) {
      setTimeout(() => this.field.nativeElement.focus({ preventScroll: true }), 60);
    }
  }

  showEarlier(): void {
    this.loadingEarlier = true;
    this.feed.getComments(this.account.id, this.post.id).subscribe(
      (all) => {
        this.loadingEarlier = false;
        const comments = together(all, this.post.comments);
        this.show({ comments, commentCount: comments.length });
      },
      (error) => {
        this.loadingEarlier = false;
        this.toast.error(problemWith(error, 'The earlier comments didn’t load. Please try again.'));
      }
    );
  }

  send(): void {
    const content = this.comment.trim();
    if (!content || this.sending) {
      return;
    }
    this.sending = true;
    this.feed.addComment(this.account.id, this.post.id, content).subscribe(
      (comment) => {
        this.sending = false;
        this.comment = '';
        this.show({ comments: together(this.post.comments, [comment]), commentCount: this.post.commentCount + 1 });
      },
      (error) => {
        this.sending = false;
        this.toast.error(problemWith(error, 'Your comment wasn’t sent. Please try again.'));
      }
    );
  }

  byId(_: number, comment: Comment): number {
    return comment.id;
  }

  private show(change: Partial<Post>): void {
    Object.assign(this.post, change);
    this.changed.emit();
  }
}
