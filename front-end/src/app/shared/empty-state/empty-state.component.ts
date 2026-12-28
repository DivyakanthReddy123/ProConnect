import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

/** What a list says when it has nothing to show, with room for one thing to do about it. */
@Component({
  selector: 'app-empty-state',
  templateUrl: './empty-state.component.html',
  styleUrls: ['./empty-state.component.css'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class EmptyStateComponent {
  @Input() heading = '';
  @Input() text = '';
  /** True when this is all there is on the page. */
  @Input() main = false;
}
