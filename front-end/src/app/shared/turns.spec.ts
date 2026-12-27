import { flush } from '@angular/core/testing';
import { play } from '../../testing/page';
import { Turns } from './turns';

describe('Turns', () => {
  let page: HTMLElement;
  let turns: Turns;
  let back: jasmine.Spy;
  let scroll: jasmine.Spy;
  const beOnPhone = (phone: boolean) => spyOnProperty(Turns.prototype, 'onPhone').and.returnValue(phone);

  beforeEach(() => {
    page = document.createElement('div');
    page.innerHTML = '<button class="job">A job</button><section tabindex="-1">Its details</section>';
    document.body.append(page);
    turns = new Turns(page);
    back = spyOn(history, 'back');
    scroll = spyOn(window, 'scrollTo') as jasmine.Spy;
  });

  afterEach(() => page.remove());

  it('takes a phone from the list to what was chosen, and back', play(() => {
    beOnPhone(true);
    turns.leaveList();
    turns.arrive(true, 'section');
    flush();
    expect(document.activeElement.tagName).toBe('SECTION');
    expect(turns.goBack()).toBeTrue();
    expect(back).toHaveBeenCalledTimes(1);

    turns.arrive(false, '.job');
    flush();
    expect(document.activeElement.className).toBe('job');
    expect(scroll).toHaveBeenCalledTimes(2);
  }));

  it('does not leave the site when the list was never on screen', () => {
    beOnPhone(true);
    expect(turns.goBack()).toBeFalse();
    expect(back).not.toHaveBeenCalled();
  });

  it('stays where it is on a wide screen, where both are in view', play(() => {
    beOnPhone(false);
    turns.leaveList();
    turns.arrive(true, 'section');
    flush();
    expect(scroll).not.toHaveBeenCalled();
    expect(turns.goBack()).toBeFalse();
  }));
});
