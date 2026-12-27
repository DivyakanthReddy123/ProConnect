import { defer, Observable } from 'rxjs';

const SHOWN = ['image/png', 'image/jpeg'];

export const isPhoto = (file: File): boolean => SHOWN.indexOf(file.type) !== -1;

/** The server has room for 200 kB per picture. */
const LARGEST = 190 * 1000;
const TRIES = [{ side: 1400, quality: .84 }, { side: 1200, quality: .76 }, { side: 960, quality: .7 }, { side: 640, quality: .6 }];

/** Makes a photo small enough to send. Phones take photos many times larger than the server can keep. */
export async function fitPhoto(file: File): Promise<File> {
  if (file.size <= LARGEST) {
    return file;
  }
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    for (const { side, quality } of TRIES) {
      const smaller = await redraw(image, side, quality);
      if (smaller && smaller.size <= LARGEST) {
        return new File([smaller], file.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' });
      }
    }
    return file;
  } catch {
    return file;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** What to send for these photos, each made small enough, and for what they belong to. */
export const formWith = (photos: File[], about?: any): Observable<FormData> => defer(async () => {
  const form = new FormData();
  for (const photo of photos) {
    form.append('imageFile', await fitPhoto(photo), 'photo');
  }
  if (about) {
    form.append('object', new Blob([JSON.stringify(about)], { type: 'application/json' }));
  }
  return form;
});

function redraw(image: HTMLImageElement, side: number, quality: number): Promise<Blob> {
  const scale = Math.min(1, side / Math.max(image.naturalWidth, image.naturalHeight));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(image.naturalWidth * scale);
  canvas.height = Math.round(image.naturalHeight * scale);
  const paper = canvas.getContext('2d');
  paper.fillStyle = '#fff';
  paper.fillRect(0, 0, canvas.width, canvas.height);
  paper.drawImage(image, 0, 0, canvas.width, canvas.height);
  return new Promise((done) => canvas.toBlob(done, 'image/jpeg', quality));
}
