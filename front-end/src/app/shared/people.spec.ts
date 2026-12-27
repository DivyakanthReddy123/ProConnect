import { asked, askedBy, person } from '../../testing/samples';
import { connectionsOf, fullName, initials, linkBetween, requestsTo, roleLine } from './people';

describe('people', () => {
  const priya = person(2, 'Priya Nair');
  const tomas = person(3, 'Tomas Berg');
  const grace = person(4, 'Grace Kim');
  const omar = person(5, 'Omar Haddad');
  const me = person(1, 'Maya Rao', {
    usersFollowing: [asked(10, priya, true), asked(11, tomas)],
    userFollowedBy: [askedBy(12, grace), askedBy(13, omar)]
  });

  it('writes a name without gaps', () => {
    expect(fullName(priya)).toBe('Priya Nair');
    expect(fullName(person(6, 'Cher'))).toBe('Cher');
    expect(fullName(null)).toBe('');
  });

  it('describes someone by their work, then by their city', () => {
    expect(roleLine(person(6, 'Ana Diaz', { currentJob: 'Designer', currentCompany: 'Fable Studio', city: 'Lisbon' }))).toBe('Designer, Fable Studio');
    expect(roleLine(person(6, 'Ana Diaz', { currentJob: ' ', city: 'Lisbon' }))).toBe('Lisbon');
    expect(roleLine(person(6, 'Ana Diaz'))).toBe('ProConnect member');
  });

  it('takes the first and the last initial', () => {
    expect(initials('Ana Maria Diaz')).toBe('AD');
    expect(initials('  cher ')).toBe('C');
    expect(initials('')).toBe('');
  });

  it('knows where two people stand', () => {
    expect(linkBetween(me, 1).state).toBe('self');
    expect(linkBetween(me, 2).state).toBe('connected');
    expect(linkBetween(me, 3).state).toBe('sent');
    expect(linkBetween(me, 4)).toEqual({ state: 'received', connectionId: 12 });
    expect(linkBetween(me, 9).state).toBe('none');
  });

  it('lists connections by name and requests with the latest first', () => {
    const popular = person(1, 'Maya Rao', { usersFollowing: [asked(10, tomas, true)], userFollowedBy: [askedBy(11, grace, true), askedBy(12, omar)] });
    expect(connectionsOf(popular)).toEqual([grace, tomas]);
    expect(requestsTo(me)).toEqual([omar, grace]);
  });
});
