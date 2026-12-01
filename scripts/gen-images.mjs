// Generates one SVG illustration per tool category into public/img/tools/.
import fs from 'node:fs';

const CATS = {
  drills: ['🔩', '#1f6f5c', '#58b89a'],
  saws: ['🪚', '#9c4221', '#ed8936'],
  sanders: ['🧽', '#6b46c1', '#b794f4'],
  garden: ['🌿', '#2f855a', '#9ae6b4'],
  ladders: ['🪜', '#975a16', '#f6c56b'],
  cleaning: ['🧹', '#2b6cb0', '#90cdf4'],
  painting: ['🎨', '#b83280', '#fbb6ce'],
  measuring: ['📏', '#2c7a7b', '#81e6d9'],
  automotive: ['🚗', '#2d3748', '#a0aec0'],
  plumbing: ['🚰', '#2a4365', '#63b3ed'],
};

fs.mkdirSync('public/img/tools', { recursive: true });
for (const [cat, [emoji, c1, c2]] of Object.entries(CATS)) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="400" viewBox="0 0 640 400">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${c2}"/>
      <stop offset="1" stop-color="${c1}"/>
    </linearGradient>
    <pattern id="p" width="32" height="32" patternUnits="userSpaceOnUse">
      <circle cx="2" cy="2" r="2" fill="#fff" fill-opacity=".16"/>
    </pattern>
  </defs>
  <rect width="640" height="400" fill="url(#g)"/>
  <rect width="640" height="400" fill="url(#p)"/>
  <circle cx="520" cy="70" r="120" fill="#fff" fill-opacity=".10"/>
  <circle cx="90" cy="360" r="140" fill="#fff" fill-opacity=".08"/>
  <circle cx="320" cy="200" r="112" fill="#fff" fill-opacity=".92"/>
  <text x="320" y="238" font-size="112" text-anchor="middle" font-family="Segoe UI Emoji, Apple Color Emoji, Noto Color Emoji, sans-serif">${emoji}</text>
</svg>
`;
  fs.writeFileSync(`public/img/tools/${cat}.svg`, svg);
}
console.log('Generated', Object.keys(CATS).length, 'illustrations');
