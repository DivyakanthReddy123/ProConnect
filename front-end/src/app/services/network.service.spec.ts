import { HttpClientTestingModule } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { sent } from '../../testing/page';
import { asked, person } from '../../testing/samples';
import { User } from '../model/user';
import { NetworkService } from './network.service';

describe('NetworkService', () => {
  const [priya, tomas] = [person(2, 'Priya Nair'), person(3, 'Tomas Berg')];
  let api: NetworkService;
  let people: User[];

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [HttpClientTestingModule] });
    api = TestBed.inject(NetworkService);
  });

  it('gets my connections along with who they know', () => {
    api.getNetwork(1).subscribe((found) => people = found);
    sent('GET', '/in/1/network').flush([{ ...priya, usersFollowing: [asked(9, tomas, true)] }]);
    expect(people[0].usersFollowing[0].userFollowed.name).toBe('Tomas');
  });

  it('searches for words that are safe in an address', () => {
    api.search(1, 'josé garcía').subscribe((found) => people = found);
    sent('GET', '/in/1/search/jos%C3%A9%20garc%C3%ADa').flush([priya]);
    expect(people.length).toBe(1);
  });

  it('asks someone to connect', () => {
    api.addNewConnection(1, 3).subscribe();
    expect(sent('PUT', '/in/1/new-connection/3')).toBeTruthy();
  });
});
