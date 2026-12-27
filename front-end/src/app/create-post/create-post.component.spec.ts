import { TestBed } from '@angular/core/testing';
import { nothingElseSent, Page, play, sent, setUp, signIn, toast } from '../../testing/page';
import { photo } from '../../testing/samples';
import { CreatePostComponent } from './create-post.component';

describe('CreatePostComponent', () => {
  let page: Page;

  beforeEach(() => {
    signIn(1, 'PROFESSIONAL');
    setUp([], [CreatePostComponent]);
  });

  it('counts what is left and waits for something to share', play(() => {
    page = new Page(CreatePostComponent).settle().type('Write a post', '   ');
    expect(page.control('Share').disabled).toBeTrue();
    page.type('Write a post', 'Hello');
    expect(page.text).toContain('250 left');
    expect(page.control('Share').disabled).toBeFalse();
    nothingElseSent();
  }));

  it('starts over after a post is shared', play(() => {
    page = new Page(CreatePostComponent).settle().type('Write a post', 'We shipped it').press('Share');
    expect(page.text).toContain('Sharing');
    expect(page.field('Write a post').readOnly).toBeTrue();
    page.answer('POST', '/in/1/feed/new-post', null);
    expect(toast()).toBe('Post shared');
    expect(page.field('Write a post').value).toBe('');
  }));

  it('keeps the words when they couldn’t be shared', play(() => {
    page = new Page(CreatePostComponent).settle().type('Write a post', 'We shipped it').press('Share').refuse('POST', '/in/1/feed/new-post');
    expect(toast()).toBe('Your post wasn’t shared. Please try again.');
    expect(page.field('Write a post').value).toBe('We shipped it');
    page.press('Share').refuse('POST', '/in/1/feed/new-post', 400, 'Photos need to be JPEG or PNG');
    expect(toast()).toBe('Photos need to be JPEG or PNG');
  }));

  it('takes only JPEG and PNG photos, and sends them along', async () => {
    let form: FormData;
    play(() => {
      page = new Page(CreatePostComponent).settle().choose('Add photos', photo('one.png'), photo('two.gif', 'image/gif'), photo('three.jpg', 'image/jpeg'));
      expect(page.text).toContain('Photos need to be JPEG or PNG');
      page.press('Remove photo 1').type('Write a post', '  With a photo ').press('Share');
      expect(page.control('Remove photo 1')).toBeUndefined();
      const request = sent('POST', '/in/1/feed/new-post');
      form = request.request.body;
      request.flush(null);
      page.settle();
      expect(page.all('img')).toEqual([]);
    })();
    expect((form.getAll('imageFile') as File[]).map((file) => file.type)).toEqual(['image/jpeg']);
    expect(await new Response(form.get('object') as Blob).json()).toEqual({ content: 'With a photo' });
  });
});
