import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Page, play, setUp } from '../../../testing/page';
import { focusFirstProblem } from '../forms';

@Component({
  template: `
    <form #form="ngForm" (ngSubmit)="submit($event)" novalidate>
      <app-field label="Name" missing="Please enter your name" hint="As your friends know you">
        <input name="name" [(ngModel)]="name" required>
      </app-field>
      <app-field label="Email" wrong="Please enter an email" [problem]="problem">
        <input name="email" type="email" [(ngModel)]="email" email>
      </app-field>
      <button>Send</button>
    </form>`,
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
class FormComponent {
  name = '';
  email = '';
  problem = '';
  submit = focusFirstProblem;
}

describe('FieldComponent', () => {
  let page: Page;

  beforeEach(() => setUp([], [FormComponent]));

  const leave = (name: string) => page.field(name).dispatchEvent(new Event('focusout', { bubbles: true }));

  it('says nothing until there is a reason to', play(() => {
    page = new Page(FormComponent).settle();
    expect(page.problemWith('Name')).toBe('');
    expect(document.getElementById(page.field('Name').getAttribute('aria-describedby')).textContent).toBe('As your friends know you');

    leave('Name');
    page.settle(300);
    expect(page.problemWith('Name')).toBe('');
  }));

  it('says what is missing once the form is sent and goes to the first problem', play(() => {
    page = new Page(FormComponent).settle().type('Email', 'nobody').press('Send');
    expect(page.problemWith('Name')).toBe('Please enter your name');
    expect(page.problemWith('Email')).toBe('Please enter an email');
    expect(document.activeElement).toBe(page.field('Name'));

    page.type('Name', 'Maya');
    expect(page.problemWith('Name')).toBe('');
  }));

  it('waits until a click elsewhere has landed before it says what is wrong', play(() => {
    page = new Page(FormComponent).settle().type('Email', 'nobody');
    leave('Email');
    page.settle(200);
    expect(page.problemWith('Email')).toBe('');
    page.settle(100);
    expect(page.problemWith('Email')).toBe('Please enter an email');
  }));

  it('shows a problem only the page can see', play(() => {
    const fixture = TestBed.createComponent(FormComponent);
    fixture.componentInstance.problem = 'This email is taken';
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.error').textContent).toBe('This email is taken');
  }));
});
