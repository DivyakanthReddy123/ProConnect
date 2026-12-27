import { tick } from '@angular/core/testing';
import { NEVER, of, Subject } from 'rxjs';
import { play } from '../../testing/page';
import { RecentService } from './recent.service';

describe('RecentService', () => {
  let recent: RecentService;
  let shown: string[];
  const show = (list: string) => shown.push(list);

  beforeEach(() => {
    recent = new RecentService();
    shown = [];
  });

  it('shows a list as it was last time, then brings it up to date', () => {
    recent.load('jobs', of('one job')).subscribe(show);
    expect(shown).toEqual(['one job']);

    const server = new Subject<string>();
    recent.load('jobs', server).subscribe(show);
    expect(shown).toEqual(['one job', 'one job']);
    server.next('two jobs');
    expect(shown).toEqual(['one job', 'one job', 'two jobs']);
  });

  it('gives up after 20 seconds, so a page can offer to try again', play(() => {
    let failed = false;
    recent.load('jobs', NEVER).subscribe({ error: () => failed = true });
    tick(19000);
    expect(failed).toBeFalse();
    tick(1000);
    expect(failed).toBeTrue();
  }));
});
