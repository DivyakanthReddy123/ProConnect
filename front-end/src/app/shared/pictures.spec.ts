import { firstValueFrom } from 'rxjs';
import { fitPhoto, formWith, isPhoto } from './pictures';

describe('pictures', () => {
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

    const form = await firstValueFrom(formWith([small, large], { content: 'Hello' }));
    expect((form.getAll('imageFile') as File[]).map((file) => file.size)).toEqual([small.size, fitted.size]);
    expect(await new Response(form.get('object') as Blob).json()).toEqual({ content: 'Hello' });
  });
});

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
