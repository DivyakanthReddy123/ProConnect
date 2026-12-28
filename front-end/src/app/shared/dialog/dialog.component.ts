import { ChangeDetectionStrategy, Component, ElementRef, EventEmitter, Input, Output, ViewChild } from '@angular/core';

let made = 0;

/** A pop-up on the browser's own <dialog>, which keeps the keyboard inside it and closes with Escape. */
@Component({
  selector: 'app-dialog',
  template: `
    <dialog #box class="dialog" [attr.aria-labelledby]="id" (mousedown)="closeOutside($event)" (close)="closed.emit()">
      <div class="dialog-head">
        <h2 [id]="id">{{ heading }}</h2>
        <button type="button" class="btn btn-quiet btn-round" aria-label="Close" (click)="close()"><app-icon name="close"></app-icon></button>
      </div>
      <ng-content></ng-content>
    </dialog>`,
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class DialogComponent {
  @Input() heading = '';
  @Output() closed = new EventEmitter<void>();
  @ViewChild('box') private box: ElementRef;

  readonly id = `dialog-${++made}`;

  /** Opens once its content is on the page, so the cursor can go to a field marked with autofocus. */
  open(): void {
    setTimeout(() => {
      const box = this.box.nativeElement;
      if (!box.open) {
        box.showModal();
      }
    });
  }

  close(): void {
    this.box.nativeElement.close();
  }

  closeOutside(event: MouseEvent): void {
    const edge = this.box.nativeElement.getBoundingClientRect();
    const outside = event.clientX < edge.left || event.clientX > edge.right || event.clientY < edge.top || event.clientY > edge.bottom;
    if (event.target === this.box.nativeElement && outside) {
      this.close();
    }
  }
}
