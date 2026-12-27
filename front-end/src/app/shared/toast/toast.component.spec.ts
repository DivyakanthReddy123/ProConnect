import { TestBed, tick } from '@angular/core/testing';
import { play, setUp, toast } from '../../../testing/page';
import { ToastComponent } from './toast.component';
import { ToastService } from './toast.service';

describe('ToastComponent', () => {
  it('shows one message for a while, and a problem for longer', play(() => {
    setUp([], []);
    const fixture = TestBed.createComponent(ToastComponent);
    const messages = TestBed.inject(ToastService);
    const isShown = () => {
      fixture.detectChanges();
      return fixture.componentInstance.shown;
    };

    messages.success('Job saved');
    messages.success('Post shared');
    expect(isShown()).toBeTrue();
    expect(fixture.nativeElement.textContent).toContain('Post shared');
    tick(3500);
    expect(isShown()).toBeFalse();

    messages.error('That didn’t work');
    tick(3500);
    expect(toast()).toBe('That didn’t work');
    tick(2500);
    expect(isShown()).toBeFalse();
  }));
});
