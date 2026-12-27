import { Component, EventEmitter, OnDestroy, Output } from '@angular/core';
import { Post } from '../model/post';
import { AccountService } from '../services/account.service';
import { FeedService } from '../services/feed.service';
import { fitPhoto, isPhoto } from '../shared/pictures';
import { ToastService } from '../shared/toast/toast.service';

interface Photo {
  file: File;
  url: string;
}

@Component({
  selector: 'app-create-post',
  templateUrl: './create-post.component.html',
  styleUrls: ['./create-post.component.css']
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

  async addPhotos(input: HTMLInputElement): Promise<void> {
    const chosen = Array.from(input.files);
    input.value = '';
    const photos = chosen.filter(isPhoto);
    this.problem = photos.length === chosen.length ? '' : 'Photos need to be JPEG or PNG';
    for (const photo of photos) {
      const file = await fitPhoto(photo);
      this.photos.push({ file, url: URL.createObjectURL(file) });
    }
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
    const post = new Post();
    post.content = content;
    post.timestamp = new Date();
    const data = new FormData();
    this.photos.forEach((photo) => data.append('imageFile', photo.file, 'extraPhoto'));
    data.append('object', new Blob([JSON.stringify(post)], { type: 'application/json' }));

    this.problem = '';
    this.sending = true;
    this.feed.addPost(data, this.account.id).subscribe(
      () => {
        this.sending = false;
        this.photos.forEach((photo) => URL.revokeObjectURL(photo.url));
        this.photos = [];
        this.content = '';
        this.toast.success('Post shared');
        this.shared.emit();
      },
      () => {
        this.sending = false;
        this.toast.error('Your post wasn’t shared. Please try again.');
      }
    );
  }
}
