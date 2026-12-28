import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { Connection } from '../../model/connection';
import { User } from '../../model/user';
import { AccountService } from '../../services/account.service';
import { NetworkService } from '../../services/network.service';
import { problemWith } from '../forms';
import { Link, linkBetween } from '../people';
import { ToastService } from '../toast/toast.service';

/** What you can do about a person: connect, accept their request or send a message. */
@Component({
  selector: 'app-connect',
  templateUrl: './connect.component.html',
  styles: [':host { display: contents; }'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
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
    this.network.connect(me.id, person.id).subscribe((link) => this.done(person, link), (error) => this.fail(error));
  }

  accept(me: User, connectionId: number): void {
    if (this.busy) {
      return;
    }
    const person = this.person;
    this.busy = true;
    this.network.accept(me.id, connectionId).subscribe((link) => this.done(person, link), (error) => this.fail(error));
  }

  private done(person: User, link: Connection): void {
    this.busy = false;
    this.account.linked(link);
    this.toast.success(link.isAccepted ? `You and ${person.name} are now connected` : `Request sent to ${person.name}`);
  }

  private fail(error: any): void {
    this.busy = false;
    this.toast.error(problemWith(error, 'That didn’t work. Please try again.'));
  }
}
