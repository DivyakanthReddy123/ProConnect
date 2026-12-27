import { asked, job, person } from '../../testing/samples';
import { lightJob, lightUser } from './light';

describe('light', () => {
  const priya = person(2, 'Priya Nair', { usersFollowing: [asked(3, person(4, 'Grace Kim'))] });

  it('keeps who someone is and lets the rest go', () => {
    const light = lightUser(priya);
    expect(light.name).toBe('Priya');
    expect(light.usersFollowing).toBeUndefined();
    expect(lightUser(null)).toBeNull();
  });

  it('lightens everyone around a job', () => {
    const opening = lightJob({ ...job(1, 'Designer', { userMadeBy: priya, usersApplied: [priya] }), recommendedTo: [priya] } as any) as any;
    expect(opening.userMadeBy.usersFollowing).toBeUndefined();
    expect(opening.usersApplied[0].usersFollowing).toBeUndefined();
    expect(opening.recommendedTo).toBeUndefined();
  });
});
