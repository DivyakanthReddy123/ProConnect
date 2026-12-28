import { ChangeDetectionStrategy, Component } from '@angular/core';

/** Who made ProConnect, said quietly. */
@Component({
  selector: 'app-footer',
  template: `<p class="muted small">Created by Divyakanth Reddy © 2026</p>`,
  styles: [`p { padding-top: 32px; text-align: center; }`],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class FooterComponent {}
