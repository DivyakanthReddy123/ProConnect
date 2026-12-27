import { Component, Input } from '@angular/core';
import { User } from '../../model/user';
import { AccountService } from '../../services/account.service';
import { NetworkService } from '../../services/network.service';
import { NotificationsService } from '../../services/notifications.service';
import { Link, linkBetween } from '../people';
import { ToastService } from '../toast/toast.service';

/** What you can do about a person: connect, accept their request or send a message. */
@Component({
  selector: 'app-connect',
  templateUrl: './connect.component.html',
  styles: [':host { display: contents; }']
})
export class ConnectComponent {
  @Input() person: User;
  /** Round, without words, for narrow columns. */
  @Input() compact = false;
  @Input() large = false;
  busy = false;

  constructor(
    public account: AccountService,
    private network: NetworkService,
    private notifications: NotificationsService,
    private toast: ToastService
  ) {}

  link(me: User): Link {
    return linkBetween(me, this.person.id);
  }

  connect(me: User): void {
    if (this.busy) {
      return;
    }
    const person = this.person;
    this.busy = true;
    this.network.addNewConnection(me.id, person.id).subscribe(
      () => {
        this.busy = false;
        this.account.asked(person);
        this.toast.success(`Request sent to ${person.name}`);
      },
      () => this.fail()
    );
  }

  accept(me: User, connectionId: number): void {
    if (this.busy) {
      return;
    }
    const person = this.person;
    this.busy = true;
    this.notifications.acceptConnection(me.id, connectionId).subscribe(
      () => {
        this.busy = false;
        this.account.accepted(connectionId);
        this.toast.success(`You and ${person.name} are now connected`);
      },
      () => this.fail()
    );
  }

  private fail(): void {
    this.busy = false;
    this.toast.error('That didn’t work. Please try again.');
  }
}
