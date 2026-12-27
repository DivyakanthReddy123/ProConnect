import { Picture } from '../model/picture';

const SHOWN = ['image/png', 'image/jpeg'];
const unpacked = new Map<string, Promise<string>>();

/** An address an <img> can show, or null when the picture is missing, packed or of another type. */
export function pictureUrl(picture: Picture): string {
  const ready = picture && picture.bytes && !picture.compressed && SHOWN.indexOf(picture.type) !== -1;
  return ready ? `data:${picture.type};base64,${picture.bytes}` : null;
}

/**
 * People inside comments, alerts and connections arrive with their photo still packed.
 * Unpacks it in the browser, once per photo; null where the browser cannot.
 */
export function unpackPicture(picture: Picture): Promise<string> {
  const Unpacker = (window as any).DecompressionStream;
  if (!picture || !picture.bytes || !Unpacker || SHOWN.indexOf(picture.type) === -1) {
    return Promise.resolve(null);
  }
  const key = `${picture.id}:${picture.bytes.length}`;
  if (!unpacked.has(key)) {
    const bytes = Uint8Array.from(atob(picture.bytes), (letter) => letter.charCodeAt(0));
    const stream = (new Blob([bytes]) as any).stream().pipeThrough(new Unpacker('deflate'));
    unpacked.set(key, new Response(stream).blob()
      .then((blob) => blob.size ? URL.createObjectURL(blob.slice(0, blob.size, picture.type)) : null)
      .catch(() => null));
  }
  return unpacked.get(key);
}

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
