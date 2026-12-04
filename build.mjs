import { mkdir, copyFile } from 'node:fs/promises';

const assets = ['index.html', 'aram.css', 'aram.js', 'flows.js', 'care.js', 'voice.js', 'profile.js'];
await mkdir('public', { recursive: true });
await Promise.all(assets.map(name => copyFile(name, 'public/' + name)));
