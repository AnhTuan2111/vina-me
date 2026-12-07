// Trang thử của vina-me: chạy scripts/lint.mjs ngay trên trình duyệt, không qua máy chủ nào.
//
// lint.mjs là script dòng lệnh: đọc tệp bằng node:fs, đọc option ở process.argv, in báo cáo bằng console.log rồi gọi
// process.exit. Trang tải nguyên văn script, thay dòng import fs bằng một fs giả trả về chữ trong ô, dựng một process giả,
// rồi chạy script như một module mới mỗi lần bấm Soát, nên trang luôn dùng bản lint đang có trong repo.
//
// Báo cáo của lint viết cho agent đọc (số liệu, tên tệp tham khảo, lời dặn tự soát). Trang không in nguyên báo cáo ấy: mỗi
// dòng "-" (nên sửa) hay "·" (nên xem lại) được đổi thành một mục có tên, một câu giải thích cho người viết, và những chữ bị
// bắt; các chữ ấy được tô ngay trong bài.
const LINT_URL = new URL('../scripts/lint.mjs', import.meta.url);
const NAME = 'bai-viet.md';

const form = document.getElementById('form');
const text = document.getElementById('text');
const marked = document.getElementById('marked');
const official = document.getElementById('official');
const runButton = document.getElementById('run');
const editButton = document.getElementById('edit');
const result = document.getElementById('result');

let source;

// Chữ trong ngoặc kép của một dòng báo; câu bị cắt ("Bạn nhờ AI viết…") giữ dấu "…" để biết phải tô cả câu.
const quoted = (s) => [...s.matchAll(/"([^"]+)"/g)].map((m) => m[1]);
// Danh sách sau dấu hai chấm: "do đó, hành trình (2), chúng ta" thành từng chữ, bỏ số lần và phần dặn sau dấu chấm phẩy.
const listed = (s) => s.split(';')[0].split(/,\s+/).map((w) => w.replace(/\(\d+\)/g, '').trim()).filter(Boolean);

// Emoji không có chữ cố định để tìm, nên luật emoji trả về dấu này và rangesOf tìm bằng regex.
const EMOJI = Symbol('emoji');

const OPENERS = {
  'Hãy': 'Câu sai khiến kiểu sách dịch. Nói thẳng việc cần làm.',
  'Tóm lại': 'Câu chốt lại điều vừa nói. Hết ý thì dừng.',
  'Nhìn chung': 'Câu chốt lại điều vừa nói. Hết ý thì dừng.',
  'Có thể nói': 'Chữ đệm không thêm ý. Bỏ đi câu vẫn đủ.',
  'Không thể phủ nhận': 'Khuôn của văn mẫu. Nói luôn điều định nói.',
  'Thiết nghĩ': 'Khuôn của văn mẫu. Nói luôn điều định nói.',
};

// Mỗi luật: dòng báo khớp re thì thành một mục. words trả về chữ cần tô trong bài.
const RULES = [
  { re: /^gạch dài hoặc gạch vừa/, title: 'Dấu gạch dài', hint: 'Tiếng Việt ít dùng dấu này. Đổi thành dấu phẩy hay ngoặc đơn.', words: () => ['—', '–'] },
  { re: /^chữ gõ theo Unicode tổ hợp: \d+ chữ, như ([^;]+)/, title: 'Chữ gõ theo Unicode tổ hợp', hint: 'Nhìn thì giống chữ thường nhưng Ctrl+F không tìm ra. Trang đã đổi chữ trong ô sang dựng sẵn, bạn chép lại bản trong ô.', words: (m) => listed(m[1]) },
  { re: /^câu mở bằng "(.+?)": \d+ lần/, title: (m) => `Câu mở bằng "${m[1]}"`, hint: (m) => OPENERS[m[1]] || 'Khuôn mở câu của văn mẫu.', words: (m) => [m[1]] },
  { re: /^cụm ít gặp ngoài đời(?:, đang dày)?: (.+)/, title: 'Chữ ngoài đời ít ai nói', hint: 'Đọc to lên, thấy không ai nói vậy thì đổi sang chữ thường dùng hay bỏ.', words: (m) => listed(m[1]) },
  { re: /^"không chỉ … mà còn"/, title: 'Khuôn "không chỉ… mà còn"', hint: 'Văn mẫu hay dùng cho câu nghe to tát. Nói thẳng từng ý.', words: () => ['không chỉ', 'mà còn'] },
  { re: /^"không phải … mà là"/, title: 'Khuôn "không phải… mà là"', hint: 'Chỉ dùng khi có người hiểu sai thật. Không ai nói X thì nói luôn Y.', words: () => ['không phải', 'mà là'] },
  { re: /^chữ in hoa nhấn mạnh: (.+)/, title: 'Chữ in hoa để nhấn', hint: 'Viết thường. Muốn nhấn thì đưa ý đó lên đầu câu.', words: (m) => listed(m[1]) },
  { re: /^lỗi chính tả hay gặp: (.+?)(?: \(|$)/, title: 'Lỗi chính tả', hint: 'Sửa lại cho đúng chính tả.', words: (m) => listed(m[1]) },
  { re: /^có emoji/, title: 'Có emoji', hint: 'Văn bản công việc thì bỏ. Bài bán hàng mà trang vẫn dùng emoji thì cứ để.', words: () => [EMOJI] },
  { re: /^ký hiệu trong câu văn, viết thành chữ: (?!chỗ trống)(.+)/, title: 'Ký hiệu chen trong câu', hint: 'Trong câu văn thì viết thành chữ, như "và" thay cho &, "khoảng" thay cho ~.', words: (m) => [...m[1].matchAll(/dấu (\S+)/g)].map((x) => x[1]) },
  { re: /^mở bài bằng khuôn "Trong thời đại/, title: 'Mở bằng "Trong thời đại…"', hint: 'Câu mở chung chung, bài nào cũng dùng được. Bắt đầu từ chuyện đang bàn.', words: () => ['Trong thời đại', 'Trong xã hội hiện đại'] },
  { re: /^câu mở bằng "Với…", "Qua…"[^:]*: (.+)/, title: 'Câu thiếu chủ ngữ', hint: 'Câu mở bằng "Với", "Qua" mà không có dấu phẩy thường mất chủ ngữ. Thêm ai làm việc đó.', words: (m) => quoted(m[1]) },
  { re: /^câu trung bình chỉ ([\d.]+) tiếng/, title: 'Câu ngắn cụt', hint: (m) => `Câu trung bình chỉ ${Math.round(m[1])} tiếng. Các ý liên quan thì nối lại bằng vì, nên, nhưng, nếu… thì.`, words: () => [] },
  { re: /^đoạn trung bình chỉ/, title: 'Đoạn vụn', hint: 'Mỗi đoạn chỉ một hai câu. Gộp các câu cùng ý vào một đoạn.', words: () => [] },
  { re: /^(\d+)% số câu dài không quá 6 tiếng/, title: 'Nhiều câu cực ngắn', hint: (m) => `${m[1]}% số câu chỉ dài tới 6 tiếng. Đọc lên nghe như gạch đầu dòng.`, words: () => [] },
  { re: /^\d+ câu có dấu hai chấm/, title: 'Dấu hai chấm làm khung', hint: 'Nhiều câu viết kiểu "X: lời giải thích". Viết thành câu liền.', words: () => [] },
  { re: /^\d+ đoạn liền nhau cùng mở bằng câu hỏi/, title: 'Nhiều đoạn mở bằng câu hỏi', hint: 'Mỗi đoạn một câu hỏi là khuôn. Chỉ giữ câu hỏi người đọc đang thắc mắc.', words: () => [] },
  { re: /^ba đoạn liền cùng mở bằng "(.+?)"/, title: (m) => `Ba đoạn liền mở bằng "${m[1]}"`, hint: 'Đoạn nào cũng mở một kiểu. Đổi cách mở.', words: (m) => [m[1]] },
  { re: /^kết bằng lời kêu gọi/, title: 'Kết bằng lời kêu gọi chung', hint: 'Câu kết khuyên chung chung. Hết ý thì dừng.', words: () => [] },
  { re: /gạch đầu dòng mở bằng nhãn in đậm/, title: 'Gạch đầu dòng có nhãn in đậm', hint: 'Bỏ nhãn, viết thẳng ý.', words: () => [] },
  { re: /^câu chốt kiểu "Nhớ gọn:"/, title: 'Câu chốt cuối đoạn', hint: 'Hết ý thì dừng, không cần câu chốt.', words: () => ['Nhớ gọn', 'Tóm gọn lại', 'Chốt lại'] },
  { re: /^chữ chỉ buổi đứng cùng đoạn với giờ của buổi khác: (.+)/, title: 'Giờ và buổi không khớp', hint: 'Như "chiều nay" mà giờ ghi 08:00. Xem lại giờ nào đúng.', words: (m) => quoted(m[1]) },
  { re: /^cùng một việc đi với hai con số khác nhau/, title: 'Một việc, hai con số', hint: 'Cùng một việc mà hai chỗ ghi số khác nhau. Xem lại số nào đúng.', words: (m, line) => quoted(line) },
  { re: /^câu vừa nói việc đã làm/, title: 'Câu tự mâu thuẫn', hint: 'Câu vừa nói việc đã làm, vừa nói lẽ ra phải làm.', words: (m, line) => quoted(line) },
  { re: /câu mang từ ba đoạn mã trở lên/, title: 'Câu chen nhiều đoạn mã', hint: 'Tách câu, mỗi câu không quá hai đoạn mã.', words: (m, line) => quoted(line).slice(0, 1) },
  { re: /^"không phải … mà là" ngay sau câu nêu/, title: 'Khuôn "không phải… mà là"', hint: 'Câu ngay trước có nêu một cách hiểu sai, nên chỗ này thường ổn. Đọc lại cho chắc.', words: () => ['không phải'] },
  { re: /^"kiểm" đứng lẻ/, title: 'Chữ "kiểm" đứng một mình', hint: 'Viết "kiểm tra". "Kiểm" chỉ đi trong từ ghép như kiểm thử, kiểm kê.', words: () => [] },
  { re: /^một thứ nhiều tên: ([^;]+)/, title: 'Một thứ gọi nhiều tên', hint: 'Chọn một tên và dùng suốt bài, để người đọc khỏi tưởng là nhiều thứ.', words: (m) => listed(m[1]) },
  { re: /^thuật ngữ viết hoa giữa câu(?: mà chỗ khác viết thường)?: ([^;]+)/, title: 'Thuật ngữ lúc hoa lúc thường', hint: 'Tên chung thì viết thường cả bài, tên riêng mới viết hoa.', words: (m) => listed(m[1]) },
  { re: /^chỗ trống chưa điền|ký hiệu trong câu văn, viết thành chữ: chỗ trống/, title: 'Còn chỗ trống chưa điền', hint: 'Điền nốt hay bỏ đi trước khi gửi.', words: () => [] },
  { re: /^"văn máy"/, title: 'Chữ "văn máy"', hint: 'Ngoài đời không ai nói thế. Viết "văn AI slop".', words: () => ['văn máy'] },
  { re: /^mục soát không trích câu gốc/, title: 'Mục soát thiếu câu gốc', hint: 'Trích nguyên văn câu bị soát, để người sửa tìm ra chỗ đó.', words: () => [] },
  { re: /^mục soát gộp hai chỗ/, title: 'Mục soát gộp hai chỗ', hint: 'Mỗi chỗ một mục, đừng nối bằng "Thêm nữa", "Ngoài ra".', words: () => ['Thêm nữa', 'Ngoài ra'] },
  // Thể thức văn bản hành chính (option Văn bản hành chính)
  { re: /^Tiêu ngữ viết "(.+?)"/, title: 'Tiêu ngữ sai thể thức', hint: 'Viết "Độc lập - Tự do - Hạnh phúc", gạch nối có cách chữ hai bên.', words: (m) => [m[1]] },
  { re: /^ngày dưới 10 hoặc tháng 1, 2 thiếu số 0: (.+)/, title: 'Ngày tháng thiếu số 0', hint: 'Ngày dưới 10 và tháng 1, tháng 2 viết thêm số 0 phía trước, như "ngày 05 tháng 02".', words: (m) => listed(m[1]) },
  { re: /^số văn bản dưới 10 thiếu số 0: (.+)/, title: 'Số văn bản thiếu số 0', hint: 'Số văn bản dưới 10 viết thêm số 0, như "05/UBND".', words: (m) => [m[1]] },
  { re: /^đánh điểm sai: (.+)/, title: 'Ký hiệu điểm sai', hint: 'Các điểm trong khoản đánh a), b), c) theo thứ tự chữ cái tiếng Việt.', words: (m) => listed(m[1]) },
  { re: /^số viết kiểu tiếng Anh: (.+)/, title: 'Số viết kiểu tiếng Anh', hint: 'Dấu chấm tách hàng nghìn, dấu phẩy trước phần thập phân: 1.234,5.', words: (m) => listed(m[1]) },
  { re: /^khối (.+?): dòng (?:cuối )?"(.+?)" phải kết bằng (.+)/, title: (m) => `Dấu cuối dòng ở ${m[1]}`, hint: (m) => `Dòng này phải kết bằng ${m[3]}.`, words: (m) => [m[2]] },
  { re: /^có Kính gửi mà dòng đầu Nơi nhận/, title: 'Nơi nhận thiếu "Như trên"', hint: 'Văn bản có Kính gửi thì dòng đầu Nơi nhận là "- Như trên;".', words: () => [] },
  { re: /^Nơi nhận thiếu dòng "- Lưu/, title: 'Nơi nhận thiếu dòng Lưu', hint: 'Thêm dòng "- Lưu: VT, ..." ở cuối Nơi nhận.', words: () => [] },
  { re: /^viện dẫn: (.+?)(?:;|$)/, title: 'Viện dẫn văn bản', hint: 'Viện dẫn lần đầu ghi đủ tên loại, số hiệu, ngày ban hành, cơ quan ban hành và trích yếu.', words: (m) => quoted(m[1]) },
  { re: /^khẩu ngữ: (.+)/, title: 'Khẩu ngữ trong văn bản hành chính', hint: 'Đổi sang chữ trang trọng hơn, như "đã xong" thành "đã hoàn thành".', words: (m) => quoted(m[1]) },
  // Dòng "·"
  { re: /^câu quá 40 tiếng: (.+)/, title: 'Câu dài', hint: 'Câu trên 40 tiếng. Đọc lại, thấy hụt hơi thì tách.', words: (m) => quoted(m[1]) },
  { re: /^chữ nhấn thừa: ([^;]+)/, title: 'Chữ nhấn thừa', hint: 'Bỏ đi mà câu không mất nghĩa thì bỏ.', words: (m) => listed(m[1]) },
  { re: /^dẫn văn bản pháp luật: ([^;]+)/, title: 'Số hiệu văn bản luật', hint: 'Đối chiếu từng số với văn bản gốc trên vbpl.vn trước khi gửi.', words: (m) => listed(m[1]) },
];

// Dòng không có luật riêng: lấy phần trước dấu hai chấm làm tên, bỏ tên tệp tham khảo và lời dặn dành cho agent.
function fallback(line) {
  const clean = line.replace(/\s*\([^)]*\.md[^)]*\)/g, '').replace(/;[^;]*\.md.*$/, '');
  const i = clean.indexOf(':');
  const title = i > 0 ? clean.slice(0, i) : clean;
  const rest = i > 0 ? clean.slice(i + 1).trim() : '';
  return { title: title[0].toUpperCase() + title.slice(1), hint: rest, words: quoted(line) };
}

function describe(line) {
  for (const r of RULES) {
    const m = line.match(r.re);
    if (!m) continue;
    const pick = (v) => (typeof v === 'function' ? v(m, line) : v);
    return { title: pick(r.title), hint: pick(r.hint), words: r.words(m, line) };
  }
  return fallback(line);
}

// Đọc báo cáo của lint: chỉ lấy các dòng "-" và "·", bỏ số liệu, dòng đếm, lời dặn cuối.
function findingsOf(lines) {
  const out = [];
  for (const l of lines) {
    const m = l.match(/^\s+([-·]) (.+)$/);
    if (m) out.push({ kind: m[1] === '-' ? 'fix' : 'note', ...describe(m[2]) });
  }
  return out;
}

// Vị trí cần tô trong bài: chữ thường thì tìm mọi chỗ, không phân biệt hoa thường; chữ kết thúc bằng "…" là đầu một câu bị
// cắt, tô từ đó tới hết câu.
function rangesOf(body, findings) {
  const lower = body.toLowerCase();
  const ranges = [];
  findings.forEach((f, idx) => {
    for (const w of f.words) {
      if (w === EMOJI) {
        for (const m of body.matchAll(/\p{Extended_Pictographic}\uFE0F?/gu)) ranges.push({ start: m.index, end: m.index + m[0].length, idx, kind: f.kind });
        continue;
      }
      const t = w.trim();
      const cut = t.endsWith('…');
      const needle = (cut ? t.slice(0, -1) : t).toLowerCase();
      if (!needle) continue;
      let from = 0;
      for (;;) {
        const at = lower.indexOf(needle, from);
        if (at < 0) break;
        let end = at + needle.length;
        if (cut) {
          const stop = body.slice(end).search(/[.!?…](\s|$)|\n/);
          end = stop < 0 ? body.length : end + stop + 1;
        }
        ranges.push({ start: at, end, idx, kind: f.kind });
        from = end;
        if (cut) break;
      }
    }
  });
  ranges.sort((a, b) => a.start - b.start || b.end - a.end);
  const kept = [];
  for (const r of ranges) if (!kept.length || r.start >= kept[kept.length - 1].end) kept.push(r);
  return kept;
}

function paint(body, findings) {
  const frag = document.createDocumentFragment();
  let at = 0;
  for (const r of rangesOf(body, findings)) {
    frag.append(body.slice(at, r.start));
    const m = document.createElement('mark');
    m.dataset.idx = r.idx;
    if (r.kind === 'note') m.className = 'note';
    m.textContent = body.slice(r.start, r.end);
    frag.append(m);
    at = r.end;
  }
  frag.append(body.slice(at));
  marked.replaceChildren(frag);
}

function show(state, ...nodes) {
  result.dataset.state = state;
  result.replaceChildren(...nodes);
}

function message(state, words) {
  const p = document.createElement('p');
  p.className = 'state';
  p.textContent = words;
  show(state, p);
}

function card(f, idx) {
  const li = document.createElement('li');
  const b = document.createElement('button');
  b.type = 'button';
  b.className = f.kind === 'note' ? 'finding note' : 'finding';
  b.dataset.idx = idx;
  b.setAttribute('aria-pressed', 'false');
  const title = document.createElement('span');
  title.className = 'finding-title';
  title.textContent = f.title;
  b.append(title);
  if (f.hint) {
    const hint = document.createElement('span');
    hint.className = 'finding-hint';
    hint.textContent = f.hint;
    b.append(hint);
  }
  const words = f.words.filter((w) => typeof w === 'string' && !['—', '–'].includes(w));
  if (words.length) {
    const box = document.createElement('span');
    box.className = 'finding-words';
    for (const w of words.slice(0, 6)) {
      const s = document.createElement('span');
      s.textContent = w;
      box.append(s);
    }
    b.append(box);
  }
  li.append(b);
  return li;
}

function list(title, items, findings) {
  const h = document.createElement('h2');
  h.className = 'group';
  h.textContent = title;
  const ol = document.createElement('ol');
  ol.className = 'list';
  for (const f of items) ol.append(card(f, findings.indexOf(f)));
  return [h, ol];
}

function render(findings) {
  const fixes = findings.filter((f) => f.kind === 'fix');
  const notes = findings.filter((f) => f.kind === 'note');
  if (!findings.length) {
    message('clean', 'Máy không bắt được chỗ nào. Câu rời hay ý bịa thì máy không thấy, nên vẫn cần tự đọc lại.');
    return;
  }
  const nodes = [];
  if (fixes.length) nodes.push(...list(`${fixes.length} chỗ nên sửa`, fixes, findings));
  if (notes.length) nodes.push(...list(`${notes.length} chỗ nên xem lại`, notes, findings));
  show('full', ...nodes);
}

// Bấm một mục thì tô đậm chữ của mục đó trong bài và cuộn tới chữ đầu tiên; bấm lại thì bỏ.
result.addEventListener('click', (event) => {
  const b = event.target.closest('.finding');
  if (!b) return;
  const on = b.getAttribute('aria-pressed') !== 'true';
  for (const x of result.querySelectorAll('.finding')) x.setAttribute('aria-pressed', 'false');
  for (const m of marked.querySelectorAll('mark.on')) m.classList.remove('on');
  marked.classList.toggle('focus', on);
  if (!on) return;
  b.setAttribute('aria-pressed', 'true');
  const hits = marked.querySelectorAll(`mark[data-idx="${b.dataset.idx}"]`);
  for (const m of hits) m.classList.add('on');
  if (hits[0]) hits[0].scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
});

function editing(on) {
  text.hidden = !on;
  marked.hidden = on;
  editButton.hidden = on;
  runButton.hidden = !on;
  marked.classList.remove('focus');
  if (on) text.focus();
}

editButton.addEventListener('click', () => {
  editing(true);
  message('empty', 'Bấm Soát để xem những chỗ nên sửa.');
});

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

// Mỗi lượt lint mượn chung globalThis.process và console.log, nên hai lượt chạy chồng nhau sẽ giành nhau. Đang soát thì bỏ
// qua lần bấm mới.
let busy = false;

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (busy) return;
  // Chữ gõ theo Unicode tổ hợp thì đổi sang dựng sẵn trước, để chữ trong bài khớp với chữ lint báo và tô được.
  const raw = text.value;
  const body = raw.normalize('NFC').trim();
  if (!body) {
    message('empty', 'Ô văn bản đang trống. Dán đoạn văn vào rồi bấm Soát.');
    editing(true);
    return;
  }
  busy = true;
  runButton.disabled = true;
  message('loading', 'Đang soát…');
  try {
    const findings = findingsOf(await lint(raw + '\n', official.checked));
    text.value = raw.normalize('NFC');
    paint(text.value, findings);
    editing(false);
    render(findings);
  } catch (e) {
    message('error', `Không chạy được (${e.message}). Tải lại trang rồi thử lần nữa.`);
  } finally {
    busy = false;
    runButton.disabled = false;
  }
});
