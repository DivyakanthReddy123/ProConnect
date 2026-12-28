import { Directive, DoCheck, ElementRef } from '@angular/core';

/** Keeps a text box as tall as what is written in it. */
@Directive({ selector: 'textarea[appGrow]', standalone: false })
export class GrowDirective implements DoCheck {
  private written = '';

  constructor(private box: ElementRef<HTMLTextAreaElement>) {}

  ngDoCheck(): void {
    const box = this.box.nativeElement;
    if (box.value !== this.written) {
      this.written = box.value;
      box.style.height = 'auto';
      box.style.height = `${box.scrollHeight + box.offsetHeight - box.clientHeight}px`;
    }
  }
}
