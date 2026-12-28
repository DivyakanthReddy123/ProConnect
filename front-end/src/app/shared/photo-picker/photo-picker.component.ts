import { ChangeDetectionStrategy, Component, EventEmitter, Input, OnChanges, OnDestroy, Output } from '@angular/core';
import { User } from '../../model/user';
import { isPhoto } from '../pictures';

/** Choosing a photo of yourself, which shows at once. The words beside it go inside. */
@Component({
  selector: 'app-photo-picker',
  template: `
    <img *ngIf="url; else before" [src]="url | trusted" alt="The photo you chose">
    <ng-template #before>
      <app-avatar *ngIf="person; else nobody" [user]="now" [size]="88"></app-avatar>
      <ng-template #nobody><span class="nobody"><app-icon name="user" [size]="26"></app-icon></span></ng-template>
    </ng-template>
    <div>
      <ng-content></ng-content>
      <div>
        <label class="text-button choose">{{ hasPhoto ? 'Choose another' : 'Choose a photo' }}<input #file class="sr-only" type="file" accept="image/jpeg,image/png" (change)="choose(file)"></label>
        <button *ngIf="hasPhoto" type="button" class="text-button" (click)="change(null)">Remove</button>
      </div>
      <p class="error" role="alert" *ngIf="problem">{{ problem }}</p>
    </div>`,
  styles: [`
    :host { display: flex; align-items: center; gap: 18px; margin: 4px 0 18px; }
    img, .nobody { flex: none; width: 72px; height: 72px; border-radius: 24px; object-fit: cover; }
    :host(.is-large) img { width: 88px; height: 88px; border-radius: 29px; }
    .nobody { display: grid; place-items: center; background: var(--chip); color: var(--icon); }
    .choose { display: inline-block; margin-right: 18px; border-radius: 6px; cursor: pointer; }
    .choose:focus-within { outline: 3px solid var(--button); outline-offset: 2px; }
  `],
  host: { '[class.is-large]': '!!person' },
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class PhotoPickerComponent implements OnChanges, OnDestroy {
  /** Someone who may have a photo already. Left out for a new member. */
  @Input() person: User;
  /** The new photo, null for no photo, or undefined while nothing has changed. */
  @Input() photo: File;
  @Output() photoChange = new EventEmitter<File>();
  /** The person as they look with the photo gone. */
  now: User = null;
  url: string = null;
  problem = '';

  get hasPhoto(): boolean {
    return !!this.url || !!this.now?.profilePicture;
  }

  ngOnChanges(): void {
    this.ngOnDestroy();
    this.url = this.photo ? URL.createObjectURL(this.photo) : null;
    this.now = this.person && this.photo === null ? { ...this.person, profilePicture: null } : this.person;
  }

  ngOnDestroy(): void {
    if (this.url) {
      URL.revokeObjectURL(this.url);
    }
  }

  choose(input: HTMLInputElement): void {
    const file = input.files[0];
    // So the same photo can be chosen again
    input.value = '';
    if (file && isPhoto(file)) {
      this.change(file);
    } else if (file) {
      this.problem = 'Please choose a JPEG or PNG photo';
    }
  }

  change(photo: File): void {
    this.problem = '';
    this.photoChange.emit(photo);
  }
}
