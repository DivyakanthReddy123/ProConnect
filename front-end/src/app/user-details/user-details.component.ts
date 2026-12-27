import { Component, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { NgForm } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { EMPTY, Observable, Subscription } from 'rxjs';
import { catchError, distinctUntilChanged, map, switchMap, take } from 'rxjs/operators';
import { SkillsAndExperience } from '../model/skills-experience';
import { User } from '../model/user';
import { AccountService } from '../services/account.service';
import { RecentService } from '../services/recent.service';
import { SkillsExperienceService } from '../services/skills-experience.service';
import { UserService } from '../services/user.service';
import { DialogComponent } from '../shared/dialog/dialog.component';
import { focusFirstProblem, problemWith } from '../shared/forms';
import { connectionsOf, linkBetween } from '../shared/people';
import { ToastService } from '../shared/toast/toast.service';
import { contactOf, isRecruiter, ProfilePart, PROFILE_PARTS, visibleEntries } from './profile-parts';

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
        return this.find();
      })
    ).subscribe((person) => this.person = person);
  }

  ngOnDestroy(): void {
    this.subscription.unsubscribe();
  }

  again(): void {
    this.find().subscribe((person) => this.person = person);
  }

  connections(person: User, me: User): string {
    const theirs = connectionsOf(person);
    const all = `${theirs.length} connection${theirs.length === 1 ? '' : 's'}`;
    const known = new Set(this.mine || !me ? [] : connectionsOf(me).map((user) => user.id));
    const shared = theirs.filter((user) => known.has(user.id)).length;
    return shared ? `${all}, ${shared} shared` : all;
  }

  visible(part: ProfilePart, me: User): SkillsAndExperience[] {
    return visibleEntries(this.person, part, this.mine, linkBetween(me, this.person.id).state === 'connected');
  }

  isEmpty(me: User): boolean {
    return !this.mine && this.parts.every((part) => !this.visible(part, me).length);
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
    this.entries.addSkill(entry, this.account.id).subscribe(
      // My own list, because someone else's profile may be open by now
      () => this.account.me$.pipe(take(1)).subscribe((me) =>
        this.saved(this.adder, { [part.list]: [...(me[part.list] || []), entry] }, part.added)),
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
    const person$ = this.mine ? this.account.load()
      : this.recent.load(`person.${this.id}`, this.users.getOtherUser(String(this.account.id), String(this.id)));
    return person$.pipe(
      catchError((error) => {
        if (!this.person) {
          this.problem = error && error.status === 404 ? 'missing' : 'failed';
        }
        return EMPTY;
      })
    );
  }
}
