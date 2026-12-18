// Kiểm tra file ảnh, điều kiện nghĩa và số thẻ có ảnh trong các bài học / kho từ.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import GENERATED_ART, { STUDY_ONLY } from '../src/data/generated-word-art.js';
import SHARED_ART from '../src/data/shared-word-art.js';
import { pictureQuizSources, wordImageSources } from '../src/lib/img.js';
import { buildQuiz } from '../src/lib/quiz.js';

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
const ART = { ...GENERATED_ART, ...SHARED_ART };
const generated = new Set();
for (const [lang, entries] of Object.entries(ART)) {
  assert.ok(Object.hasOwn(window.COURSES, lang), 'Unknown language: ' + lang);
  for (const [word, rules] of Object.entries(entries)) {
    assert.equal(word, word.normalize('NFC').trim().toLowerCase());
    assert.ok(Array.isArray(rules) && rules.length, 'No art rule for ' + word);
    for (const [slug, ...senses] of rules) {
      assert.match(slug, /^[a-z0-9][a-z0-9-]*$/);
      assert.ok(senses.every(s => typeof s === 'string' && s.trim()), 'Empty sense for ' + word);
      generated.add(slug + '.webp');
    }
  }
}
const folder = new URL('../public/img/generated/', import.meta.url);
assert.deepEqual(readdirSync(folder).filter(name => name.endsWith('.webp')).sort(), [...generated].sort());
assert.ok(generated.size, 'No generated art to verify');
assert.ok([...STUDY_ONLY].every(name => generated.has(name + '.webp')), 'Study illustration must refer to a real asset');
for (const name of generated) {
  const data = readFileSync(new URL(name, folder));
  assert.equal(data.subarray(0, 4).toString(), 'RIFF', name);
  assert.equal(data.subarray(8, 12).toString(), 'WEBP', name);
  assert.ok(data.length <= 75 * 1024, 'Thumbnail larger than 75 KiB: ' + name);
}

const base = '/lingua/';
const checked = new Set();
function countArt(lang, entries) {
  let newArt = 0;
  for (const v of entries) {
    const urls = wordImageSources(lang, v, base);
    if (urls[0]?.startsWith(base + 'img/generated/')) newArt++;
    if (lang === 'en') assert.ok(urls.every(url => url.startsWith(base + 'img/generated/')), 'Unexpected non-generated vocabulary art');
    for (const url of urls) {
      assert.ok(url.startsWith(base + 'img/'), 'Broken Pages base: ' + url);
      if (checked.has(url)) continue;
      checked.add(url);
      assert.ok(readFileSync(new URL('../public/' + url.slice(base.length), import.meta.url)).length > 0, 'Empty art file: ' + url);
    }
  }
  const emoji = entries.filter(v => wordImageSources(lang, v, base)[0]?.startsWith(base + 'img/w/')).length;
  return { entries: entries.length, generated: newArt, emoji, noArt: entries.length - newArt - emoji };
}
const report = {};
for (const [lang, course] of Object.entries(window.COURSES)) {
  const units = course.levels.flatMap(level => level.units);
  const lesson = u => [...u.vocab, ...(ext[u.id]?.vocab ?? [])];
  const bank = JSON.parse(readFileSync(new URL('../src/data/bank/' + lang + '.json', import.meta.url)));
  report[lang] = { lessons: units.length, lessonCards: countArt(lang, units.flatMap(lesson)),
    bankRows: countArt(lang, bank.map(([w, , vi]) => ({ w, vi }))),
    levels: Object.fromEntries(course.levels.map(level => [level.id, countArt(lang, level.units.flatMap(lesson))]))
  };
  for (const u of units) for (let run = 0; run < 4; run++) {
    const vocab = lesson(u);
    const quiz = buildQuiz({ ...u, vocab }, lang === 'zh', course.tts, lang);
    for (const q of quiz.filter(q => q.picture)) {
      const picSources = new Set(wordImageSources(lang, q.picture, base));
      assert.ok(picSources.size);
      assert.ok(pictureQuizSources(lang, q.picture, base).length, "Illustrative context is not a quiz prompt");
      assert.equal(q.options[q.answer].split(' · ')[0], q.picture.w);
      for (const option of q.options.filter((_, ix) => ix !== q.answer)) {
        const distractor = vocab.find(v => v.w === option.split(' · ')[0]);
        assert.ok(!wordImageSources(lang, distractor, base).some(src => picSources.has(src)),
          'Shared picture across quiz answers in ' + u.id);
      }
    }
  }
}
assert.ok(!wordImageSources('en', { w: 'book', vi: 'đặt (vé, phòng)' }, base).some(src => src.endsWith('/closed-book.webp')), 'Verb sense must not show a book');
assert.ok(wordImageSources('en', { w: 'book', vi: 'quyển sách' }, base).some(src => src.endsWith('/closed-book.webp')), 'Noun sense must keep the closed-book art');
assert.deepEqual(wordImageSources('en', { w: 'constructor' }, base), []);
console.log(JSON.stringify({ uniqueGeneratedFiles: generated.size, studyOnlyFiles: STUDY_ONLY.size, ...report }, null, 2));
