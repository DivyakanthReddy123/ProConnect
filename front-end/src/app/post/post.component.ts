import { Component, ElementRef, Input, OnChanges, OnInit, ViewChild } from '@angular/core';
import { take } from 'rxjs/operators';
import { Comment } from '../model/comment';
import { InterestReaction } from '../model/interestReaction';
import { Post } from '../model/post';
import { User } from '../model/user';
import { AccountService } from '../services/account.service';
import { FeedService } from '../services/feed.service';
import { oldestFirst } from '../shared/dates';
import { lightUser } from '../shared/light';
import { pictureUrl, unpackPicture } from '../shared/pictures';
import { ToastService } from '../shared/toast/toast.service';

/** One post in the feed, with its likes and comments. */
@Component({
  selector: 'app-post',
  templateUrl: './post.component.html',
  styleUrls: ['./post.component.css']
})
export class PostComponent implements OnInit, OnChanges {
  /** The most the server keeps. */
  readonly longest = 255;
  @Input() post: Post;
  /** Opened from a notification: brings the post into view with its comments. */
  @Input() wanted = false;
  pictures: string[] = [];
  comments: Comment[] = [];
  liked = false;
  /** Plays the small jump of the heart, only when it was just pressed. */
  popped = false;
  open = false;
  /** Comments are put on the page the first time someone opens them. */
  opened = false;
  comment = '';
  liking = false;
  sending = false;

  @ViewChild('field') private field: ElementRef<HTMLInputElement>;

  constructor(private account: AccountService, private feed: FeedService, private toast: ToastService, private host: ElementRef<HTMLElement>) {}

  ngOnInit(): void {
    if (this.wanted) {
      this.open = this.opened = true;
      setTimeout(() => this.host.nativeElement.scrollIntoView({ block: 'start' }));
    }
  }

  ngOnChanges(): void {
    this.liked = this.likes.some((like) => like.userMadeBy && like.userMadeBy.id === this.account.id);
    this.comments = [...(this.post.comments || [])].sort(oldestFirst);
    Promise.all((this.post.pictures || []).map((picture) => pictureUrl(picture) || unpackPicture(picture)))
      .then((urls) => this.pictures = urls.filter(Boolean));
  }

  get likes(): InterestReaction[] {
    return this.post.interestReactions || [];
  }

  get commentsLabel(): string {
    const count = this.comments.length;
    return count ? `${count} comment${count === 1 ? '' : 's'}` : 'Comment';
  }

  like(): void {
    if (this.liking) {
      return;
    }
    const before = this.liked;
    this.liking = true;
    this.popped = !before;
    this.setLiked(!before);
    this.feed.addPostReaction(this.post.id, this.account.id).subscribe(
      () => this.liking = false,
      () => {
        this.liking = false;
        this.setLiked(before);
        this.toast.error('That didn’t work. Please try again.');
      }
    );
  }

  toggleComments(): void {
    this.open = !this.open;
    this.opened = true;
    if (this.open && !this.comments.length) {
      setTimeout(() => this.field.nativeElement.focus({ preventScroll: true }), 60);
    }
  }

  send(): void {
    const comment = new Comment();
    comment.content = this.comment.trim();
    comment.timestamp = new Date();
    if (!comment.content || this.sending) {
      return;
    }
    this.sending = true;
    this.feed.addNewComment(this.account.id, this.post.id, comment).subscribe(
      () => {
        this.sending = false;
        this.comment = '';
        this.account.me$.pipe(take(1)).subscribe((me) =>
          this.post.comments = this.comments = [...this.comments, { ...comment, userMadeBy: lightUser(me) }]);
      },
      () => {
        this.sending = false;
        this.toast.error('Your comment wasn’t sent. Please try again.');
      }
    );
  }

  private setLiked(liked: boolean): void {
    const others = this.likes.filter((like) => !like.userMadeBy || like.userMadeBy.id !== this.account.id);
    const mine = { id: null, post: null, userMadeBy: { id: this.account.id } as User };
    this.liked = liked;
    this.post.interestReactions = liked ? [...others, mine] : others;
  }
}
