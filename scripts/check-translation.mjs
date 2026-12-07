#!/usr/bin/env node
// Đối chiếu bản dịch với bản gốc (references/translation.md, bước 6).
// Dùng: node check-translation.mjs <bản gốc> <bản dịch>
// Script đếm những thứ phải giữ nguyên hay giữ đủ khi dịch: số đoạn, mục danh sách, đề mục, khối code, đoạn mã trong dòng,
// đường dẫn URL, con số. Nó không hiểu nghĩa, nên câu bị dịch sai nghĩa vẫn phải tự đọc mới thấy.
// Thoát với mã 1 khi bản dịch thiếu thứ có trong bản gốc, để test và CI dùng được.
import fs from 'node:fs';

const [srcFile, dstFile] = process.argv.slice(2);
if (!srcFile || !dstFile) {
  console.log('Dùng: node check-translation.mjs <bản gốc> <bản dịch>');
  process.exit(0);
}
const absent = [srcFile, dstFile].filter((f) => !fs.existsSync(f));
if (absent.length) {
  console.error(`Không thấy tệp: ${absent.join(', ')}`);
  process.exit(2);
}

function parse(text) {
  text = text.replace(/\r\n/g, '\n');
  const fences = [];
  const prose = text.replace(/^```[^\n]*\n[\s\S]*?^```[ \t]*$/gm, (m) => { fences.push(m.trim()); return '\n'; });
  const inline = [...prose.matchAll(/`([^`\n]+)`/g)].map((m) => m[1]);
  const urls = [...text.matchAll(/https?:\/\/[^\s)>\]"']+/g)].map((m) => m[0].replace(/[.,;:]+$/, ''));
  // Con số: bỏ phần mã và URL trước, vì chúng đã được so riêng. Dấu phân cách hàng nghìn, thập phân của hai thứ tiếng
  // ngược nhau (1,500.5 và 1.500,5), nên chỉ so dãy chữ số; số 0 đứng đầu bỏ đi để "3" khớp với "03" của ngày tháng.
  // Số thứ tự của danh sách đã được đếm ở phần mục danh sách, nên cũng bỏ ra.
  const bare = prose.replace(/`[^`\n]+`/g, ' ').replace(/https?:\/\/\S+/g, ' ').replace(/^\s*\d{1,3}[.)]\s+/gm, ' ');
  const numbers = [...bare.matchAll(/\d+(?:[.,]\d+)*/g)].map((m) => m[0].split(/[.,]/).map((p) => p.replace(/^0+(?=\d)/, '')).join('.'));
  const blocks = prose.split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean);
  let paragraphs = 0, headings = 0, items = 0;
  for (const b of blocks) {
    for (const line of b.split('\n')) {
      if (/^#{1,6}\s/.test(line)) headings++;
      else if (/^\s*([-*+]|\d{1,3}[.)])\s+/.test(line)) items++;
    }
    if (!/^(#{1,6}\s|\s*([-*+]|\d{1,3}[.)])\s+|\|)/.test(b)) paragraphs++;
  }
  return { fences, inline, urls, numbers, paragraphs, headings, items };
}

// Đếm từng phần tử, vì một lệnh xuất hiện hai lần ở bản gốc thì bản dịch cũng phải có hai lần.
function missing(a, b) {
  const left = new Map();
  for (const x of b) left.set(x, (left.get(x) ?? 0) + 1);
  const out = [];
  for (const x of a) {
    if (left.get(x)) left.set(x, left.get(x) - 1);
    else out.push(x);
  }
  return out;
}

const src = parse(fs.readFileSync(srcFile, 'utf8'));
const dst = parse(fs.readFileSync(dstFile, 'utf8'));
const problems = [];
const notes = [];
const show = (list) => [...new Set(list)].slice(0, 8).join(', ') + (new Set(list).size > 8 ? '…' : '');

for (const [key, label] of [['headings', 'đề mục'], ['items', 'mục danh sách'], ['paragraphs', 'đoạn văn']]) {
  if (src[key] !== dst[key]) {
    const line = `${label}: bản gốc ${src[key]}, bản dịch ${dst[key]}`;
    // Gộp hay tách câu trong một đoạn thì được, nhưng số đoạn lệch thường là sót hay gộp đoạn; số mục danh sách lệch là sót.
    (key === 'paragraphs' && Math.abs(src[key] - dst[key]) === 1 ? notes : problems).push(line);
  }
}
const lostFences = missing(src.fences, dst.fences);
if (lostFences.length) problems.push(`khối code bị sửa hay bị bỏ: ${lostFences.length} khối (khối code giữ nguyên từng ký tự)`);
const lostInline = missing(src.inline, dst.inline);
if (lostInline.length) problems.push(`đoạn mã trong dòng thiếu hay bị sửa: ${show(lostInline.map((x) => '`' + x + '`'))}`);
const lostUrls = missing(src.urls, dst.urls);
if (lostUrls.length) problems.push(`đường dẫn thiếu: ${show(lostUrls)}`);
const lostNumbers = missing(src.numbers, dst.numbers);
if (lostNumbers.length) problems.push(`con số có ở bản gốc mà bản dịch không có: ${show(lostNumbers)} (đổi số thành chữ thì xem lại bằng mắt)`);
const newNumbers = missing(dst.numbers, src.numbers);
if (newNumbers.length) notes.push(`con số bản dịch có thêm: ${show(newNumbers)} (đổi ngày tháng, đơn vị thì được; số tự thêm thì bỏ)`);

console.log(`${dstFile} so với ${srcFile}`);
console.log(`  Cần xem: ${problems.length} chỗ`);
for (const p of problems) console.log(`  - ${p}`);
for (const n of notes) console.log(`  · ${n}`);
if (!problems.length) console.log('  Không thấy chỗ thiếu mà máy đếm được. Vẫn phải tự đọc lại nghĩa, mức chắc chắn của từng câu.');
process.exit(problems.length ? 1 : 0);
