import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

/** Quiet placeholders in the shape of a list while it loads. */
@Component({
  selector: 'app-skeleton',
  templateUrl: './skeleton.component.html',
  styleUrls: ['./skeleton.component.css'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class SkeletonComponent {
  @Input() rows = 3;

  get list(): number[] {
    return Array.from({ length: this.rows }, (_, index) => index);
  }
}
