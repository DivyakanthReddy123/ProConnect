import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting, TestRequest } from '@angular/common/http/testing';
import { ChangeDetectionStrategy, Component, Type } from '@angular/core';
import { ComponentFixture, discardPeriodicTasks, fakeAsync, flush, TestBed, tick } from '@angular/core/testing';
import { Router, Routes } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';
import { take } from 'rxjs/operators';
import { User } from '../app/model/user';
import { AccountService } from '../app/services/account.service';
import { SharedModule } from '../app/shared/shared.module';
import { ToastService } from '../app/shared/toast/toast.service';
import { environment } from '../environments/environment';

/*
 * Lets a spec use a page the way people do: open an address, fill in a field by its label, press a button by its name.
 * The server is not there, so a spec answers for it.
 */

const SERVER = environment.apiUrl;

@Component({ selector: 'app-window', template: '<router-outlet></router-outlet>', changeDetection: ChangeDetectionStrategy.Eager, standalone: false })
class WindowComponent {}

@Component({ selector: 'app-another-page', template: 'Another page', changeDetection: ChangeDetectionStrategy.Eager, standalone: false })
export class AnotherPageComponent {}

/** Starts a spec with this member signed in, or with nobody. To call first: the services look when they are made. */
export function signIn(id?: number, ...roles: string[]): void {
  localStorage.clear();
  if (id) {
    localStorage.setItem('userDetails', JSON.stringify({ id, token: 'first token', roles }));
  }
}

/** Puts the pages and the parts they need together. Every other address leads to another page. */
export function setUp(routes: Routes, parts: Type<any>[]): void {
  TestBed.configureTestingModule({
    declarations: [WindowComponent, AnotherPageComponent, ...parts],
    imports: [
      SharedModule,
      RouterTestingModule.withRoutes([...routes, { path: '**', component: AnotherPageComponent }])
    ],
    providers: [provideHttpClient(), provideHttpClientTesting()]
  });
}

/** The steps of a spec, where time only passes when the page waits for it. */
export const play = (steps: () => void) => fakeAsync(() => {
  steps();
  flush();
  discardPeriodicTasks();
});

/** The one request that went to this address. */
export function sent(method: string, path: string): TestRequest {
  return TestBed.inject(HttpTestingController).expectOne({ method, url: SERVER + path });
}

/** Fails when there is a request nobody asked about. */
export function nothingElseSent(): void {
  TestBed.inject(HttpTestingController).verify();
}

/** The short message on screen. */
export function toast(): string {
  let text: string = null;
  TestBed.inject(ToastService).toast$.pipe(take(1)).subscribe((message) => text = message && message.text);
  return text;
}

export class Page {
  private readonly fixture: ComponentFixture<any>;

  constructor(root: Type<any> = WindowComponent) {
    this.fixture = TestBed.createComponent(root);
  }

  get address(): string {
    return TestBed.inject(Router).url;
  }

  /** What someone can read on it. */
  get text(): string {
    return this.fixture.nativeElement.innerText.replace(/\s+/g, ' ').trim();
  }

  visit(address: string): this {
    this.fixture.ngZone.run(() => TestBed.inject(Router).navigateByUrl(address));
    return this.settle();
  }

  /** Lets everything happen that was waiting to. */
  settle(time = 0): this {
    this.fixture.detectChanges();
    tick(time);
    this.fixture.detectChanges();
    // A page that just opened fills its fields, or sends people on, a moment later
    tick();
    this.fixture.detectChanges();
    return this;
  }

  /** Answers a request the page sent. */
  answer(method: string, path: string, body: any): this {
    sent(method, path).flush(body);
    return this.settle();
  }

  refuse(method: string, path: string, status = 500, message = ''): this {
    sent(method, path).flush({ message }, { status, statusText: 'No' });
    return this.settle();
  }

  /** The member's own record, which the menu loads on every page. */
  load(me: User): this {
    TestBed.inject(AccountService).refresh().subscribe();
    return this.answer('GET', `/in/${me.id}`, me);
  }

  find(selector: string): HTMLElement {
    return this.fixture.nativeElement.querySelector(selector);
  }

  all(selector: string): HTMLElement[] {
    return Array.from(this.fixture.nativeElement.querySelectorAll(selector));
  }

  /** What the elements say, in the order they are on the page. */
  texts(selector: string): string[] {
    return this.all(selector).map(words);
  }

  /** The button or link with this name. */
  control(name: string): HTMLButtonElement {
    return this.all('button, a').find((element) => inReach(element) && nameOf(element) === name) as HTMLButtonElement;
  }

  press(name: string): this {
    const control = this.control(name);
    if (!control) {
      throw new Error(`Nothing on the page is called “${name}”`);
    }
    control.click();
    return this.settle();
  }

  /** The field with this label. */
  field(name: string): HTMLInputElement {
    const labels = this.all('label').filter(inReach) as HTMLLabelElement[];
    const label = labels.find((each) => words(each) === name) || labels.find((each) => words(each).startsWith(name));
    const field = label ? label.control : this.find(`[aria-label="${name}"]`);
    if (!field) {
      throw new Error(`No field on the page is called “${name}”`);
    }
    return field as HTMLInputElement;
  }

  /** Chooses files, which scripts can only do this way. */
  choose(name: string, ...files: File[]): this {
    const chosen = new DataTransfer();
    files.forEach((file) => chosen.items.add(file));
    const field = this.field(name);
    field.files = chosen.files;
    field.dispatchEvent(new Event('change'));
    return this.settle();
  }

  type(name: string, value: string): this {
    const field = this.field(name);
    field.value = value;
    field.dispatchEvent(new Event(field.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
    return this.settle();
  }

  /** What is wrong with a field, as a screen reader says it. */
  problemWith(name: string): string {
    const field = this.field(name);
    const about = field.getAttribute('aria-invalid') && document.getElementById(field.getAttribute('aria-describedby'));
    return about ? words(about) : '';
  }
}

/** Not in a dialog that is still closed. */
const inReach = (element: HTMLElement): boolean => !element.closest('dialog:not([open])');
const words = (element: HTMLElement): string => element.textContent.replace(/\s+/g, ' ').trim();
const nameOf = (element: HTMLElement): string => element.getAttribute('aria-label') || words(element);
