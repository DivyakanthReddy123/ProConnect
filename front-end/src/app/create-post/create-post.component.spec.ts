import { TestBed } from '@angular/core/testing';
import { nothingElseSent, Page, play, sent, setUp, signIn, toast } from '../../testing/page';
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
  }));

  it('takes only JPEG and PNG photos, and sends them along', async () => {
    const composer = TestBed.createComponent(CreatePostComponent).componentInstance;
    const files = [new File(['one'], 'one.png', { type: 'image/png' }), new File(['two'], 'two.gif', { type: 'image/gif' })];
    await composer.addPhotos({ files, value: '' } as any);
    expect(composer.problem).toBe('Photos need to be JPEG or PNG');

    composer.content = '  With a photo ';
    composer.share();
    const form: FormData = sent('POST', '/in/1/feed/new-post').request.body;
    expect(form.getAll('imageFile').length).toBe(1);
    expect((await new Response(form.get('object') as Blob).json()).content).toBe('With a photo');
  });
});
