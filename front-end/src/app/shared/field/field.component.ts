import { AfterContentInit, AfterViewChecked, ChangeDetectionStrategy, Component, ContentChild, ElementRef, HostListener, Input, Optional } from '@angular/core';
import { NgForm, NgModel } from '@angular/forms';

let made = 0;

/**
 * A label, its input and what is wrong with it. Put any ngModel control inside.
 * Problems show once the form is sent, or once someone has typed something and moved on.
 */
@Component({
  selector: 'app-field',
  template: `
    <div class="field">
      <label class="label" [attr.for]="id">{{ label }} <small *ngIf="note">{{ note }}</small></label>
      <ng-content></ng-content>
      <p class="hint" *ngIf="hint && !error" [id]="id + '-hint'">{{ hint }}</p>
      <p class="error" *ngIf="error" [id]="id + '-error'">{{ error }}</p>
    </div>`,
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class FieldComponent implements AfterContentInit, AfterViewChecked {
  @Input() label = '';
  @Input() note = '';
  @Input() hint = '';
  /** Said when a required field is empty. */
  @Input() missing = 'Please fill this in';
  /** Said when the text is not in the right form. */
  @Input() wrong = 'Please check this';
  /** A problem only the page can see, such as two passwords that differ. */
  @Input() problem = '';

  @ContentChild(NgModel) private model: NgModel;
  @ContentChild(NgModel, { read: ElementRef }) private control: ElementRef<HTMLElement>;
  readonly id = `field-${++made}`;
  /** Someone was here and has moved on. */
  private left = false;
  private leaving: number;

  constructor(@Optional() private form: NgForm) {}

  /** A message moves what is below it, so it waits until a click on the next button has landed. */
  @HostListener('focusout')
  leave(): void {
    this.leaving = window.setTimeout(() => this.left = true, 250);
  }

  @HostListener('focusin')
  enter(): void {
    clearTimeout(this.leaving);
    this.left = !!this.error;
  }

  ngAfterContentInit(): void {
    this.control.nativeElement.id = this.id;
  }

  ngAfterViewChecked(): void {
    const about = this.error ? 'error' : this.hint ? 'hint' : null;
    this.mark('aria-invalid', this.error ? 'true' : null);
    this.mark('aria-describedby', about && `${this.id}-${about}`);
  }

  get error(): string {
    const asked = this.form && this.form.submitted;
    if (this.problem) {
      return this.problem;
    }
    if (!this.model || !this.model.invalid || !(asked || (this.left && this.model.dirty))) {
      return '';
    }
    return this.model.errors.required ? this.missing : this.wrong;
  }

  private mark(name: string, value: string): void {
    const element = this.control.nativeElement;
    if (element.getAttribute(name) !== value) {
      value ? element.setAttribute(name, value) : element.removeAttribute(name);
    }
  }
}
