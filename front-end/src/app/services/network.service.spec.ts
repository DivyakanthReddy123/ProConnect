import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { sent } from '../../testing/page';
import { link, person } from '../../testing/samples';
import { NetworkService } from './network.service';

describe('NetworkService', () => {
  const [me, priya] = [person(1, 'Maya Rao'), person(2, 'Priya Nair')];
  let api: NetworkService;
  let found: any;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    api = TestBed.inject(NetworkService);
  });

  it('gets the people I may know', () => {
    api.getSuggestions(1).subscribe((suggestions) => found = suggestions);
    sent('GET', '/in/1/network/suggestions').flush([{ user: priya, shared: 2 }]);
    expect(found).toEqual([{ user: priya, shared: 2 }]);
  });

  it('searches for words that are safe in an address', () => {
    api.search(1, 'josé garcía').subscribe((people) => found = people);
    sent('GET', '/in/1/search/jos%C3%A9%20garc%C3%ADa').flush([priya]);
    expect(found.length).toBe(1);
  });

  it('asks someone to connect and accepts a request', () => {
    api.connect(1, 2).subscribe((connection) => found = connection);
    sent('PUT', '/in/1/new-connection/2').flush(link(3, me, priya));
    expect(found.isAccepted).toBeFalse();
    api.accept(1, 4).subscribe((connection) => found = connection);
    sent('PUT', '/in/1/notifications/4/accept-connection').flush(link(4, priya, me, true));
    expect(found.isAccepted).toBeTrue();
  });
});
