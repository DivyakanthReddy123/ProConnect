import { ChangeDetectionStrategy, Component, ElementRef, Input, NgZone, OnDestroy, OnInit } from '@angular/core';
import { SafeUrl } from '@angular/platform-browser';
import { Subscription } from 'rxjs';
import { Picture } from '../../model/picture';
import { PicturesService } from '../../services/pictures.service';

/** A photo in a post. It is fetched shortly before it comes into view, and leaves no gap when it cannot be shown. */
@Component({
  selector: 'app-photo',
  template: '<img *ngIf="url" [src]="url" [alt]="about">',
  host: { '[class.is-loading]': 'loading', '[hidden]': '!loading && !url' },
  styles: [`
    :host { display: block; min-height: 120px; border-radius: 18px; background: var(--wash); overflow: hidden; }
    :host(.is-loading) { min-height: 260px; }
    :host([hidden]) { display: none; }
    img { display: block; width: 100%; height: 100%; max-height: 460px; object-fit: cover; animation: fade .3s backwards; }
  `],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class PhotoComponent implements OnInit, OnDestroy {
  @Input() picture: Picture;
  @Input() about = '';
  url: SafeUrl = null;
  loading = true;
  private watcher: IntersectionObserver;
  private readonly subscription = new Subscription();

  constructor(private host: ElementRef<HTMLElement>, private pictures: PicturesService, private zone: NgZone) {}

  ngOnInit(): void {
    this.watcher = new IntersectionObserver((seen) => {
      if (seen.some((entry) => entry.isIntersecting)) {
        this.watcher.disconnect();
        this.zone.run(() => this.fetch());
      }
    }, { rootMargin: '600px' });
    this.watcher.observe(this.host.nativeElement);
  }

  ngOnDestroy(): void {
    this.watcher.disconnect();
    this.subscription.unsubscribe();
  }

  private fetch(): void {
    this.subscription.add(this.pictures.show(this.picture).subscribe((url) => {
      this.url = url;
      this.loading = false;
    }));
  }
}
