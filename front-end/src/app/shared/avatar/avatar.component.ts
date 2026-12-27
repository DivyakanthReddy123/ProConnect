import { ChangeDetectionStrategy, ChangeDetectorRef, Component, HostBinding, Input, OnChanges } from '@angular/core';
import { DomSanitizer, SafeUrl } from '@angular/platform-browser';
import { User } from '../../model/user';
import { fullName, initials } from '../people';
import { pictureUrl, unpackPicture } from '../pictures';

/** A photo, or initials on a soft color. Decorative: the name is always written next to it. */
@Component({
  selector: 'app-avatar',
  templateUrl: './avatar.component.html',
  styleUrls: ['./avatar.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AvatarComponent implements OnChanges {
  @Input() user: User;
  /** A company shows its first letter instead of a person's initials. */
  @Input() company: string;
  @Input() @HostBinding('style.width.px') @HostBinding('style.height.px') size = 48;
  @Input() @HostBinding('class.is-round') round = false;
  @HostBinding('attr.aria-hidden') readonly hidden = 'true';

  photo: string | SafeUrl = null;

  constructor(private changes: ChangeDetectorRef, private sanitizer: DomSanitizer) {}

  ngOnChanges(): void {
    const picture = this.user && this.user.profilePicture;
    this.photo = pictureUrl(picture);
    if (picture && picture.compressed) {
      unpackPicture(picture).then((url) => {
        if (url && this.user && this.user.profilePicture === picture) {
          this.photo = this.sanitizer.bypassSecurityTrustUrl(url);
          this.changes.markForCheck();
        }
      });
    }
  }

  @HostBinding('style.border-radius.px')
  get corner(): number {
    return this.round ? this.size : Math.round(this.size / 3);
  }

  @HostBinding('style.font-size.px')
  get letterSize(): number {
    return Math.max(13, Math.round(this.size / (this.company ? 2.67 : 3.2)));
  }

  @HostBinding('style.background')
  get tint(): string {
    return `var(--tint-${this.seed % 4})`;
  }

  get letters(): string {
    return (this.company ? this.company.trim().charAt(0).toUpperCase() : initials(fullName(this.user))) || '?';
  }

  private get seed(): number {
    return this.user && this.user.id ? this.user.id : (this.company || '').split('').reduce((sum, letter) => sum + letter.charCodeAt(0), 0);
  }
}
