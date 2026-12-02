import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const base = 'https://rayaruyi.com';
const files = [
  'room/assets/room.spz',
  ...['clock.wav', 'keys.wav', 'knob.wav', 'bowl.wav', 'food.wav',
      'blanket.mp3', 'room-tone.wav', 'kitchen.wav', 'birds.wav'].map(name => `audio/${name}`),
];
for (const path of files) {
  const response = await fetch(`${base}/${path}`);
  if (!response.ok) throw new Error(`${path}: HTTP ${response.status}`);
  const target = join('public', path.replace(/^room\//, ''));
  await mkdir(join(target, '..'), { recursive: true });
  await writeFile(target, Buffer.from(await response.arrayBuffer()));
  console.log(`Saved ${target}`);
}
