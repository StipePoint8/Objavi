import {
  mediaUrl,
  money,
  type Media,
  type Draft,
  type Salon,
  type Service,
} from './types';
import { download } from './client';
type Options = {
  media: Media;
  draft: Draft;
  salon: Salon;
  service: Service;
  story: boolean;
};
async function setup(o: Options) {
  const img = new Image();
  img.src = mediaUrl(o.media);
  await img.decode();
  await document.fonts.ready;
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = o.story ? 1920 : 1350;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Ovaj preglednik ne podržava izvoz slike.');
  return { img, canvas, ctx };
}
function fitted(ctx: CanvasRenderingContext2D, text: string, max: number) {
  if (ctx.measureText(text).width <= max) return text;
  let value = text;
  while (value.length && ctx.measureText(value + '…').width > max)
    value = value.slice(0, -1);
  return value + '…';
}
function headline(
  ctx: CanvasRenderingContext2D,
  text: string,
  y: number,
  minimal: boolean,
) {
  const max = 940;
  for (let font = minimal ? 56 : 65; font >= 36; font -= 2) {
    ctx.font = font + 'px Georgia';
    const words = text.split(/\s+/);
    const lines: string[] = [];
    let current = '';
    for (const word of words) {
      const next = current ? current + ' ' + word : word;
      if (current && ctx.measureText(next).width > max) {
        lines.push(current);
        current = word;
      } else current = next;
    }
    if (current) lines.push(current);
    if (
      lines.length <= 2 &&
      lines.every((line) => ctx.measureText(line).width <= max)
    ) {
      lines.forEach((line, i) =>
        ctx.fillText(line, 64, y - (lines.length - 1 - i) * (font + 8)),
      );
      return;
    }
  }
  ctx.fillText(fitted(ctx, text, max), 64, y);
}
function draw(
  ctx: CanvasRenderingContext2D,
  canvas: HTMLCanvasElement,
  img: HTMLImageElement,
  o: Options,
  progress = 0,
) {
  const w = canvas.width,
    h = canvas.height;
  const plum = o.salon.brand === 'forest' ? '#365845' : '#613D53';
  const dark = o.draft.layout === 'bold';
  ctx.fillStyle = dark ? plum : '#FBF7F2';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = dark ? '#FBF7F2' : plum;
  ctx.textAlign = 'left';
  ctx.font = '34px Arial';
  ctx.fillText(fitted(ctx, o.salon.name, 600), 64, 75);
  ctx.textAlign = 'right';
  ctx.font = '26px Arial';
  ctx.fillText(fitted(ctx, o.salon.city, 290), 1016, 75);
  const minimal = o.draft.layout === 'minimal';
  const box = {
    x: minimal ? 100 : 48,
    y: 130,
    w: minimal ? 880 : 984,
    h: h - 530,
  };
  ctx.save();
  ctx.beginPath();
  ctx.rect(box.x, box.y, box.w, box.h);
  ctx.clip();
  const scale =
    Math.min(box.w / img.width, box.h / img.height) * (1 + progress * 0.018);
  const iw = img.width * scale,
    ih = img.height * scale;
  ctx.drawImage(
    img,
    box.x + (box.w - iw) / 2,
    box.y + (box.h - ih) / 2,
    iw,
    ih,
  );
  ctx.restore();
  ctx.textAlign = 'left';
  ctx.fillStyle = dark ? '#FBF7F2' : plum;
  headline(ctx, o.draft.title, h - 260, minimal);
  ctx.font = '32px Arial';
  const service =
    o.service.name.length > 44
      ? o.service.name.slice(0, 43) + '…'
      : o.service.name;
  ctx.fillText(
    fitted(ctx, service + ' · ' + money(o.service.price), 940),
    64,
    h - 193,
  );
  ctx.font = '28px Arial';
  ctx.fillText('Provjerite slobodne termine', 64, h - 118);
  ctx.fillStyle = dark ? '#D9C3CF' : '#78616F';
  ctx.font = '22px Arial';
  ctx.fillText(
    o.media.demo
      ? 'Ilustrativni primjer · nije stvarni rad salona'
      : 'Rezervacije putem profila salona',
    64,
    h - 55,
  );
}
export async function exportImage(o: Options) {
  const { img, canvas, ctx } = await setup(o);
  draw(ctx, canvas, img, o);
  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('Slika nije izrađena.'))),
      'image/png',
    ),
  );
  download(blob, 'objavi-' + (o.story ? 'story' : 'objava') + '.png');
}
export async function exportMotion(
  o: Options,
  onProgress: (n: number) => void,
) {
  if (!globalThis.MediaRecorder || !HTMLCanvasElement.prototype.captureStream)
    throw new Error(
      'Izvoz kratkog videa dostupan je u preglednicima koji podržavaju snimanje platna. Možete preuzeti sliku.',
    );
  const { img, canvas, ctx } = await setup({ ...o, story: true });
  const mime = [
    'video/webm;codecs=vp9',
    'video/webm;codecs=vp8',
    'video/mp4',
  ].find((m) => MediaRecorder.isTypeSupported(m));
  if (!mime)
    throw new Error('Preglednik ne podržava izvoz videa. Preuzmite sliku.');
  draw(ctx, canvas, img, { ...o, story: true });
  const stream = canvas.captureStream(30),
    recorder = new MediaRecorder(stream, {
      mimeType: mime,
      videoBitsPerSecond: 10000000,
    }),
    chunks: Blob[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data.size) chunks.push(e.data);
  };
  const done = new Promise<Blob>((resolve, reject) => {
    recorder.onstop = () => resolve(new Blob(chunks, { type: mime }));
    recorder.onerror = () => reject(new Error('Izrada videa nije uspjela.'));
  });
  let recordingError: unknown;
  const finished = done.catch((e) => {
    recordingError = e;
    return null;
  });
  try {
    recorder.start();
    const started = performance.now();
    await new Promise<void>((resolve) => {
      const tick = () => {
        const p = Math.min(1, (performance.now() - started) / 10000);
        draw(ctx, canvas, img, { ...o, story: true }, p);
        onProgress(Math.round(p * 100));
        if (p < 1) requestAnimationFrame(tick);
        else resolve();
      };
      tick();
    });
    if (recorder.state !== 'inactive') recorder.stop();
    const blob = await finished;
    if (recordingError) throw recordingError;
    if (!blob?.size) throw new Error('Video nije izrađen.');
    download(blob, 'objavi-video.' + (mime.includes('mp4') ? 'mp4' : 'webm'));
  } finally {
    if (recorder.state !== 'inactive') recorder.stop();
    stream.getTracks().forEach((t) => t.stop());
  }
}
