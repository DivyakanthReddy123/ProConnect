import { Directive, ElementRef, NgZone, OnDestroy, OnInit } from '@angular/core';
import { fromEvent, merge, Subscription } from 'rxjs';
import { map } from 'rxjs/operators';

/** Everything the keyboard can stop at, and what a script can bring it to. */
const STOPS = 'a[href], button, input, select, textarea, [tabindex]';
const CAPTURE = { capture: true };

/**
 * Buttons such as "Connect" or "Show more" are out of use while they work, and often gone afterwards. The browser then forgets
 * where the keyboard was. This brings it back, or to what took the button’s place, or else to what comes next.
 */
@Directive({ selector: '[appKeepFocus]', standalone: false })
export class KeepFocusDirective implements OnInit, OnDestroy {
  /** What the keyboard was at last, its place among the others, the page it is on and the dialog it is in, if any. */
  private used: HTMLElement = null;
  private place = 0;
  private page: Element = null;
  private around: HTMLElement;
  /** It is still there, but nobody can press it at the moment. */
  private paused = false;
  /** With a mouse or a finger nobody misses the place, and the space bar should turn the page instead of pressing something. */
  private byKeyboard = true;
  private changes: MutationObserver;
  private listening: Subscription;

  constructor(private host: ElementRef<HTMLElement>, private zone: NgZone) {}

  ngOnInit(): void {
    const host = this.host.nativeElement;
    this.zone.runOutsideAngular(() => {
      this.listening = merge(
        fromEvent(document, 'keydown', CAPTURE).pipe(map(() => true)),
        fromEvent(document, 'pointerdown', CAPTURE).pipe(map(() => false))
      ).subscribe((byKeyboard) => this.byKeyboard = byKeyboard);
      this.listening.add(fromEvent(host, 'focusin').subscribe((event) => this.remember(event.target as HTMLElement)));
      this.changes = new MutationObserver(() => this.look());
      this.changes.observe(host, { childList: true, subtree: true, attributeFilter: ['disabled'] });
    });
  }

  ngOnDestroy(): void {
    this.changes.disconnect();
    this.listening.unsubscribe();
  }

  private remember(used: HTMLElement): void {
    const host = this.host.nativeElement;
    this.used = used;
    this.paused = false;
    this.around = used.closest('dialog') || host;
    this.place = this.stops().indexOf(used);
    this.page = Array.from(host.children).find((page) => page.contains(used));
  }

  private look(): void {
    const { used, paused } = this;
    if (used) {
      this.paused = used.isConnected && isOff(used);
      if (!used.isConnected || (paused && !this.paused)) {
        this.used = used.isConnected ? used : null;
        this.goOn();
      }
    }
  }

  private goOn(): void {
    const lost = !document.activeElement || document.activeElement === document.body;
    const samePage = this.page && this.page.isConnected;
    if (lost && samePage && this.byKeyboard) {
      const stops = this.stops();
      const free = (stop: HTMLElement) => stop.getClientRects().length > 0 && !isOff(stop);
      const next = stops.slice(this.place).find(free) || stops.slice(0, this.place).reverse().find(free);
      if (next) {
        next.focus({ preventScroll: true });
      }
    }
  }

  private stops(): HTMLElement[] {
    return Array.from(this.around.querySelectorAll<HTMLElement>(STOPS));
  }
}

const isOff = (element: HTMLElement): boolean => element.matches(':disabled');
