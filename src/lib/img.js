import IMG from '../data/img.js';

// Đường dẫn ảnh minh hoạ của một từ v ({ w, vi }), null nếu từ chưa có ảnh.
// Mục dạng [tên, nghĩa]: chỉ dùng ảnh khi nghĩa của từ có chứa chữ đó (từ cùng mặt chữ khác nghĩa thì bỏ qua)
export function wordImg(lang, v) {
  const e = IMG[lang]?.[v.w];
  const [name, sense] = Array.isArray(e) ? e : [e];
  if (!name || (sense && !String(v.vi).includes(sense))) return null;
  return `${import.meta.env.BASE_URL}img/w/${name}.webp`;
}
