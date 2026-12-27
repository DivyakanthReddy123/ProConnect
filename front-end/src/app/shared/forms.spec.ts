import { problemWith } from './forms';

describe('problemWith', () => {
  it('uses the server’s own words when it has some', () => {
    expect(problemWith({ status: 400, error: { message: 'Email exists already!' } }, 'Please try again.')).toBe('Email exists already!');
    expect(problemWith({ status: 503, error: { message: 'There are no emails yet.' } }, 'Please try again.')).toBe('There are no emails yet.');
  });

  it('never shows an address, a code or a crash', () => {
    expect(problemWith({ status: 404, message: 'Http failure response for https://…: 404' }, 'Please try again.')).toBe('Please try again.');
    expect(problemWith({ status: 500, error: { message: 'NullPointerException' } }, 'Please try again.')).toBe('Please try again.');
  });

  it('says when the server can’t be reached', () => {
    expect(problemWith({ status: 0 }, 'Please try again.')).toContain('can’t be reached');
  });
});
