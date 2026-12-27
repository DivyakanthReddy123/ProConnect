import { fromEvent, interval, merge, Observable } from 'rxjs';
import { filter } from 'rxjs/operators';

/** Ticks every so often while the page is on screen, and right away when someone comes back to it. */
export function whileVisible(milliseconds: number): Observable<unknown> {
  return merge(interval(milliseconds), fromEvent(document, 'visibilitychange')).pipe(filter(() => document.visibilityState === 'visible'));
}
