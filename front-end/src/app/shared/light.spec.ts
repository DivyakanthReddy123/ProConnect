import { asked, at, chat, job, message, person, post } from '../../testing/samples';
import { lightChat, lightJob, lightNeighbor, lightPost, lightUser } from './light';

describe('light', () => {
  const priya = person(2, 'Priya Nair', { chats: [chat(1, [], [])], usersFollowing: [asked(3, person(4, 'Grace Kim'))] });

  it('keeps who someone is and lets the rest go', () => {
    const light = lightUser(priya);
    expect(light.name).toBe('Priya');
    expect(light.chats).toBeUndefined();
    expect(light.usersFollowing).toBeUndefined();
    expect(lightUser(null)).toBeNull();
  });

  it('keeps who a neighbor knows, but not who those people know', () => {
    const light = lightNeighbor(person(5, 'Omar Haddad', { usersFollowing: [asked(6, priya, true)] }));
    expect(light.usersFollowing[0].userFollowed.name).toBe('Priya');
    expect(light.usersFollowing[0].userFollowed.usersFollowing).toBeUndefined();
    expect(light.userFollowedBy).toEqual([]);
  });

  it('lightens everyone around a post and a job', () => {
    const comment = { id: 1, content: 'Congratulations!', timestamp: at(1), userMadeBy: priya, post: null };
    const light = lightPost(post(1, 'We shipped it', priya, { comments: [comment], pictures: null }));
    expect(light.owner.chats).toBeUndefined();
    expect(light.comments[0].userMadeBy.chats).toBeUndefined();
    expect(light.pictures).toEqual([]);

    const opening = lightJob({ ...job(1, 'Designer', { userMadeBy: priya, usersApplied: [priya] }), recommendedTo: [priya] } as any) as any;
    expect(opening.userMadeBy.chats).toBeUndefined();
    expect(opening.usersApplied[0].chats).toBeUndefined();
    expect(opening.recommendedTo).toBeUndefined();
  });

  it('puts a conversation in the order it was written', () => {
    const light = lightChat(chat(1, [priya], [message(8, 'And you?', priya), message(7, 'Hello', priya)]));
    expect(light.messages.map((each) => each.content)).toEqual(['Hello', 'And you?']);
    expect(light.messages[0].userMadeBy).toEqual({ id: 2 } as any);
  });
});
