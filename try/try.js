// Chạy scripts/lint.mjs ngay trong trình duyệt, không qua máy chủ nào.
// lint.mjs là script dòng lệnh: nó đọc tệp bằng node:fs, đọc option ở process.argv, in kết quả bằng console.log rồi gọi
// process.exit. Trang này tải nguyên văn script, thay dòng import fs bằng một fs giả trả về văn bản trong ô, dựng một process
// giả, rồi chạy script như một module mới mỗi lần bấm Soát. Nhờ vậy trang luôn dùng bản lint đang có trong repo, không giữ bản sao nào.
const LINT_URL = new URL('../scripts/lint.mjs', import.meta.url);
const NAME = 'bai-viet.md';

const form = document.getElementById('form');
const text = document.getElementById('text');
const official = document.getElementById('official');
const button = document.getElementById('run');
const result = document.getElementById('result');

let source;

function show(state, node) {
  result.dataset.state = state;
  result.replaceChildren(node);
}

function message(state, words) {
  const p = document.createElement('p');
  p.className = 'state';
  p.textContent = words;
  show(state, p);
}

// Dòng "-" là chỗ cần sửa, dòng "·" là ghi chú; tô theo đó để mắt tìm ra ngay.
function render(lines) {
  const pre = document.createElement('pre');
  pre.className = 'report';
  // Dòng đầu là tên tệp giả, dòng cuối là lời dặn cho agent soát văn người khác: trên trang này cả hai thừa.
  for (const line of lines.slice(1).filter((l) => !/^Soát văn của người khác/.test(l))) {
    const span = document.createElement('span');
    if (/^\s+- /.test(line)) span.className = 'fix';
    else if (/^\s+· /.test(line)) span.className = 'note';
    else if (/^\s+(Cần sửa|Ghi chú):/.test(line)) span.className = 'count';
    span.textContent = line.replace(/^ {2}/, '') + '\n';
    pre.append(span);
  }
  show('full', pre);
}

class Exit extends Error {}

async function lint(body, asOfficial) {
  source ??= await fetch(LINT_URL).then((r) => {
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return r.text();
  });
  const patched = source.replace(/^import fs from 'node:fs';$/m, 'const fs = globalThis.__vinaFs;');
  const lines = [];
  const keep = { log: console.log, error: console.error, process: globalThis.process };
  globalThis.__vinaFs = { readFileSync: () => body, existsSync: () => true, writeFileSync: () => {} };
  globalThis.process = { argv: ['node', 'lint.mjs', ...(asOfficial ? ['--official'] : []), NAME], exit: (code) => { throw new Exit(String(code)); } };
  console.log = (...a) => lines.push(...a.join(' ').split('\n'));
  console.error = console.log;
  const url = URL.createObjectURL(new Blob([patched], { type: 'text/javascript' }));
  try {
    await import(url);
  } catch (e) {
    if (!(e instanceof Exit)) throw e;
  } finally {
    URL.revokeObjectURL(url);
    console.log = keep.log;
    console.error = keep.error;
    globalThis.process = keep.process;
  }
  return lines;
}

// Mỗi lượt lint mượn chung globalThis.process và console.log, nên hai lượt chạy chồng nhau sẽ giành nhau và để lại console
// bị thay. Đang soát thì bỏ qua lần bấm mới.
let busy = false;

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (busy) return;
  const body = text.value.trim();
  if (!body) {
    message('empty', 'Ô văn bản đang trống. Dán một đoạn văn rồi bấm Soát.');
    text.focus();
    return;
  }
  busy = true;
  button.disabled = true;
  message('loading', 'Đang soát…');
  try {
    const lines = await lint(body + '\n', official.checked);
    // Lint dòng lệnh khuyên chạy lại với --nfc; trên trang thì đổi luôn chữ trong ô, rồi nói đã đổi.
    const nfc = text.value.normalize('NFC');
    render(nfc === text.value ? lines : lines.map((l) => l.replace(/chạy lại với --nfc để đổi cả tệp sang dựng sẵn/, 'trang đã đổi chữ trong ô sang dựng sẵn, bạn chép lại bản trong ô')));
    text.value = nfc;
  } catch (e) {
    message('error', `Không chạy được lint (${e.message}). Tải lại trang rồi thử lần nữa.`);
  } finally {
    busy = false;
    button.disabled = false;
  }
});
