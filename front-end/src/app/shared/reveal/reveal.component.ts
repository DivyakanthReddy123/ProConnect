import { ChangeDetectionStrategy, Component, ElementRef } from '@angular/core';

/** A password input with a button to read what you typed. */
@Component({
  selector: 'app-reveal',
  template: `
    <ng-content></ng-content>
    <button type="button" class="btn btn-quiet btn-round" [attr.aria-label]="shown ? 'Hide the password' : 'Show the password'" (click)="toggle()">
      <app-icon [name]="shown ? 'hide' : 'show'"></app-icon>
    </button>`,
  styles: [`
    :host { position: relative; display: block; }
    :host ::ng-deep .input { padding-right: 56px; }
    button { position: absolute; top: 4px; right: 5px; }
  `],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class RevealComponent {
  shown = false;

  constructor(private host: ElementRef<HTMLElement>) {}

  toggle(): void {
    this.shown = !this.shown;
    this.host.nativeElement.querySelector('input').type = this.shown ? 'text' : 'password';
  }
}
