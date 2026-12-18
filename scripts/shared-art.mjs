// Tạo src/data/shared-word-art.js: từ tiếng Tây Ban Nha / tiếng Trung trong bài học dùng chung minh hoạ
// với từ tiếng Anh có cùng nghĩa tiếng Việt. Chạy lại khi thêm bài: node scripts/shared-art.mjs
import { readdirSync, writeFileSync } from 'node:fs';
import { wordImageSources } from '../src/lib/img.js';

globalThis.window = globalThis;
await import('../src/data/registry.js');
for (const name of ['en-a', 'en-b', 'es-a', 'es-b', 'zh-a', 'zh-b']) await import('../src/data/' + name + '.js');
const openData = async dir => Promise.all(readdirSync(new URL('../src/data/' + dir, import.meta.url))
  .filter(name => name.endsWith('.js')).map(async name => (await import('../src/data/' + dir + '/' + name)).default));
for (const { after, unit } of (await openData('more')).flat()) {
  for (const course of Object.values(window.COURSES)) for (const level of course.levels) {
    const at = level.units.findIndex(u => u.id === after);
    if (at !== -1 && !level.units.some(u => u.id === unit.id)) level.units.splice(at + 1, 0, unit);
  }
}
const ext = Object.assign({}, ...(await openData('ext')));
const lessonWords = lang => window.COURSES[lang].levels.flatMap(level => level.units)
  .flatMap(u => [...u.vocab, ...(ext[u.id]?.vocab ?? [])]);
const normalize = value => String(value ?? '').normalize('NFC').trim().toLowerCase();

// Chỉ lấy ảnh vẽ mới của tiếng Anh (bỏ qua ảnh emoji cũ) để tra theo nghĩa tiếng Việt.
const bySense = new Map();
for (const v of lessonWords('en')) {
  const src = wordImageSources('en', v, '/')[0];
  if (src?.startsWith('/img/generated/') && !bySense.has(normalize(v.vi))) bySense.set(normalize(v.vi), src.slice(15, -5));
}
const out = {};
for (const lang of ['es', 'zh']) {
  out[lang] = {};
  for (const v of lessonWords(lang)) {
    const slug = bySense.get(normalize(v.vi));
    if (!slug) continue;
    const rules = out[lang][normalize(v.w)] ??= [];
    if (!rules.some(([s, sense]) => s === slug && sense === v.vi)) rules.push([slug, v.vi]);
  }
}
const body = Object.entries(out).map(([lang, entries]) => '  ' + lang + ': {\n' + Object.entries(entries)
  .sort(([a], [b]) => a.localeCompare(b)).map(([w, rules]) => '    ' + JSON.stringify(w) + ': ' + JSON.stringify(rules))
  .join(',\n') + '\n  }').join(',\n');
writeFileSync(new URL('../src/data/shared-word-art.js', import.meta.url),
  '// Tạo bởi scripts/shared-art.mjs, không sửa tay. Từ tiếng Tây Ban Nha / tiếng Trung dùng chung minh hoạ\n' +
  '// với từ tiếng Anh cùng nghĩa tiếng Việt. Cùng dạng với generated-word-art.js: [tên file WebP, nghĩa].\n' +
  'export default {\n' + body + '\n};\n');
console.log(Object.fromEntries(Object.entries(out).map(([lang, e]) => [lang, Object.keys(e).length])));
