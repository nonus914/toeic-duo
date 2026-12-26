import fs from 'node:fs';
import path from 'node:path';

const dir = path.resolve('public/assets/icons');
fs.mkdirSync(dir, { recursive: true });

const icons = {
  flame: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><path d="M16.5 3c1.5 5 6.5 7.5 6.5 14a7 7 0 1 1-14 0c0-3.2 1.8-6.2 3.8-8.2-.2 2.4.8 3.8 2.2 4.2-.6-3.5-.3-7 1.5-10z" fill="#FF9600" stroke="#E07B00" stroke-width="1.6" stroke-linejoin="round"/><path d="M16 14c1.4 2 3 3.2 3 5.5a3 3 0 1 1-6 0c0-1.9 1.4-3.6 3-5.5z" fill="#FFC800"/></svg>',
  bolt: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><path d="M18.5 3L7 18h8l-1.5 11L25 14h-8l1.5-11z" fill="#1CB0F6" stroke="#1899D6" stroke-width="1.8" stroke-linejoin="round"/></svg>',
  target: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><circle cx="16" cy="16" r="12" fill="#FF4B4B" stroke="#EA2B2B" stroke-width="2"/><circle cx="16" cy="16" r="8" fill="#FFFFFF"/><circle cx="16" cy="16" r="4" fill="#FF4B4B"/></svg>',
  book: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><path d="M5 8a3 3 0 0 1 3-3h7v21H8a3 3 0 0 0-3 3V8z" fill="#1CB0F6" stroke="#1899D6" stroke-width="1.8" stroke-linejoin="round"/><path d="M27 8a3 3 0 0 0-3-3h-7v21h7a3 3 0 0 1 3 3V8z" fill="#58CC02" stroke="#46A302" stroke-width="1.8" stroke-linejoin="round"/></svg>',
  check: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><circle cx="16" cy="16" r="12" fill="#58CC02" stroke="#46A302" stroke-width="2"/><path d="M10 16.5l4 4 8-9" fill="none" stroke="#FFFFFF" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  cross: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><circle cx="16" cy="16" r="12" fill="#FF4B4B" stroke="#EA2B2B" stroke-width="2"/><path d="M11.5 11.5l9 9M20.5 11.5l-9 9" stroke="#FFFFFF" stroke-width="3.2" stroke-linecap="round"/></svg>',
  turtle: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><path d="M5 20c0-5.2 4.2-9.5 9.6-9.5S24 14.3 24 20H5z" fill="#1899D6"/><path d="M9 17h11M14.5 10.5V20" stroke="#DDF4FF" stroke-width="1.8" stroke-linecap="round"/><circle cx="26.5" cy="16.8" r="3.2" fill="#1CB0F6"/><circle cx="27.4" cy="16" r="0.8" fill="#FFFFFF"/><rect x="7" y="20" width="4" height="4.2" rx="1.6" fill="#1CB0F6"/><rect x="18" y="20" width="4" height="4.2" rx="1.6" fill="#1CB0F6"/></svg>',
  speaker: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><path d="M6 12h6l7-5v18l-7-5H6z" fill="#1CB0F6" stroke="#1899D6" stroke-width="1.8" stroke-linejoin="round"/><path d="M23 11.5a6.5 6.5 0 0 1 0 9M26 8.5a11 11 0 0 1 0 15" fill="none" stroke="#1CB0F6" stroke-width="2.4" stroke-linecap="round"/></svg>',
  unmute: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><path d="M6 12h6l7-5v18l-7-5H6z" fill="#1CB0F6" stroke="#1899D6" stroke-width="1.8" stroke-linejoin="round"/><path d="M23 11.5a6.5 6.5 0 0 1 0 9M26 8.5a11 11 0 0 1 0 15" fill="none" stroke="#1CB0F6" stroke-width="2.4" stroke-linecap="round"/></svg>',
  mute: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><path d="M6 12h6l7-5v18l-7-5H6z" fill="#94A3B8" stroke="#64748B" stroke-width="1.8" stroke-linejoin="round"/><path d="M22 12.5l6 7M28 12.5l-6 7" stroke="#FF4B4B" stroke-width="2.6" stroke-linecap="round"/></svg>',
  trophy: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><path d="M9 5h14v8a7 7 0 1 1-14 0V5z" fill="#FFC800" stroke="#E5A800" stroke-width="2"/><path d="M16 20v5M11 26h10" stroke="#E5A800" stroke-width="3" stroke-linecap="round"/></svg>',
  lock: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><path d="M10 14v-3a6 6 0 1 1 12 0v3" fill="none" stroke="#94A3B8" stroke-width="3" stroke-linecap="round"/><rect x="6" y="14" width="20" height="14" rx="4" fill="#CBD5E1" stroke="#94A3B8" stroke-width="2"/><circle cx="16" cy="21" r="2.2" fill="#64748B"/></svg>',
  headphones: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><path d="M6 18a10 10 0 0 1 20 0" fill="none" stroke="#1CB0F6" stroke-width="3" stroke-linecap="round"/><rect x="4" y="16" width="6" height="10" rx="3" fill="#1CB0F6" stroke="#1899D6" stroke-width="1.6"/><rect x="22" y="16" width="6" height="10" rx="3" fill="#1CB0F6" stroke="#1899D6" stroke-width="1.6"/></svg>',
  clock: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><circle cx="16" cy="16" r="12" fill="#FFF3D6" stroke="#FF9600" stroke-width="2.4"/><path d="M16 9v7l4.5 3" fill="none" stroke="#E07B00" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  flag: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><path d="M8 4v24" stroke="#64748B" stroke-width="2.8" stroke-linecap="round"/><path d="M9 6h15l-3.5 5.5L24 17H9V6z" fill="#FF9600" stroke="#E07B00" stroke-width="1.8" stroke-linejoin="round"/></svg>',
  shield: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><path d="M16 3l10 4v8c0 6.5-4.3 11.5-10 14-5.7-2.5-10-7.5-10-14V7l10-4z" fill="#CE82FF" stroke="#A560E8" stroke-width="2" stroke-linejoin="round"/><path d="M11.5 16l3.2 3.2 6-6.4" fill="none" stroke="#FFFFFF" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  sparkles: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><path d="M16 3l2.8 7.2L26 13l-7.2 2.8L16 23l-2.8-7.2L6 13l7.2-2.8L16 3z" fill="#FFC800" stroke="#E5A800" stroke-width="1.6" stroke-linejoin="round"/><circle cx="25" cy="23" r="2.4" fill="#1CB0F6"/></svg>',
  download: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><path d="M16 5v14M10 14l6 6 6-6" fill="none" stroke="#1CB0F6" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="M6 25h20" stroke="#1899D6" stroke-width="3" stroke-linecap="round"/></svg>',
  upload: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><path d="M16 20V6M10 11l6-6 6 6" fill="none" stroke="#58CC02" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="M6 25h20" stroke="#46A302" stroke-width="3" stroke-linecap="round"/></svg>',
};

for (const [name, svg] of Object.entries(icons)) {
  fs.writeFileSync(path.join(dir, `${name}.svg`), svg, 'utf8');
}
console.log(`Generated ${Object.keys(icons).length} chunky SVG icons in ${dir}`);
