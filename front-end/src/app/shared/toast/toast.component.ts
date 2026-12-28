import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ToastMessage, ToastService } from './toast.service';

@Component({
  selector: 'app-toast',
  templateUrl: './toast.component.html',
  styleUrls: ['./toast.component.css'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class ToastComponent {
  toast: ToastMessage = null;
  shown = false;

  constructor(service: ToastService) {
    service.toast$.subscribe((toast) => {
      this.shown = !!toast;
      // The text stays while the message fades away
      this.toast = toast || this.toast;
    });
  }

  get isError(): boolean {
    return !!this.toast && this.toast.type === 'error';
  }
}
