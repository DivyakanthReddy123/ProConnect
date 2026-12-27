import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { finalize, switchMap } from 'rxjs/operators';
import { User } from '../model/user';
import { AccountService } from '../services/account.service';
import { AdminService } from '../services/admin.service';
import { ToastService } from '../shared/toast/toast.service';

const AT_ONCE = 12;

const isAdmin = (user: User): boolean => (user.roles || []).some((role) => role.name === 'ADMIN');

/** Everyone on ProConnect. Administrators can pick people here and download their records. */
@Component({
  selector: 'app-admin',
  templateUrl: './admin.component.html',
  styleUrls: ['./admin.component.css']
})
export class AdminComponent implements OnInit {
  readonly isAdmin = isAdmin;
  people: User[] = null;
  /** The people who can be picked: everyone but the administrators. */
  members: User[] = [];
  /** The people to download, in the order they were picked. */
  readonly picked = new Set<User>();
  shown = AT_ONCE;
  failed = false;
  /** Someone asked for a download before picking anyone. */
  tooEarly = false;
  /** The download that is on its way. */
  busy: 'json' | 'xml' = null;

  constructor(private account: AccountService, private api: AdminService, private router: Router, private toast: ToastService) {}

  ngOnInit(): void {
    if (this.account.hasRole('ADMIN')) {
      this.load();
    } else {
      this.router.navigate([this.account.startPage]);
    }
  }

  load(): void {
    this.failed = false;
    this.api.getUsers().subscribe(
      (people) => {
        this.people = people;
        this.members = this.people.filter((person) => !isAdmin(person));
      },
      () => this.failed = true
    );
  }

  pick(person: User): void {
    if (!this.picked.delete(person)) {
      this.picked.add(person);
    }
    this.tooEarly = false;
  }

  pickEveryone(everyone: boolean): void {
    this.picked.clear();
    if (everyone) {
      this.members.forEach((person) => this.picked.add(person));
    }
    this.tooEarly = false;
  }

  showMore(): void {
    this.shown += AT_ONCE;
  }

  download(type: 'json' | 'xml'): void {
    this.tooEarly = !this.picked.size;
    if (this.tooEarly || this.busy) {
      return;
    }
    this.busy = type;
    this.api.getRecords(Array.from(this.picked).map((person) => person.id)).pipe(
      switchMap(async (records) => saveAs(type, type === 'xml' ? await toXml(records) : JSON.stringify(records, null, 2))),
      finalize(() => this.busy = null)
    ).subscribe({ error: () => this.toast.error('The download didn’t start. Please try again.') });
  }

  byId(_: number, person: User): number {
    return person.id;
  }
}

/** The code for XML is only loaded when someone asks for it. */
async function toXml(records: object[]): Promise<string> {
  const { parse } = await import('js2xmlparser');
  return parse('users', { user: records });
}

function saveAs(type: string, text: string): void {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([text], { type: `application/${type}` }));
  link.download = `users.${type}`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
