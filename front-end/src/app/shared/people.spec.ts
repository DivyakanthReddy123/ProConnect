import { asked, askedBy, person } from '../../testing/samples';
import { connectionsOf, fullName, initials, linkBetween, matchPeople, peopleToMeet, requestsTo, roleLine } from './people';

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

  it('suggests people my connections know, the best known first', () => {
    const [ben, sofia] = [person(7, 'Ben Carter'), person(8, 'Sofia Rossi')];
    const network = [
      person(2, 'Priya Nair', { usersFollowing: [asked(20, ben, true), asked(21, sofia, true), asked(22, tomas, true)], userFollowedBy: [askedBy(23, me, true)] }),
      person(6, 'Ana Diaz', { usersFollowing: [asked(24, sofia, true), asked(25, person(9, 'Leo Park'))] })
    ];
    // Not Tomas, who was asked already, and not Leo, who has not accepted
    expect(peopleToMeet(me, network)).toEqual([{ user: sofia, shared: 2 }, { user: ben, shared: 1 }]);
  });

  describe('search', () => {
    const jose = person(1, 'José García', { currentJob: 'Data engineer', city: 'Porto' });
    const joan = person(2, 'Joan Miles', { currentCompany: 'Northwind' });
    const all = [jose, joan, jose];
    const found = (query: string) => matchPeople(all, query).map(fullName);

    it('looks at the start of every word, with or without accents', () => {
      expect(found('jo')).toEqual(['Joan Miles', 'José García']);
      expect(found('garcia data')).toEqual(['José García']);
      expect(found('north')).toEqual(['Joan Miles']);
      expect(found('wind')).toEqual([]);
    });

    it('forgives one slip of the finger in a name', () => {
      expect(found('Gracia')).toEqual(['José García']);
      expect(found('Milse')).toEqual(['Joan Miles']);
      expect(found('Millers')).toEqual([]);
    });
  });
});
