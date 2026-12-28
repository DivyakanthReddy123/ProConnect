import { ChangeDetectionStrategy, Component, EventEmitter, OnDestroy, Output } from '@angular/core';
import { AccountService } from '../services/account.service';
import { FeedService } from '../services/feed.service';
import { problemWith } from '../shared/forms';
import { isPhoto } from '../shared/pictures';
import { ToastService } from '../shared/toast/toast.service';

interface Photo {
  file: File;
  url: string;
}

@Component({
  selector: 'app-create-post',
  templateUrl: './create-post.component.html',
  styleUrls: ['./create-post.component.css'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class CreatePostComponent implements OnDestroy {
  /** The most the server keeps. */
  readonly longest = 255;
  content = '';
  photos: Photo[] = [];
  problem = '';
  sending = false;

  @Output() shared = new EventEmitter<void>();

  constructor(private account: AccountService, private feed: FeedService, private toast: ToastService) {}

  ngOnDestroy(): void {
    this.photos.forEach((photo) => URL.revokeObjectURL(photo.url));
  }

  addPhotos(input: HTMLInputElement): void {
    const chosen = Array.from(input.files);
    input.value = '';
    const photos = chosen.filter(isPhoto);
    this.problem = photos.length === chosen.length ? '' : 'Photos need to be JPEG or PNG';
    this.photos.push(...photos.map((file) => ({ file, url: URL.createObjectURL(file) })));
  }

  removePhoto(photo: Photo): void {
    URL.revokeObjectURL(photo.url);
    this.photos = this.photos.filter((other) => other !== photo);
  }

  share(): void {
    const content = this.content.trim();
    if (!content || this.sending) {
      return;
    }
    this.problem = '';
    this.sending = true;
    this.feed.addPost(this.account.id, content, this.photos.map((photo) => photo.file)).subscribe(
      () => {
        this.sending = false;
        this.photos.forEach((photo) => URL.revokeObjectURL(photo.url));
        this.photos = [];
        this.content = '';
        this.toast.success('Post shared');
        this.shared.emit();
      },
      (error) => {
        this.sending = false;
        this.toast.error(problemWith(error, 'Your post wasn’t shared. Please try again.'));
      }
    );
  }
}
