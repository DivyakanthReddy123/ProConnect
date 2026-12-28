import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SharedModule } from './shared.module';

@Component({
  template: `
    <main tabindex="-1" appKeepFocus>
      <section *ngIf="here">
        <button *ngFor="let name of names" [disabled]="busy === name">{{ name }}</button>
        <span *ngIf="done" tabindex="-1">Request sent</span>
      </section>
      <button hidden>Not to be seen</button>
    </main>
    <button>Outside</button>`,
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
class ButtonsComponent {
  names = ['One', 'Two', 'Three'];
  here = true;
  done = false;
  busy = '';
}

describe('KeepFocusDirective', () => {
  let fixture: ComponentFixture<ButtonsComponent>;

  const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve));
  /** Browsers only forget the place once they have drawn the page again, which is certain when a second frame begins. */
  const change = async (what: Partial<ButtonsComponent>) => {
    Object.assign(fixture.componentInstance, what);
    fixture.detectChanges();
    await nextFrame();
    await nextFrame();
  };
  const go = (name: string, how = 'keydown') => {
    const button = Array.from<HTMLElement>(fixture.nativeElement.querySelectorAll('button')).find((each) => each.innerText === name);
    button.dispatchEvent(new Event(how, { bubbles: true }));
    button.focus();
  };
  const place = () => document.activeElement === document.body ? 'nowhere' : (document.activeElement as HTMLElement).innerText;

  beforeEach(() => {
    TestBed.configureTestingModule({ declarations: [ButtonsComponent], imports: [SharedModule] });
    fixture = TestBed.createComponent(ButtonsComponent);
    fixture.detectChanges();
  });

  it('goes on with what took the place of a button', async () => {
    go('Two');
    await change({ names: ['One', 'Three'] });
    expect(place()).toBe('Three');
    await change({ names: ['One'], done: true });
    expect(place()).toBe('Request sent');
  });

  it('goes back one when nothing comes next', async () => {
    go('Three');
    await change({ names: ['One', 'Two'] });
    expect(place()).toBe('Two');
  });

  it('comes back to a button that was busy for a moment, or to what is new before it', async () => {
    go('Two');
    await change({ busy: 'Two' });
    expect(place()).toBe('nowhere');
    await change({ busy: '' });
    expect(place()).toBe('Two');
    await change({ busy: 'Two' });
    await change({ busy: '', names: ['One', 'New', 'Two'] });
    expect(place()).toBe('New');
  });

  it('stays out of the way when someone uses a mouse, is somewhere else already or left the page', async () => {
    go('One', 'pointerdown');
    await change({ names: ['Two', 'Three', 'Four'] });
    expect(place()).toBe('nowhere');

    go('Two');
    go('Outside');
    await change({ names: ['Three', 'Four'] });
    expect(place()).toBe('Outside');

    go('Three');
    await change({ here: false });
    expect(place()).toBe('nowhere');
  });
});
