import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

export type ToastType = 'success' | 'error' | 'info';

export interface ToastMessage {
  text: string;
  type: ToastType;
}

/** One short message at a time; a new one replaces the one on screen. */
@Injectable({ providedIn: 'root' })
export class ToastService {
  private readonly current = new BehaviorSubject<ToastMessage>(null);
  readonly toast$ = this.current.asObservable();
  private timer: any;

  show(text: string, type: ToastType = 'info'): void {
    clearTimeout(this.timer);
    this.current.next({ text, type });
    this.timer = setTimeout(() => this.current.next(null), type === 'error' ? 6000 : 3500);
  }

  success(text: string): void {
    this.show(text, 'success');
  }

  error(text: string): void {
    this.show(text, 'error');
  }

  info(text: string): void {
    this.show(text, 'info');
  }
}
