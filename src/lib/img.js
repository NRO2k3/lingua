import GENERATED_ART from '../data/generated-word-art.js';

const normalize = value => String(value ?? '').normalize('NFC').trim().toLowerCase();
const own = (obj, key) => obj && Object.hasOwn(obj, key) ? obj[key] : undefined;

// Chỉ dùng ảnh minh hoạ mới đúng nghĩa; từ chưa có ảnh chỉ hiện chữ.
export function wordImageSources(lang, v, base = import.meta.env?.BASE_URL ?? './') {
  const word = v?.w;
  if (!word) return [];
  const meaning = normalize(v.vi);
  const rules = own(own(GENERATED_ART, lang), normalize(word)) ?? [];
  const generated = rules.find(([, ...senses]) => !senses.length || senses.some(s => meaning.includes(normalize(s))));
  return generated ? [base + 'img/generated/' + generated[0] + '.webp'] : [];
}
