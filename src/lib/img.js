import GENERATED_ART, { STUDY_ONLY } from '../data/generated-word-art.js';
import SHARED_ART from '../data/shared-word-art.js';
import EMOJI_ART from '../data/emoji-art.js';

const ART = { ...GENERATED_ART, ...SHARED_ART };

const normalize = value => String(value ?? '').normalize('NFC').trim().toLowerCase();
const own = (obj, key) => obj && Object.hasOwn(obj, key) ? obj[key] : undefined;

// Ảnh minh hoạ mới đúng nghĩa (es, zh dùng chung ảnh của từ tiếng Anh cùng nghĩa), sau đó đến ảnh emoji cũ. Không có ảnh thì chỉ hiện chữ.
export function wordImageSources(lang, v, base = import.meta.env?.BASE_URL ?? './') {
  const word = v?.w;
  if (!word) return [];
  const meaning = normalize(v.vi);
  const rules = own(own(ART, lang), normalize(word)) ?? [];
  const generated = rules.find(([, ...senses]) => !senses.length || senses.some(s => meaning.includes(normalize(s))));
  if (generated) return [base + 'img/generated/' + generated[0] + '.webp'];
  const e = own(own(EMOJI_ART, lang), word);
  const [name, sense] = Array.isArray(e) ? e : [e];
  return name && (!sense || String(v.vi).includes(sense)) ? [base + 'img/w/' + name + '.webp'] : [];
}

// Hình ví dụ của một cụm từ/nghĩa có thể đúng với nhiều phương án nên không ra riêng làm đề.
export function pictureQuizSources(lang, v, base) {
  return wordImageSources(lang, v, base).filter(src => {
    const slug = src.split('/').at(-1).slice(0, -5);
    return !STUDY_ONLY.has(slug);
  });
}
