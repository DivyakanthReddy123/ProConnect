import { Picture } from '../model/picture';
import { fitPhoto, isPhoto, pictureUrl, unpackPicture } from './pictures';

const picture = (more: Partial<Picture>): Picture => ({ id: 1, name: 'photo', type: 'image/png', bytes: 'AAAA', compressed: false, ...more } as Picture);

describe('pictures', () => {
  it('shows JPEG and PNG pictures that are ready', () => {
    expect(pictureUrl(picture({ type: 'image/jpeg' }))).toBe('data:image/jpeg;base64,AAAA');
    expect(pictureUrl(picture({ compressed: true }))).toBeNull();
    expect(pictureUrl(picture({ type: 'image/svg+xml' }))).toBeNull();
    expect(pictureUrl(null)).toBeNull();
  });

  it('unpacks a picture that arrives packed', async () => {
    const packed = await pack('a tiny picture');
    const url = await unpackPicture(picture({ id: 2, bytes: packed, compressed: true }));
    expect(await (await fetch(url)).text()).toBe('a tiny picture');
  });

  it('gives up quietly on a picture it cannot unpack', async () => {
    expect(await unpackPicture(picture({ id: 3, compressed: true }))).toBeNull();
    expect(await unpackPicture(picture({ id: 4, type: 'text/html', compressed: true }))).toBeNull();
    expect(await unpackPicture(null)).toBeNull();
  });

  it('takes JPEG and PNG photos', () => {
    expect(isPhoto(new File([], 'me.jpg', { type: 'image/jpeg' }))).toBeTrue();
    expect(isPhoto(new File([], 'me.heic', { type: 'image/heic' }))).toBeFalse();
  });

  it('leaves a small photo as it is and makes a large one fit', async () => {
    const small = new File(['small'], 'small.png', { type: 'image/png' });
    expect(await fitPhoto(small)).toBe(small);

    const large = await photo(2400, 1800);
    expect(large.size).toBeGreaterThan(200 * 1000);
    const fitted = await fitPhoto(large);
    expect(fitted.size).toBeLessThan(200 * 1000);
    expect([fitted.name, fitted.type]).toEqual(['holiday.jpg', 'image/jpeg']);
  });
});

/** Packs text the way the server packs pictures. */
async function pack(text: string): Promise<string> {
  const stream = (new Blob([text]) as any).stream().pipeThrough(new (window as any).CompressionStream('deflate'));
  const bytes = new Uint8Array(await new Response(stream).arrayBuffer());
  return btoa(String.fromCharCode(...Array.from(bytes)));
}

/** A picture with enough going on to be large. */
function photo(width: number, height: number): Promise<File> {
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [width, height];
  const paper = canvas.getContext('2d');
  for (let spot = 0; spot < 3000; spot++) {
    paper.fillStyle = `hsl(${spot * 7 % 360}, 60%, ${30 + spot % 50}%)`;
    paper.beginPath();
    paper.arc(spot * 97 % width, spot * 61 % height, 20 + spot % 90, 0, 7);
    paper.fill();
  }
  return new Promise((done) => canvas.toBlob((blob) => done(new File([blob], 'holiday.png', { type: 'image/png' }))));
}
