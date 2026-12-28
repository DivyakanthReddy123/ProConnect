import { ChangeDetectionStrategy, Component, HostBinding, Input, OnChanges } from '@angular/core';
import { SafeUrl } from '@angular/platform-browser';
import { Observable } from 'rxjs';
import { User } from '../../model/user';
import { PicturesService } from '../../services/pictures.service';
import { fullName, initials } from '../people';

/** A photo, or initials on a soft color. Decorative: the name is always written next to it. */
@Component({
  selector: 'app-avatar',
  templateUrl: './avatar.component.html',
  styleUrls: ['./avatar.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: false
})
export class AvatarComponent implements OnChanges {
  @Input() user: User;
  /** A company shows its first letter instead of a person's initials. */
  @Input() company: string;
  @Input() @HostBinding('style.width.px') @HostBinding('style.height.px') size = 48;
  @Input() @HostBinding('class.is-round') round = false;
  @HostBinding('attr.aria-hidden') readonly hidden = 'true';

  photo$: Observable<SafeUrl> = null;

  constructor(private pictures: PicturesService) {}

  ngOnChanges(): void {
    this.photo$ = this.pictures.show(this.user && this.user.profilePicture);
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
