import { Component, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { NgForm } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { EMPTY, merge, Observable, Subject, Subscription } from 'rxjs';
import { catchError, distinctUntilChanged, map, skip, startWith, switchMap, take } from 'rxjs/operators';
import { User } from '../model/user';
import { AccountService } from '../services/account.service';
import { RecentService } from '../services/recent.service';
import { SkillsExperienceService } from '../services/skills-experience.service';
import { UserService } from '../services/user.service';
import { DialogComponent } from '../shared/dialog/dialog.component';
import { focusFirstProblem, problemWith } from '../shared/forms';
import { connectionsOf, linkBetween } from '../shared/people';
import { ToastService } from '../shared/toast/toast.service';
import { contactOf, isRecruiter, ProfilePart, PROFILE_PARTS } from './profile-parts';

type Details = Pick<User, 'currentJob' | 'currentCompany' | 'city' | 'website' | 'github' | 'twitter'>;

/** Someone's profile. On your own you can change it in place. */
@Component({
  selector: 'app-user-details',
  templateUrl: './user-details.component.html',
  styleUrls: ['./user-details.component.css']
})
export class UserDetailsComponent implements OnInit, OnDestroy {
  /** Entries are kept in a column with room for this much. */
  readonly longest = 255;
  readonly parts = PROFILE_PARTS;
  /** Administrators look after accounts and do not connect with people. */
  readonly canConnect = !this.account.hasRole('ADMIN');
  readonly contact = contactOf;
  readonly recruiter = isRecruiter;
  person: User = null;
  mine = false;
  problem: 'missing' | 'failed' = null;

  /** What is being changed. Closing the dialog without saving leaves the page as it was. */
  details: Details = null;
  part = PROFILE_PARTS[0];
  entry = { description: '', isPublic: 1 };
  saving = false;
  saveProblem = '';

  @ViewChild('editor') private editor: DialogComponent;
  @ViewChild('adder') private adder: DialogComponent;
  private readonly retry = new Subject<void>();
  private id: number;
  private subscription: Subscription;

  constructor(
    public account: AccountService,
    private route: ActivatedRoute,
    private users: UserService,
    private entries: SkillsExperienceService,
    private recent: RecentService,
    private toast: ToastService
  ) {}

  ngOnInit(): void {
    this.subscription = this.route.paramMap.pipe(
      map((params) => Number(params.get('id'))),
      distinctUntilChanged(),
      switchMap((id) => {
        this.id = id;
        this.mine = id === this.account.id;
        return this.retry.pipe(startWith(null as void), switchMap(() => this.find()));
      })
    ).subscribe((person) => this.person = person);
  }

  ngOnDestroy(): void {
    this.subscription.unsubscribe();
  }

  again(): void {
    this.retry.next();
  }

  connections(person: User): string {
    const count = this.mine ? connectionsOf(person).length : person.connections;
    const all = `${count} connection${count === 1 ? '' : 's'}`;
    return !this.mine && person.shared ? `${all}, ${person.shared} shared` : all;
  }

  isEmpty(person: User): boolean {
    return this.parts.every((part) => !person[part.list].length);
  }

  edit(): void {
    const { currentJob, currentCompany, city, website, github, twitter } = this.person;
    this.details = { currentJob, currentCompany, city, website, github, twitter };
    this.saveProblem = '';
    this.editor.open();
  }

  saveDetails(form: NgForm, submit: Event): void {
    if (this.cannotSave(form, submit)) {
      return;
    }
    const details = this.details;
    // The server skips what is missing, so a link that was removed is sent as empty text
    const change = { ...details, website: details.website || '', github: details.github || '', twitter: details.twitter || '' };
    this.saving = true;
    this.users.editUserJob({ id: this.account.id, ...change }).subscribe(
      () => this.saved(this.editor, change, 'Profile updated'),
      (error) => this.fail(error)
    );
  }

  add(part: ProfilePart): void {
    this.part = part;
    this.entry = { description: '', isPublic: 1 };
    this.saveProblem = '';
    this.adder.open();
  }

  saveEntry(form: NgForm, submit: Event): void {
    if (this.cannotSave(form, submit)) {
      return;
    }
    const part = this.part;
    const entry = { ...this.entry, description: this.entry.description.trim(), type: part.type };
    this.saving = true;
    this.entries.add(entry, this.account.id).subscribe(
      // My own list, because someone else's profile may be open by now
      (added) => this.account.me$.pipe(take(1)).subscribe((me) =>
        this.saved(this.adder, { [part.list]: [...me[part.list], added] }, part.added)),
      (error) => this.fail(error)
    );
  }

  private cannotSave(form: NgForm, submit: Event): boolean {
    this.saveProblem = '';
    if (form.invalid) {
      focusFirstProblem(submit);
    }
    return form.invalid || this.saving;
  }

  private saved(dialog: DialogComponent, change: Partial<User>, message: string): void {
    this.saving = false;
    this.account.update(change);
    if (dialog) {
      dialog.close();
    }
    this.toast.success(message);
  }

  private fail(error: any): void {
    this.saving = false;
    this.saveProblem = problemWith(error, 'This wasn’t saved. Please try again.');
  }

  private find(): Observable<User> {
    this.person = null;
    this.problem = null;
    return (this.mine ? this.account.load() : this.someoneElse(this.id)).pipe(
      catchError((error) => {
        if (!this.person) {
          this.problem = error && error.status === 404 ? 'missing' : 'failed';
        }
        return EMPTY;
      })
    );
  }

  /** People show more to their connections, so a profile is loaded again once we are connected. */
  private someoneElse(id: number): Observable<User> {
    const latest = this.recent.load(`person.${id}`, this.users.getOtherUser(String(this.account.id), String(id)));
    const connected = this.account.me$.pipe(map((me) => linkBetween(me, id).state === 'connected'), distinctUntilChanged(), skip(1));
    return merge(latest, connected.pipe(switchMap(() => latest)));
  }
}
