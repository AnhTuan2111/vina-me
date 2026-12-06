// Test cho learn-from-sessions.mjs, lint.mjs, secrets.mjs, feedback.mjs. Chạy: node --test tests/
import { test } from 'node:test';
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { tmp, node, read, ROOT } from './helpers.mjs';

// Phiên giả: Claude Code có tin người dùng gõ, tool_result, tin meta, lệnh gạch chéo, lượt agent có suy nghĩ, gọi skill và
// trả lời; Codex có khối AGENTS.md tự chèn, reasoning summary, lệnh đọc SKILL.md và câu trả lời.
function fakeSessions(home) {
  const claude = path.join(home, '.claude', 'projects', 'proj-alpha');
  fs.mkdirSync(claude, { recursive: true });
  const line = (o) => JSON.stringify(o);
  fs.writeFileSync(path.join(claude, 's1.jsonl'), [
    line({ type: 'user', origin: { kind: 'human' }, cwd: '/work/proj-alpha', timestamp: '2026-11-01T02:00:00Z', message: { content: 'từ nay báo cáo gửi sếp câu đầu là kết luận nhé' } }),
    line({ type: 'user', origin: { kind: 'human' }, cwd: '/work/proj-alpha', timestamp: '2026-11-01T02:05:00Z', message: { content: 'mật khẩu: Abc@12345 dùng cho máy chủ' } }),
    line({ type: 'user', cwd: '/work/proj-alpha', timestamp: '2026-11-01T02:06:00Z', message: { content: [{ type: 'tool_result', content: 'output dài' }] } }),
    line({ type: 'user', isMeta: true, cwd: '/work/proj-alpha', timestamp: '2026-11-01T02:07:00Z', message: { content: 'tin meta' } }),
    line({ type: 'user', origin: { kind: 'human' }, cwd: '/work/proj-alpha', timestamp: '2026-11-01T02:08:00Z', message: { content: '<command-name>/clear</command-name>' } }),
    line({ type: 'assistant', cwd: '/work/proj-alpha', message: { content: [{ type: 'thinking', thinking: 'Người dùng muốn **kết luận** lên đầu báo cáo, token=abc123xyz' }] } }),
    line({ type: 'assistant', cwd: '/work/proj-alpha', message: { content: [{ type: 'tool_use', name: 'Skill', input: { skill: 'vina-me' } }] } }),
    line({ type: 'assistant', cwd: '/work/proj-alpha', message: { content: [{ type: 'text', text: 'lời agent' }] } }),
    line({ type: 'assistant', isSidechain: true, cwd: '/work/proj-alpha', message: { content: [{ type: 'text', text: 'agent con nói' }] } }),
  ].join('\n'));
  const codex = path.join(home, '.codex', 'sessions', '2026', '11', '02');
  fs.mkdirSync(codex, { recursive: true });
  fs.writeFileSync(path.join(codex, 'rollout-1.jsonl'), [
    line({ type: 'session_meta', timestamp: '2026-11-02T03:00:00Z', payload: { cwd: '/work/proj-beta', timestamp: '2026-11-02T03:00:00Z' } }),
    line({ type: 'response_item', timestamp: '2026-11-02T03:00:01Z', payload: { type: 'message', role: 'user', content: [{ type: 'input_text', text: '# AGENTS.md instructions for /work/proj-beta' }] } }),
    line({ type: 'response_item', timestamp: '2026-11-02T03:00:02Z', payload: { type: 'message', role: 'user', content: [{ type: 'input_text', text: 'đừng giảng lý thuyết dài, đi thẳng vào việc' }] } }),
    line({ type: 'response_item', payload: { type: 'reasoning', summary: [{ type: 'summary_text', text: '**Rút gọn câu trả lời**' }] } }),
    line({ type: 'response_item', payload: { type: 'function_call', name: 'exec_command', arguments: JSON.stringify({ cmd: String.raw`Get-Content 'C:\Users\x\.agents\skills\docx\SKILL.md'` }) } }),
    line({ type: 'response_item', payload: { type: 'message', role: 'assistant', content: [{ type: 'output_text', text: `Làm luôn: ${'x'.repeat(400)}` }] } }),
  ].join('\n'));
}

test('learn-from-sessions lấy tin người dùng gõ kèm tóm gọn phần agent, che mật khẩu, lọc theo dự án', () => {
  const home = tmp();
  fakeSessions(home);
  const out = path.join(home, 'out');
  const r = node('learn-from-sessions.mjs', ['--home', home, '--out', out]);
  assert.equal(r.status, 0, r.out);
  assert.match(r.stdout, /2 phiên, 3 tin, 1 đợt, đã che 2 chỗ/);
  // có chỗ che thì stdout và overview.md nhắc gọi tên từng thứ và khuyên đổi, không có chỗ che thì không nhắc
  assert.match(r.stdout, /khuyên đổi từng thứ còn dùng được/);
  assert.match(read(path.join(out, 'overview.md')), /vẫn nằm trong lịch sử phiên[\s\S]*khuyên đổi từng thứ còn dùng được/);
  const batch = read(path.join(out, 'batch-01.md'));
  assert.match(batch, /câu đầu là kết luận/);
  assert.match(batch, /đừng giảng lý thuyết dài/);
  assert.match(batch, /mật khẩu: \[ĐÃ ẨN\]/);
  // phần agent gắn vào tin người dùng gần nhất trước nó: mỗi loại một dòng, bỏ dấu markdown, câu trả lời dài thì cắt
  assert.match(batch, /câu đầu là kết luận nhé\n\[/);
  assert.match(batch, /dùng cho máy chủ\n {4}agent nghĩ: Người dùng muốn kết luận lên đầu báo cáo, token=\[ĐÃ ẨN\]\n {4}agent trả lời: lời agent\n {4}skill: vina-me\n/);
  assert.match(batch, /đi thẳng vào việc\n {4}agent nghĩ: Rút gọn câu trả lời\n {4}agent trả lời: Làm luôn: x{180,200}\.\.\.\n {4}skill: docx\n/);
  assert.match(read(path.join(out, 'overview.md')), /\| vina-me \| 1 \|[\s\S]*\| docx \| 1 \|/);
  for (const bad of ['Abc@12345', 'abc123xyz', 'output dài', 'tin meta', '/clear', 'agent con nói', 'AGENTS.md instructions']) assert.ok(!batch.includes(bad), bad);
  assert.equal(node('learn-from-sessions.mjs', ['--home', home, '--out', out, '--user-only']).status, 0);
  assert.ok(!/agent nghĩ|agent trả lời|skill:/.test(read(path.join(out, 'batch-01.md'))));
  const only = node('learn-from-sessions.mjs', ['--home', home, '--out', out, '--exclude', 'alpha']);
  assert.match(only.stdout, /1 phiên, 1 tin, 1 đợt, đã che 0 chỗ/);
  assert.ok(!/khuyên đổi/.test(only.stdout));
  assert.ok(!/khuyên đổi/.test(read(path.join(out, 'overview.md'))));
});

test('learn-from-sessions báo số phiên đã bỏ theo từng nguồn, chạy lại không xoá tệp khác trong thư mục ra', () => {
  const home = tmp();
  fakeSessions(home);
  const out = path.join(home, 'out');
  fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(path.join(out, 'draft.md'), 'nháp của agent');
  fs.writeFileSync(path.join(out, 'batch-07.md'), 'đợt cũ');
  const r = node('learn-from-sessions.mjs', ['--home', home, '--out', out, '--exclude', 'alpha']);
  assert.equal(r.status, 0, r.out);
  assert.match(r.stdout, /Đã bỏ 1 phiên Claude Code, 0 phiên Codex có thư mục làm việc chứa: alpha\./);
  const overview = read(path.join(out, 'overview.md'));
  assert.match(overview, /Đã bỏ 1 phiên Claude Code, 0 phiên Codex/);
  assert.ok(!overview.includes('mọi thư mục'));
  assert.equal(read(path.join(out, 'draft.md')), 'nháp của agent');
  assert.ok(!fs.existsSync(path.join(out, 'batch-07.md')));
  const kept = node('learn-from-sessions.mjs', ['--home', home, '--out', out, '--only', 'beta']);
  assert.match(kept.stdout, /Đã bỏ 1 phiên Claude Code, 0 phiên Codex; chỉ giữ phiên có thư mục làm việc chứa: beta\./);
});

test('learn-from-sessions gặp option lạ hay --help thì không rút gì', () => {
  const home = tmp();
  fakeSessions(home);
  const out = path.join(home, 'out');
  const help = node('learn-from-sessions.mjs', ['--help', '--home', home, '--out', out]);
  assert.equal(help.status, 0, help.out);
  assert.match(help.stdout, /--exclude private/);
  assert.ok(!fs.existsSync(out));
  for (const bad of [['--exlude', 'alpha'], ['--exclude'], ['alpha'], ['--since', 'hôm qua']]) {
    const r = node('learn-from-sessions.mjs', ['--home', home, '--out', out, ...bad]);
    assert.equal(r.status, 2, bad.join(' '));
    assert.match(r.stderr, /Không rút gì, vì: /);
    assert.ok(!fs.existsSync(out), bad.join(' '));
  }
});

test('learn-from-sessions che mật khẩu kể trong câu có chữ chen giữa "mật khẩu" và "là", để yên câu thường', () => {
  const home = tmp();
  const claude = path.join(home, '.claude', 'projects', 'proj-gamma');
  fs.mkdirSync(claude, { recursive: true });
  const msg = (text, minute) => JSON.stringify({ type: 'user', origin: { kind: 'human' }, cwd: '/work/proj-gamma', timestamp: `2026-11-03T02:${minute}:00Z`, message: { content: text } });
  fs.writeFileSync(path.join(claude, 's1.jsonl'), [
    msg('nhân tiện mật khẩu wifi văn phòng là Tre#Xanh77 nhé', '00'),
    msg('the guest wifi password is Hello!2026', '01'),
    msg('mật khẩu mới là do bên IT cấp', '02'),
    msg('khoá học năm nay là 2026', '03'),
  ].join('\n'));
  const out = path.join(home, 'out');
  const r = node('learn-from-sessions.mjs', ['--home', home, '--out', out]);
  assert.equal(r.status, 0, r.out);
  assert.match(r.stdout, /đã che 2 chỗ/);
  const batch = read(path.join(out, 'batch-01.md'));
  assert.match(batch, /mật khẩu wifi văn phòng là \[ĐÃ ẨN\] nhé/);
  assert.match(batch, /password is \[ĐÃ ẨN\]/);
  assert.match(batch, /mật khẩu mới là do bên IT cấp/);
  assert.match(batch, /khoá học năm nay là 2026/);
  for (const bad of ['Tre#Xanh77', 'Hello!2026']) assert.ok(!batch.includes(bad), bad);
});

test('learn-from-sessions ghi khoảng ngày tới tin muộn nhất, không tới giờ mở phiên cuối', () => {
  const home = tmp();
  const claude = path.join(home, '.claude', 'projects', 'proj-delta');
  fs.mkdirSync(claude, { recursive: true });
  const msg = (text, time) => JSON.stringify({ type: 'user', origin: { kind: 'human' }, cwd: '/work/proj-delta', timestamp: time, message: { content: text } });
  fs.writeFileSync(path.join(claude, 's1.jsonl'), msg('phiên đầu', '2026-10-01T02:00:00Z'));
  fs.writeFileSync(path.join(claude, 's2.jsonl'), [msg('mở phiên cuối', '2026-11-05T02:00:00Z'), msg('tin cuối chiều', '2026-11-05T09:10:00Z')].join('\n'));
  const out = path.join(home, 'out');
  const r = node('learn-from-sessions.mjs', ['--home', home, '--out', out]);
  assert.equal(r.status, 0, r.out);
  const stamp = (iso) => new Date(iso).toLocaleString('sv-SE', { hour12: false }).slice(0, 16);
  assert.ok(read(path.join(out, 'overview.md')).includes(`Từ ${stamp('2026-10-01T02:00:00Z')} tới ${stamp('2026-11-05T09:10:00Z')}.`));
});

// Gạch vừa viết bằng mã ký tự để tệp nguồn không chứa nó; văn bản thử cần nó để bài soát Tiêu ngữ có lỗi mà bắt.
const EN_DASH = String.fromCharCode(0x2013);

test('lint bắt lỗi thể thức văn bản hành chính', () => {
  const dir = tmp();
  const file = path.join(dir, 'vb.md');
  fs.writeFileSync(file, [
    'CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM', `Độc lập ${EN_DASH} Tự do ${EN_DASH} Hạnh phúc`, '',
    'Số: 5/BC-THPTB                    Thành phố A, ngày 6 tháng 1 năm 2026', '',
    'Kính gửi:', '- Sở Giáo dục và Đào tạo', '- Phòng Kế hoạch - Tài chính;', '',
    '1. Kết quả', 'a) Đã nhập 1,234 đầu sách.', 'b) Phần mềm chạy ổn.', 'd) Còn 19 đầu sách thiếu mã vạch.', '',
    'Nơi nhận:', '- Ban Giám hiệu;', '- Lưu: VT;',
  ].join('\n'));
  const out = node('lint.mjs', [file]).stdout;
  for (const want of [/Tiêu ngữ/, /thiếu số 0: ngày 6/, /Số: 5\//, /b\) rồi d\)/, /1,234/, /Như trên/, /gạch dài/]) assert.match(out, want);
  assert.match(out, /10 chỗ cần xem lại/);
});

test('lint đếm độ dài câu theo tiếng', () => {
  const dir = tmp();
  const file = path.join(dir, 'p.md');
  fs.writeFileSync(file, 'Câu này dài vừa phải để đủ hai mươi lăm tiếng cho một đoạn có nghĩa. Câu thứ hai cũng nối tiếp ý câu trước nên đọc liền mạch hơn nhiều. Câu ba kết đoạn.\n');
  assert.match(node('lint.mjs', [file]).stdout, /tiếng mỗi câu/);
});

test('lint đếm tiếng cả tệp, bắt phép so sánh "Giống…:", câu ba đoạn mã, mũi tên ASCII, chỗ trống, chữ nhấn thừa, lỗi chính tả, chữ "văn máy"; tha dòng tên in hoa', () => {
  const dir = tmp();
  const file = path.join(dir, 'note.md');
  fs.writeFileSync(file, [
    '# Ghi chú dọn ổ', '',
    'HƯỚNG DẪN VẬN HÀNH', '',
    'Giống một cái kho: hàng nào cũng chiếm chỗ. Cron job chạy -> dọn thư mục tạm khi có > 3 tệp cũ, giữ [__] ngày. Bản mới thật sự nhẹ hơn, đúng như dự kiến, thiếu xót một bước. Bài này còn nhiều văn máy. Chạy `df`, rồi `du`, rồi `lsof` để thấy phần chênh.', '',
    '```bash', 'df -h -> /tmp/out', '```', '',
  ].join('\n'));
  const out = node('lint.mjs', [file]).stdout;
  assert.match(out, /tiếng, không tính nhan đề, đề mục, bảng, khối code; bỏ cả đoạn mã trong dòng thì/);
  assert.match(out, /câu mở phép so sánh bằng "Giống…:"/);
  assert.match(out, /1 câu mang từ ba đoạn mã trở lên/);
  assert.match(out, /mũi tên "->" \(1\), dấu so sánh trước con số \(1\), chỗ trống chưa điền \(1\)/);
  assert.match(out, /· chữ nhấn thừa: thật sự, đúng như/);
  assert.match(out, /lỗi chính tả hay gặp: thiếu xót/);
  assert.match(out, /"văn máy" 1 lần: ngoài đời không ai nói thế, viết "văn AI slop"/);
  assert.doesNotMatch(out, /chữ in hoa nhấn mạnh/);
  const stdin = node('lint.mjs', ['-'], { input: 'Một câu thử từ stdin để soát lời trả.' });
  assert.equal(stdin.status, 0);
  assert.match(stdin.stdout, /tiếng, không tính nhan đề/);
});

test('redact che mật khẩu có chữ chen giữa "mật khẩu" và "là", để yên câu thường', async () => {
  const { redact, HIDDEN } = await import('../scripts/lib/redact.mjs');
  assert.equal(redact('mật khẩu wifi văn phòng là Abc@2026 nhé'), `mật khẩu wifi văn phòng là ${HIDDEN} nhé`);
  assert.equal(redact('mật khẩu mới là chuỗi dài hơn'), 'mật khẩu mới là chuỗi dài hơn');
});

test('lint bắt mở bài "Trong thời đại…", câu thiếu chủ ngữ, một thứ nhiều tên, chữ chỉ buổi lệch giờ; bỏ qua code', () => {
  const dir = tmp();
  const file = path.join(dir, 'guide.md');
  fs.writeFileSync(file, [
    '# Xoay vòng log', '',
    'Trong thời đại mọi thứ đều để lại dấu vết, log là thứ ai cũng cần. Tài liệu này nói cách dọn log trên máy chủ báo cáo.', '',
    'Mỗi tối, script nén log lúc 23h giờ UTC, tức 6h sáng ở Hà Nội, rồi đẩy lên server lưu trữ. Rất dễ nghĩ là script chạy theo giờ Hà Nội. Lịch thật không phải giờ Hà Nội mà là giờ UTC. Script cũng ghi số dòng đã nén vào cơ sở dữ liệu.', '',
    'Với tệp nén này đã gồm log của cả tuần. CSDL báo cáo chỉ giữ số dòng, còn database chính không đụng tới.', '',
    '```bash', 'tar czf ~/logs.tgz /var/log/app && rm -rf /var/log/app/*.log', '```', '',
  ].join('\n'));
  const out = node('lint.mjs', [file]).stdout;
  assert.match(out, /mở bài bằng khuôn "Trong thời đại…"/);
  assert.match(out, /dễ thiếu chủ ngữ: "Với tệp nén này/);
  assert.match(out, /- một thứ nhiều tên: database \(1\), cơ sở dữ liệu \(1\), CSDL \(1\)/);
  assert.match(out, /· một thứ nhiều tên: máy chủ \(1\), server \(1\)/);
  assert.match(out, /"Mỗi tối" với "6h sáng"/);
  // "không phải … mà là" ngay sau "Rất dễ nghĩ" là chỗ được giữ: ghi chú, không báo
  assert.match(out, /· "không phải … mà là" ngay sau câu nêu một cách hiểu sai: 1 lần/);
  assert.doesNotMatch(out, /- "không phải … mà là"/);
  assert.doesNotMatch(out, /ký hiệu trong câu văn/);
});

test('lint báo "không phải … mà là" khi chưa ai nói X, chỉ ghi chú khi câu trước nêu ý kiến bị bác', () => {
  const dir = tmp();
  const bare = path.join(dir, 'bare.md');
  fs.writeFileSync(bare, 'Viết test không phải để làm đẹp báo cáo, mà là để bắt lỗi trước khi lên production. Bộ test chạy ở mỗi pull request.\n');
  const outBare = node('lint.mjs', [bare]).stdout;
  assert.match(outBare, /- "không phải … mà là": 1 lần/);
  const kept = path.join(dir, 'kept.md');
  fs.writeFileSync(kept, 'Ban đầu, nhóm nghi ngờ database bị quá tải. CPU lúc đó chỉ 35%, nên nguyên nhân không phải database quá tải mà là pool kết nối quá nhỏ.\n');
  const outKept = node('lint.mjs', [kept]).stdout;
  assert.match(outKept, /· "không phải … mà là" ngay sau câu nêu một cách hiểu sai: 1 lần/);
  assert.doesNotMatch(outKept, /- "không phải … mà là"/);
});

test('lint in phần Cần sửa và phần Ghi chú tách nhau, mỗi phần một số đếm; số tổng không gộp ghi chú', () => {
  const dir = tmp();
  const file = path.join(dir, 'mixed.md');
  // Một chỗ cần sửa ("không phải … mà là" chưa ai nói X), một ghi chú (chữ nhấn thừa "thật sự").
  fs.writeFileSync(file, 'Viết test không phải để làm đẹp báo cáo, mà là để bắt lỗi trước khi lên production. Bộ test thật sự chạy ở mỗi pull request của nhóm, kể cả nhánh nhỏ.\n');
  const out = node('lint.mjs', [file]).stdout;
  assert.match(out, /Cần sửa: 1 chỗ/);
  assert.match(out, /Ghi chú: 1 dòng "·", chỉ để xem, không tính vào số cần sửa/);
  assert.ok(out.indexOf('Cần sửa:') < out.indexOf('Ghi chú:'));
  assert.match(out, /1 chỗ cần xem lại \(dòng "-"\), 1 ghi chú không tính \(dòng "·"\)/);
  const clean = path.join(dir, 'clean.md');
  fs.writeFileSync(clean, 'Bộ test chạy ở mỗi pull request của nhóm, kể cả nhánh nhỏ, nên lỗi lộ ra trước khi merge vào nhánh chính.\n');
  const o = node('lint.mjs', [clean]).stdout;
  assert.match(o, /Cần sửa: 0 chỗ/);
  assert.doesNotMatch(o, /Ghi chú:/);
});

test('lint báo thuật ngữ Kubernetes viết hoa giữa câu khi bài còn viết thường; viết hoa suốt bài thì chỉ ghi chú', () => {
  const dir = tmp();
  const mixed = path.join(dir, 'mixed.md');
  fs.writeFileSync(mixed, 'Sự cố làm 3 trong 6 Pod restart liên tục vì liveness probe fail, nên Kubernetes restart container đó nhiều lần trong giờ cao điểm.\n');
  assert.match(node('lint.mjs', [mixed]).stdout, /- thuật ngữ viết hoa giữa câu mà chỗ khác viết thường: Pod \(1\)/);
  const capped = path.join(dir, 'capped.md');
  fs.writeFileSync(capped, 'Cluster có 6 Pod và 2 Deployment chạy ổn suốt tuần, nên nhóm chưa cần thêm máy cho đợt khuyến mãi tới.\n');
  const o = node('lint.mjs', [capped]).stdout;
  assert.match(o, /· thuật ngữ viết hoa giữa câu: Pod \(1\), Deployment \(1\)/);
  assert.doesNotMatch(o, /- thuật ngữ viết hoa/);
  const code = path.join(dir, 'code.md');
  fs.writeFileSync(code, 'Lệnh `kubectl get Pod` in danh sách pod của namespace hiện tại, nên chạy nó trước khi xoá bất cứ thứ gì.\n');
  assert.doesNotMatch(node('lint.mjs', [code]).stdout, /viết hoa giữa câu/);
});

test('lint đếm sáo ngữ học đường của bài nghị luận văn học', () => {
  const dir = tmp();
  const file = path.join(dir, 'essay.md');
  fs.writeFileSync(file, 'Bằng ngòi bút tài hoa, Thạch Lam đã khắc hoạ thành công bức tranh phố huyện nghèo. Có thể khẳng định rằng truyện mang giá trị nhân đạo sâu sắc và để lại ấn tượng sâu đậm trong lòng người đọc.\n');
  const out = node('lint.mjs', [file]).stdout;
  for (const want of ['ngòi bút', 'khắc hoạ thành công', 'giá trị nhân đạo', 'ấn tượng sâu đậm', 'có thể khẳng định']) assert.ok(out.includes(want), want);
  assert.match(out, /- cụm ít gặp ngoài đời, đang dày/);
});

test('lint không bắt lỗi trong lời trích của một báo cáo soát, đo câu cả trong mục danh sách', () => {
  const dir = tmp();
  const file = path.join(dir, 'reply.md');
  const item = (n, quote) => [
    `${n}. Lời dặn đứng sau bước nó phải chặn (dòng ${n * 10})`,
    `   Câu gốc: "${quote}"`,
    '   Vấn đề: người làm theo thứ tự sẽ chạy lệnh xoá trước rồi mới đọc tới lời dặn này, vì nó nằm ngay dưới bước cuối cùng của danh sách.',
    '   Cách sửa: đưa lời dặn thành bước đầu tiên, ghi rõ lệnh xem tên máy và tên máy phải thấy trước khi làm tiếp.',
  ].join('\n');
  fs.writeFileSync(file, [
    item(1, 'Lưu ý: KHÔNG chạy lệnh này trên production. Hãy kiểm tra kỹ tên máy.'), '',
    item(2, 'Tóm lại, nắm vững quy trình giúp đội nhanh hơn & chủ động hơn.'), '',
  ].join('\n'));
  const out = node('lint.mjs', [file]).stdout;
  assert.match(out, /câu \(kể cả 2 mục danh sách dài\)/);
  for (const bad of [/câu mở bằng "Hãy"/, /Tóm lại/, /in hoa/, /dấu &/, /dấu hai chấm/]) assert.doesNotMatch(out, bad);
  assert.match(out, /0 chỗ cần xem lại/);
});

test('lint bắt hai ý chọi nhau trong một câu, một việc hai con số; kiểm lời soát: câu gốc, mục gộp, lượng ước chừng, số báo của script', () => {
  const dir = tmp();
  const guide = path.join(dir, 'guide.md');
  fs.writeFileSync(guide, [
    'Log của máy chủ báo cáo được nén mỗi tuần rồi đẩy lên kho lưu trữ. Bản nén được giữ 5 ngày rồi tự xoá, nên muốn xem log cũ thì tải về sớm.', '',
    'Bước nén mất 5 phút, bước đẩy lên kho mất 20 phút. Việc dọn đĩa đúng lúc này đáng lẽ phải làm trước khi nén. Bản nén trên kho được giữ 30 ngày.', '',
  ].join('\n'));
  const g = node('lint.mjs', [guide]).stdout;
  assert.match(g, /hai ý chọi nhau trong một câu/);
  assert.match(g, /"giữ 5 ngày" với "giữ 30 ngày"/);
  assert.doesNotMatch(g, /mất 5 phút/);

  const item = (n, head, problem, fix) => [`${n}. ${head}`, `Vấn đề: ${problem}`, `Sửa: ${fix}`].join('\n');
  const bad = path.join(dir, 'reply.md');
  fs.writeFileSync(bad, [
    'Mình chỉ đọc tệp, không sửa gì vào tệp. Phần đầu là chỗ sai nội dung, lỗi câu chữ để sau cùng.', '',
    item(1, '"Bản nén được giữ 5 ngày rồi tự xoá." và "Bản nén trên kho được giữ 30 ngày."', 'hai đoạn ghi hai con số cho cùng một kho, người cần log cũ sẽ tin số lớn hơn. Thêm nữa, lệnh nén ghi đè tệp cũ trên máy mà không hỏi lại.', 'giữ một con số, hỏi lại cấu hình của kho.'), '',
    item(2, 'Tài liệu không có phần chuẩn bị', 'người mới chưa có quyền vào kho thì kẹt ngay ở bước đẩy, và lệnh chạy lại sẽ để lại một nửa số tệp trên kho.', 'thêm một đoạn ngắn nói các quyền cần xin.'), '',
    'Mình đọc từng câu và chạy script soát văn của skill.',
  ].join('\n'));
  const r = node('lint.mjs', [bad]).stdout;
  assert.match(r, /mục soát không trích câu gốc: mục 2;/);
  assert.match(r, /gộp hai chỗ bằng "Thêm nữa", "Ngoài ra": mục 1;/);
  assert.match(r, /· lượng, mức chắc chắn .*"một nửa" \(mục 2\)/);
  assert.match(r, /nhắc tới script mà không nói nó báo mấy chỗ/);

  const good = path.join(dir, 'reply-ok.md');
  fs.writeFileSync(good, [
    item(1, '"Bản nén được giữ 5 ngày rồi tự xoá." và "Bản nén trên kho được giữ 30 ngày."', 'hai đoạn ghi hai con số cho cùng một kho, người cần log cũ sẽ tin số lớn hơn rồi đi tìm một bản đã bị xoá.', 'giữ một con số, hỏi lại cấu hình của kho.'), '',
    item(2, 'Thiếu, thêm sau câu "Log của máy chủ báo cáo được nén mỗi tuần."', 'người mới chưa có quyền vào kho thì kẹt ngay ở bước đẩy lên kho, mà tài liệu không nói xin quyền ở đâu.', 'thêm một đoạn ngắn nói các quyền cần xin.'), '',
    'Script soát văn báo 4 chỗ trên tệp, mình nhận cả 4.',
  ].join('\n'));
  const o = node('lint.mjs', [good]).stdout;
  for (const re of [/không trích câu gốc/, /gộp hai chỗ/, /lượng, mức chắc chắn/, /không nói nó báo mấy chỗ/, /hai con số/]) assert.doesNotMatch(o, re);
  assert.equal(node('lint.mjs', ['--help']).status, 0);
});

test('secrets lưu, dùng qua biến môi trường và stdin, liệt kê, xoá', { skip: process.platform !== 'win32' && 'chỉ thử được trên Windows (DPAPI); macOS chưa có máy thử' }, () => {
  const home = tmp();
  const pass = "Mật@khẩu'1 \"x\" ;$HOME";
  assert.equal(node('secrets.mjs', ['add', 'thu', '--account', 'a.b', '--from-stdin', '--home', home], { input: pass }).status, 0);
  assert.match(node('secrets.mjs', ['list', '--home', home]).stdout, /thu\ttài khoản: a\.b/);
  const check = (cmd) => node('secrets.mjs', [cmd, 'thu', '--home', home, '--', process.execPath, '-e', cmd === 'run'
    ? 'process.stdout.write(process.env.THU_PASS === process.env.EXPECT ? "ok" : "sai")'
    : 'let d="";process.stdin.on("data",c=>d+=c).on("end",()=>process.stdout.write(d.trim()===process.env.EXPECT?"ok":"sai"))'], { env: { EXPECT: pass } });
  assert.equal(check('run').stdout, 'ok');
  assert.equal(check('stdin').stdout, 'ok');
  assert.ok(!fs.readFileSync(path.join(home, '.secrets', 'thu.xml'), 'utf8').includes('khẩu'));
  node('secrets.mjs', ['remove', 'thu', '--home', home]);
  assert.match(node('secrets.mjs', ['list', '--home', home]).stdout, /Chưa có bí mật nào/);
});

// feedback.mjs: mọi lần chạy trỏ vào một repo không tồn tại, nên dù máy có gh đăng nhập cũng không tạo issue thật.
const NO_REPO = 'vina-me-test/does-not-exist';
const NO_GH = { GH_TOKEN: '', GITHUB_TOKEN: '' };
const urlOf = (out) => out.split(/\r?\n/).find((l) => l.startsWith('https://github.com/'));

test('feedback chạy thử: che bí mật, gắn "Góp ý: ", thêm phiên bản skill, in link điền sẵn', () => {
  const dir = tmp();
  const file = path.join(dir, 'body.md');
  const ghToken = `ghp_${'a1'.repeat(18)}`;
  fs.writeFileSync(file, `**Người dùng nói gì**: "câu này vẫn máy"\nmật khẩu: Abc@12345\ntoken của tôi ${ghToken}\n`);
  const r = node('feedback.mjs', ['--title', 'Quy tắc hỏi rồi đáp áp nhầm cho thư', '--body-file', file, '--agent', 'Claude Code', '--dry-run', '--repo', NO_REPO], { env: NO_GH });
  assert.equal(r.status, 0, r.out);
  assert.match(r.out, /Tiêu đề: Góp ý: Quy tắc hỏi rồi đáp áp nhầm cho thư/);
  assert.match(r.out, /Chạy thử, chưa gửi gì/);
  assert.ok(!r.out.includes('Abc@12345') && !r.out.includes(ghToken), r.out);
  assert.match(r.out, /\[ĐÃ ẨN\]/);
  const version = read(path.join(ROOT, 'SKILL.md')).match(/version:\s*"([^"]+)"/)[1];
  assert.ok(r.out.includes(`vina-me ${version}, Claude Code, ${process.platform}`), r.out);
  const url = urlOf(r.out);
  assert.ok(url.startsWith(`https://github.com/${NO_REPO}/issues/new?title=`), url);
  assert.ok(!decodeURIComponent(url).includes('Abc@12345'));
});

test('feedback trên máy chưa đăng nhập gh thì in link, không gửi; tiêu đề không gắn "Góp ý: " hai lần', () => {
  const r = node('feedback.mjs', ['--title', 'Góp ý: lint báo nhầm câu dài', '--body-file', '-', '--repo', NO_REPO], { input: 'lint báo câu 25 tiếng là quá dài', env: NO_GH });
  assert.equal(r.status, 0, r.out);
  assert.match(r.out, /chưa có gh đăng nhập|gh chưa tạo được issue/);
  const title = new URL(urlOf(r.out)).searchParams.get('title');
  assert.equal(title, 'Góp ý: lint báo nhầm câu dài');
});

test('feedback cắt nội dung dài cho link vừa giới hạn, dừng khi thiếu tiêu đề hay nội dung', () => {
  const dir = tmp();
  const file = path.join(dir, 'long.md');
  fs.writeFileSync(file, 'Câu tiếng Việt có dấu khá dài. '.repeat(1000));
  const r = node('feedback.mjs', ['--title', 'Nội dung dài', '--body-file', file, '--dry-run', '--repo', NO_REPO], { env: NO_GH });
  assert.equal(r.status, 0, r.out);
  assert.match(r.out, /\[cắt bớt \d+ ký tự\]/);
  assert.match(r.out, /Nội dung dài \d+ ký tự, quá mức 6000/);
  assert.match(r.out, /Link chỉ mang được \d+\/\d+ ký tự đầu/);
  assert.ok(urlOf(r.out).length <= 7500, String(urlOf(r.out).length));
  assert.equal(node('feedback.mjs', ['--body-file', file, '--dry-run'], { env: NO_GH }).status, 2);
  const empty = path.join(dir, 'empty.md');
  fs.writeFileSync(empty, '  \n');
  assert.equal(node('feedback.mjs', ['--title', 'x', '--body-file', empty, '--dry-run'], { env: NO_GH }).status, 2);
});

test('feedback báo link bị cắt giữa mục nào, mất mục nào; bản ngắn thì không báo', () => {
  const dir = tmp();
  const file = path.join(dir, 'draft.md');
  const para = 'Đoạn này viết tiếng Việt có dấu để link dài ra nhanh hơn chữ không dấu. '.repeat(12);
  fs.writeFileSync(file, ['**Người dùng nói gì**', para, '**Skill đã làm gì**', para, '**Lẽ ra thế nào**', para, para,
    '**Cách lặp lại**', para].join('\n\n'));
  const r = node('feedback.mjs', ['--title', 'Bản nháp dài', '--body-file', file, '--dry-run', '--repo', NO_REPO], { env: NO_GH });
  assert.equal(r.status, 0, r.out);
  const line = r.out.split(/\r?\n/).find((l) => l.startsWith('Link chỉ mang được'));
  assert.ok(line, r.out);
  assert.match(line, /cắt giữa mục [^;)]+; mất mục: .*Cách lặp lại/);
  assert.ok(!r.out.includes('Nội dung dài'), r.out);
  const short = path.join(dir, 'short.md');
  fs.writeFileSync(short, '**Người dùng nói gì**\n\n"câu này vẫn máy"\n');
  assert.ok(!node('feedback.mjs', ['--title', 'x', '--body-file', short, '--dry-run', '--repo', NO_REPO], { env: NO_GH }).out.includes('Link chỉ'));
});

test('feedback chạy thử nhắc dòng còn ngày, giờ, số điện thoại, đường dẫn có tên người; bỏ qua lệnh và output trong code', () => {
  const dir = tmp();
  const file = path.join(dir, 'body.md');
  fs.writeFileSync(file, [
    '**Skill đã làm gì**',
    '> Hệ thống tạm dừng từ 22h00 tối [thứ] để cài bản mới.',
    '> Dùng được từ sáng 19/11/2026, gọi 0987 654 321.',
    'Output ở C:\\Users\\hoang.nm\\Desktop\\lint.txt',
    '**Cách lặp lại**',
    '```',
    'node scripts/lint.mjs test.md   # chạy lúc 10:30 ngày 12/11',
    '```',
    'Lệnh `echo 08:15` không tính. Chữ chung [ngày], [giờ] và phiên bản 0.15.0 không tính.',
  ].join('\n'));
  const r = node('feedback.mjs', ['--title', 'Thử nhắc dữ liệu', '--body-file', file, '--dry-run', '--repo', NO_REPO], { env: NO_GH });
  assert.equal(r.status, 0, r.out);
  assert.match(r.out, /Xem lại 4 chỗ/);
  assert.match(r.out, /dòng 2, giờ: 22h00/);
  assert.match(r.out, /dòng 3, ngày: 19\/11\/2026/);
  assert.match(r.out, /dòng 3, số điện thoại: 0987 654 321/);
  assert.match(r.out, /dòng 4, đường dẫn có tên người: C:\\Users\\hoang\.nm/);
  assert.ok(!/dòng [79],/.test(r.out), r.out);
  const clean = path.join(dir, 'clean.md');
  fs.writeFileSync(clean, 'Lint báo [tên phân hệ] là chữ in hoa nhấn mạnh.\n');
  assert.ok(!node('feedback.mjs', ['--title', 'x', '--body-file', clean, '--dry-run', '--repo', NO_REPO], { env: NO_GH }).out.includes('Xem lại'));
});

test('official-doc-docx: căn cứ sau Kính gửi, báo phép tính bảng lệch, gạch nối không ngắt, chữ cho lint', async () => {
  const { readZip } = await import('../scripts/bid/lib/zip.mjs');
  const dir = tmp();
  const json = path.join(dir, 'tt.json');
  fs.writeFileSync(json, JSON.stringify({
    parentAgency: 'Sở A', agency: 'Trung tâm B', number: '03/TTr-TTB', place: 'Tỉnh A', date: '2027-02-05',
    docType: 'Tờ trình', subject: 'Về việc phê duyệt dự toán mua sắm năm 2027',
    legalBases: ['Căn cứ Quyết định số 12/QĐ-UBND ngày 03 tháng 01 năm 2027 của Ủy ban nhân dân tỉnh A về giao dự toán'],
    recipients: ['Sở A'], opening: ['Trung tâm B kính trình Sở A như sau:'],
    body: [{ heading: 'Nội dung', clauses: [{ title: 'Khối lượng', points: ['Mua 10 máy giai đoạn 2027-2028;'], paragraphsAfter: ['Chi tiết tại Phụ lục.'] }] }],
    closing: ['Kính trình Sở A xem xét, quyết định.'], archive: 'VT, TTB',
    signingAuthority: 'KT. Giám đốc', signerTitle: 'Phó Giám đốc', signer: 'Nguyễn Văn C',
    appendices: [{ title: 'Dự toán', tables: [{ columns: ['STT', 'Nội dung', 'Số lượng', 'Đơn giá', 'Thành tiền'],
      align: ['center', 'left', 'right', 'right', 'right'], boldRows: [-1],
      rows: [['1', 'Máy tính', '10', '15.000.000', '150.000.000'], ['2', 'Máy in', '4', '6.000.000', '28.000.000'],
        ['3', 'Bản quyền', '10', '1.200.000', '12.000.000'], ['', 'Tổng cộng', '', '', '200.000.000']] }] }],
  }));
  const out = path.join(dir, 'tt.docx');
  const txt = path.join(dir, 'tt.txt');
  const r = node('official-doc-docx.mjs', [json, out, '--text', txt]);
  assert.equal(r.status, 0, r.out);
  assert.match(r.stderr, /4 × 6\.000\.000 = 24\.000\.000, bảng ghi 28\.000\.000/);
  assert.match(r.stderr, /hàng tổng cộng, cột "Thành tiền": cộng các hàng được 190\.000\.000, bảng ghi 200\.000\.000/);
  const text = read(txt);
  assert.ok(text.indexOf('Kính gửi: Sở A.') < text.indexOf('Căn cứ Quyết định'), text);
  assert.ok(text.indexOf('b) ') < 0 && text.indexOf('2027-2028;') < text.indexOf('Chi tiết tại Phụ lục.'), text);
  assert.match(text, /- Như trên;\n- Lưu: VT, TTB\.\nKT\. GIÁM ĐỐC/);
  assert.match(text, /^2 \| Máy in \| 4 \| 6\.000\.000 \| 28\.000\.000$/m);
  const doc = readZip(fs.readFileSync(out)).get('word/document.xml').toString('utf8');
  assert.match(doc, /2027<\/w:t><w:noBreakHyphen\/><w:t xml:space="preserve">2028/);
  assert.match(doc, /<w:cantSplit\/>/);
  assert.match(doc, /<w:keepNext\/>(?:(?!<\/w:p>).)*?quyết định\.\/\./s);
  assert.match(node('lint.mjs', ['--official', txt]).stdout, /0 chỗ cần xem lại/);
});

test('official-doc-docx: tên cơ quan đủ địa danh, ngắt trước địa danh, chỉ ô sai của dòng nhân lệch', async () => {
  const { readZip } = await import('../scripts/bid/lib/zip.mjs');
  const dir = tmp();
  const base = {
    parentAgency: 'Sở Văn hóa tỉnh Bình An', number: '04/TTr-BTA', place: 'Bình An', date: '2027-03-02', docType: 'Tờ trình',
    subject: 'Về việc phê duyệt dự toán tu bổ hiện vật năm 2027', recipients: ['Sở Văn hóa tỉnh Bình An'],
    opening: ['Bảo tàng Văn hóa dân gian tỉnh Bình An (sau đây gọi là Bảo tàng) kính trình Sở Văn hóa như sau:'],
    body: [{ heading: 'Kiến nghị', paragraphs: ['Đề nghị phê duyệt dự toán.'] }],
    closing: ['Kính trình Sở Văn hóa xem xét, quyết định.'], archive: 'VT, HV',
    signingAuthority: 'KT. Giám đốc', signerTitle: 'Phó Giám đốc', signer: 'Trần Văn D',
    appendices: [{ title: 'Dự toán', tables: [{ columns: ['STT', 'Nội dung', 'Số lượng', 'Đơn giá', 'Thành tiền'],
      rows: [['1', 'Tu bổ', '40', '2.500.000', '100.000.000'], ['2', 'Chụp ảnh', '300', '50.000', '15.000.000'],
        ['3', 'Lập hồ sơ', '120', '80.000', '10.630.000'], ['4', 'Vận chuyển', '5', '3.000.000', '16.000.000']] }] }],
  };
  // Phần đầu ghi thiếu địa danh, ngắt tay giữa một cụm: báo cả hai, dòng kèm theo của phụ lục dùng tên đủ ở câu mở.
  const short = path.join(dir, 'short.json');
  fs.writeFileSync(short, JSON.stringify({ ...base, agency: 'Bảo tàng Văn hóa\ndân gian' }));
  const r1 = node('official-doc-docx.mjs', [short, path.join(dir, 'short.docx'), '--text', path.join(dir, 'short.txt')]);
  assert.equal(r1.status, 0, r1.out);
  assert.match(r1.stderr, /câu mở gọi là "Bảo tàng Văn hóa dân gian tỉnh Bình An" mà "agency" chỉ ghi "Bảo tàng Văn hóa dân gian"/);
  assert.match(r1.stderr, /"BẢO TÀNG VĂN HÓA" \/ "DÂN GIAN" dồn một dòng vẫn vừa cột/);
  assert.match(read(path.join(dir, 'short.txt')), /\(Kèm theo Tờ trình số 04\/TTr-BTA ngày 02 tháng 3 năm 2027 của Bảo tàng Văn hóa dân gian tỉnh Bình An\)/);
  // Ô thành tiền lệch: không thừa số nào chia ra số nguyên thì báo ô thành tiền; chia ra số nguyên thì nêu số thay thế.
  assert.match(r1.stderr, /10\.630\.000 \(cột "Thành tiền"\); chia ngược không ra số nguyên ở cột nào, nên nhiều khả năng ô thành tiền ghi sai/);
  assert.match(r1.stderr, /16\.000\.000 \(cột "Thành tiền"\); muốn thành tiền đúng thì cột "Đơn giá" là 3\.200\.000/);
  // Tên đủ một dòng, dài quá cột: tự ngắt trước địa danh, không báo gì về tên.
  const full = path.join(dir, 'full.json');
  fs.writeFileSync(full, JSON.stringify({ ...base, agency: 'Bảo tàng Văn hóa dân gian tỉnh Bình An' }));
  const r2 = node('official-doc-docx.mjs', [full, path.join(dir, 'full.docx'), '--text', path.join(dir, 'full.txt')]);
  assert.equal(r2.status, 0, r2.out);
  assert.ok(!/Tên cơ quan cần xem lại/.test(r2.stderr), r2.stderr);
  assert.match(read(path.join(dir, 'full.txt')), /^SỞ VĂN HÓA TỈNH BÌNH AN\nBẢO TÀNG VĂN HÓA DÂN GIAN\nTỈNH BÌNH AN\n/);
  const doc = readZip(fs.readFileSync(path.join(dir, 'full.docx'))).get('word/document.xml').toString('utf8');
  assert.match(doc, /BẢO TÀNG VĂN HÓA DÂN GIAN<\/w:t>/);
  // Đoạn cuối thân bài giữ cùng trang với câu kết; chữ cho lint không lặp đoạn đó.
  assert.match(doc, /<w:keepNext\/>(?:(?!<\/w:p>).)*?Đề nghị phê duyệt dự toán\./s);
  assert.equal(read(path.join(dir, 'full.txt')).split('Đề nghị phê duyệt dự toán.').length, 2);
});

test('official-doc-docx: cách dòng, cỡ chữ để dồn trang; --check-pdf báo trang trống lớn và trang cuối chỉ có khối ký', async () => {
  const { readZip } = await import('../scripts/bid/lib/zip.mjs');
  const dir = tmp();
  const base = {
    parentAgency: 'Sở Y tế tỉnh C', agency: 'Trung tâm Kiểm nghiệm tỉnh C', number: '09/TTr-TTKN', place: 'Tỉnh C',
    date: '2027-04-08', docType: 'Tờ trình', subject: 'Đề nghị phê duyệt dự toán mua hóa chất năm 2027',
    recipients: ['Sở Y tế tỉnh C'], opening: ['Trung tâm Kiểm nghiệm tỉnh C kính trình Sở Y tế tỉnh C như sau:'],
    body: [{ heading: 'Kiến nghị', paragraphs: ['Đề nghị phê duyệt dự toán.'] }],
    closing: ['Kính trình Sở Y tế tỉnh C xem xét, quyết định.'], archive: 'VT, KN',
    signingAuthority: 'KT. Giám đốc', signerTitle: 'Phó Giám đốc', signer: 'Phạm Thị E',
  };
  const tight = path.join(dir, 'tight.json');
  fs.writeFileSync(tight, JSON.stringify({ ...base, lineSpacing: 1.1, fontSize: 13 }));
  const r1 = node('official-doc-docx.mjs', [tight, path.join(dir, 'tight.docx')]);
  assert.equal(r1.status, 0, r1.out);
  assert.ok(!/Cỡ chữ, cách dòng/.test(r1.stderr), r1.stderr);
  const doc = readZip(fs.readFileSync(path.join(dir, 'tight.docx'))).get('word/document.xml').toString('utf8');
  assert.match(doc, /w:line="264"/);
  assert.match(doc, /<w:sz w:val="26"\/>(?:(?!<\/w:p>).)*?Đề nghị phê duyệt dự toán\./s);
  // Ngoài khoảng của Phụ lục I thì báo và dùng mặc định.
  const wide = path.join(dir, 'wide.json');
  fs.writeFileSync(wide, JSON.stringify({ ...base, lineSpacing: 2, fontSize: 12 }));
  const r2 = node('official-doc-docx.mjs', [wide, path.join(dir, 'wide.docx')]);
  assert.match(r2.stderr, /"fontSize" 12 ngoài cỡ 13-14/);
  assert.match(r2.stderr, /"lineSpacing" 2 ngoài khoảng 1 tới 1,5 lines/);
  // Chữ có vị trí như pdftotext -bbox in ra: trang 2 dừng ở 556pt (trống khoảng 31%), trang 3 chỉ một dòng thân bài trước câu kết.
  const word = (y, t) => `<word xMin="100" yMin="${y}" xMax="150" yMax="${y + 15}">${t}</word>`;
  const page = (...ws) => `<page width="595.32" height="841.92">${word(36, '2')}${ws.join('')}</page>`;
  const bad = path.join(dir, 'bad.html');
  fs.writeFileSync(bad, `<doc>${page(word(700, 'a'), word(760, 'b'))}${page(word(541, 'đồng;'))}${page(word(57, 'UBND.'), word(80, 'định./.'), word(260, 'E'))}${page(word(60, 'Phụ'))}</doc>`);
  const r3 = node('official-doc-docx.mjs', ['--check-pdf', bad]);
  assert.equal(r3.status, 2, r3.out);
  assert.match(r3.stderr, /trang 2 trống khoảng 31% ở cuối, mà văn bản chính còn sang trang 3/);
  assert.match(r3.stderr, /trang 3 \(trang cuối của văn bản chính\) chỉ có 1 dòng thân bài phía trên câu kết/);
  assert.ok(!/trang 1 trống/.test(r3.stderr), r3.stderr);
  const good = path.join(dir, 'good.html');
  fs.writeFileSync(good, `<doc>${page(word(760, 'a'))}${page(word(57, 'b'), word(80, 'c'), word(100, 'd'), word(120, 'e'), word(140, 'định./.'))}</doc>`);
  const r4 = node('official-doc-docx.mjs', ['--check-pdf', good]);
  assert.equal(r4.status, 0, r4.out);
  assert.match(r4.stdout, /văn bản chính 2 trang, không trang nào trống lớn/);
});

test('report-docx: phông theo khoá font, số trang ở chân trang, khối tự do, ảnh dọc thu vừa trang, xuất chữ để soát', async () => {
  const { readZip } = await import('../scripts/bid/lib/zip.mjs');
  const dir = tmp();
  // Ảnh PNG 1x1 hợp lệ, sửa số đo trong phần đầu thành 1080 x 2400 như ảnh chụp điện thoại dọc (script chỉ đọc phần đầu).
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
  png.writeUInt32BE(1080, 16);
  png.writeUInt32BE(2400, 20);
  fs.writeFileSync(path.join(dir, 'phone.png'), png);
  const json = path.join(dir, 'c.json');
  fs.writeFileSync(json, JSON.stringify({
    font: 'Times New Roman', title: 'Báo cáo thử', meta: 'Dữ kiện giả.',
    sections: [{ heading: 'Diễn biến', blocks: [
      'Đoạn dẫn tới `config.yml`.',
      { code: 'ERROR queue=12, workers=4\nWARN dòng hai' },
      { image: { file: 'phone.png', caption: 'Ảnh 1. Màn hình báo lỗi' } },
      'Đoạn đọc ảnh.',
      { table: { columns: ['Giờ', 'Việc'], rows: [['08:10', 'Cập nhật phiên bản']], caption: 'Bảng 1. Mốc giờ' } },
    ] }, { heading: 'Ảnh hẹp', blocks: [{ image: { file: 'phone.png', caption: 'Ảnh 2. Thu theo bề ngang', widthCm: 5 } }] }],
  }));
  const out = path.join(dir, 'r.docx');
  const txt = path.join(dir, 'r.md');
  const r = node('report-docx.mjs', [json, out, '--text', txt]);
  assert.equal(r.status, 0, r.out);
  assert.match(r.stdout, /phone\.png: in 9\.9 x 22\.0 cm.*cao quá trang/);
  assert.match(r.stdout, /phone\.png: in 5\.0 x 11\.1 cm/);
  const zip = readZip(fs.readFileSync(out));
  const doc = zip.get('word/document.xml').toString('utf8');
  const styles = zip.get('word/styles.xml').toString('utf8');
  assert.match(styles, /Times New Roman/);
  assert.doesNotMatch(doc + styles, /Arial/);
  const footer = [...zip.keys()].filter((k) => /^word\/footer\d*\.xml$/.test(k)).map((k) => zip.get(k).toString('utf8')).join('');
  assert.match(footer, /PAGE/);
  assert.match(footer, /NUMPAGES/);
  // Thứ tự khối giữ đúng như trong JSON: đoạn dẫn, mã, ảnh, đoạn đọc ảnh, bảng.
  const order = ['config.yml', 'queue=12, workers=4', 'Ảnh 1. Màn hình', 'Đoạn đọc ảnh', 'Cập nhật phiên bản'].map((s) => doc.indexOf(s));
  assert.ok(order.every((x, i) => x > 0 && (i === 0 || x > order[i - 1])), order.join(','));
  // Ảnh cao nhất 22 cm (EMU = cm x 360000).
  const heights = [...doc.matchAll(/<wp:extent cx="(\d+)" cy="(\d+)"/g)].map((m) => Number(m[2]));
  assert.ok(heights.length === 2 && heights.every((cy) => cy <= 22 * 360000 + 10000), heights.join(','));
  const text = read(txt);
  assert.match(text, /^## 1\. Diễn biến\n\nĐoạn dẫn tới `config\.yml`\.\n\n```\nERROR queue=12/m);
  assert.match(text, /^\| 08:10 \| Cập nhật phiên bản \|$/m);
  // Bỏ số trang khi không cần.
  fs.writeFileSync(json, JSON.stringify({ title: 'Ngắn', pageNumbers: false, sections: [{ heading: 'A', paragraphs: ['Một đoạn.'] }] }));
  assert.equal(node('report-docx.mjs', [json, out]).status, 0);
  assert.ok(![...readZip(fs.readFileSync(out)).keys()].some((k) => /footer/.test(k)));
});

test('report-docx: hàng cuối giữ cùng trang với chú thích bảng, ảnh ngang in đủ 16 cm, báo tên mã nằm ngoài `…`', async () => {
  const { readZip } = await import('../scripts/bid/lib/zip.mjs');
  const dir = tmp();
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
  png.writeUInt32BE(1600, 16);
  png.writeUInt32BE(700, 20);
  fs.writeFileSync(path.join(dir, 'chart.png'), png);
  const json = path.join(dir, 'c.json');
  fs.writeFileSync(json, JSON.stringify({
    title: 'Báo cáo thử', meta: 'Dữ kiện giả, xuất ngày 2026-01-05.',
    sections: [{ heading: 'Lý do', blocks: [
      'Cần đếm lại bảng order_items, khoá `max_retry` đã bọc, tệp app-config.yml và khoá max-idle-time chưa bọc.',
      { image: { file: 'chart.png', widthCm: 16, caption: 'Hình 1. Biểu đồ' } },
      { table: { columns: ['Việc', 'Người làm'], rows: [['Việc đầu', 'An'], ['Đếm order_items', 'HÀNG CUỐI']],
        caption: 'Bảng 1. Việc tiếp theo' } },
      { table: { columns: ['A'], rows: [['BẢNG KHÔNG CHÚ THÍCH']] } },
    ] }],
  }));
  const out = path.join(dir, 'r.docx');
  const r = node('report-docx.mjs', [json, out]);
  assert.equal(r.status, 0, r.out);
  assert.match(r.stdout, /chart\.png: in 16\.0 x 7\.0 cm/);
  const warn = r.stdout.split('\n').find((l) => l.startsWith('Chữ giống tên trong mã')) ?? '';
  assert.match(warn, /order_items \(2 lần\)/);
  assert.match(warn, /app-config\.yml/);
  assert.match(warn, /max-idle-time/);
  assert.doesNotMatch(warn, /max_retry|2026-01-05/);
  const doc = readZip(fs.readFileSync(out)).get('word/document.xml').toString('utf8');
  const paraOf = (s) => doc.slice(doc.lastIndexOf('<w:p>', doc.indexOf(s)), doc.indexOf(s));
  assert.match(paraOf('HÀNG CUỐI'), /<w:keepNext\/>/);
  assert.doesNotMatch(paraOf('Việc đầu'), /<w:keepNext\/>/);
  assert.doesNotMatch(paraOf('BẢNG KHÔNG CHÚ THÍCH'), /<w:keepNext\/>/);
  assert.match(doc, /<w:cantSplit\/>/);
});

test('report-docx: đoạn mở intro trước mục 1, báo mốc giờ có ở nhiều mục', async () => {
  const { readZip } = await import('../scripts/bid/lib/zip.mjs');
  const dir = tmp();
  const json = path.join(dir, 'c.json');
  fs.writeFileSync(json, JSON.stringify({
    title: 'Báo cáo thử', meta: 'Dữ kiện giả, lập lúc 10:00.',
    intro: ['ĐOẠN MỞ: từ 07:05 tới 07:55, khách không thanh toán được.'],
    sections: [
      { heading: 'Thời gian lỗi', paragraphs: ['Lỗi đầu tiên lúc 07:05:12. Sau khi khởi động lại lúc 07:20, lỗi giảm.'] },
      { heading: 'Diễn biến', blocks: [
        { table: { columns: ['Giờ', 'Việc'], rows: [['07:05:12', 'Lỗi đầu tiên'], ['07:20', 'Khởi động lại']] } },
        'Lần khởi động lại lúc 07:20 không làm hết lỗi.',
      ] },
      { heading: 'Việc tiếp theo', paragraphs: ['Chưa có hạn.'] },
    ],
  }));
  const out = path.join(dir, 'r.docx');
  const txt = path.join(dir, 'r.md');
  const r = node('report-docx.mjs', [json, out, '--text', txt]);
  assert.equal(r.status, 0, r.out);
  const doc = readZip(fs.readFileSync(out)).get('word/document.xml').toString('utf8');
  assert.ok(doc.indexOf('ĐOẠN MỞ') > doc.indexOf('Dữ kiện giả') && doc.indexOf('ĐOẠN MỞ') < doc.indexOf('1. Thời gian lỗi'));
  assert.match(read(txt), /^Dữ kiện giả, lập lúc 10:00\.\n\nĐOẠN MỞ/m);
  const line = r.stdout.split('\n').find((l) => l.startsWith('Mốc giờ có ở nhiều mục')) ?? '';
  assert.match(line, /07:20 ở mục 1, 2 \(2 lần\)/);
  assert.match(line, /07:05 ở mục 1, 2/);
  // Nhan đề, meta, intro không tính; mốc chỉ ở một mục thì không báo.
  assert.doesNotMatch(line, /07:55|10:00/);
});

test('official-doc-docx và report-docx tô nền vàng chỗ đánh dấu cần xác nhận, cần bổ sung', async () => {
  const { readZip } = await import('../scripts/bid/lib/zip.mjs');
  const dir = tmp();
  const lit = (file) => [...readZip(fs.readFileSync(file)).get('word/document.xml').toString('utf8')
    .matchAll(/<w:r>(?:(?!<\/w:r>).)*?<w:highlight w:val="yellow"\/>(?:(?!<\/w:r>).)*?<w:t[^>]*>([^<]*)<\/w:t>/g)].map((m) => m[1]);
  const off = path.join(dir, 'tt.json');
  fs.writeFileSync(off, JSON.stringify({
    parentAgency: 'Sở A', agency: 'Trung tâm B', number: '03/TTr-TTB', place: 'Tỉnh A', date: '2027-02-05',
    docType: 'Tờ trình', subject: 'Về việc mua sắm năm 2027', recipients: ['Sở A'],
    opening: ['Trung tâm B mua 10 máy, đơn giá [cần xác nhận: 15 hay 16 triệu đồng] mỗi máy.'],
    closing: ['Kính trình Sở A xem xét.'], archive: 'VT, TTB',
    signingAuthority: 'Giám đốc', signerTitle: 'Giám đốc', signer: '[cần bổ sung: người ký]',
  }));
  const r1 = node('official-doc-docx.mjs', [off, path.join(dir, 'tt.docx')]);
  assert.equal(r1.status, 0, r1.out);
  assert.ok(lit(path.join(dir, 'tt.docx')).includes('[cần xác nhận: 15 hay 16 triệu đồng]'));
  const rep = path.join(dir, 'r.json');
  fs.writeFileSync(rep, JSON.stringify({ title: 'Báo cáo thử', sections: [{ heading: 'Diễn biến',
    blocks: ['Lỗi bắt đầu lúc [cần xác nhận: giờ], sau khi cập nhật `config.yml` [Cần bổ sung phiên bản].'] }] }));
  const r2 = node('report-docx.mjs', [rep, path.join(dir, 'r.docx')]);
  assert.equal(r2.status, 0, r2.out);
  assert.deepEqual(lit(path.join(dir, 'r.docx')), ['[cần xác nhận: giờ]', '[Cần bổ sung phiên bản]']);
});

test('remind.mjs in một dòng nhắc dùng vina-me cho hook UserPromptSubmit', () => {
  const r = node('remind.mjs', []);
  assert.equal(r.status, 0, r.out);
  assert.match(r.stdout, /vina-me/);
  assert.equal(r.stdout.trim().split('\n').length, 1);
});

// Đọc danh sách tệp trong zip từ central directory, để test chạy được cả trên Windows lẫn Ubuntu mà không cần lệnh unzip.
function zipEntries(file) {
  const buf = fs.readFileSync(file);
  const end = buf.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  let at = buf.readUInt32LE(end + 16);
  const names = [];
  for (let i = 0; i < buf.readUInt16LE(end + 10); i++) {
    const nameLen = buf.readUInt16LE(at + 28);
    names.push(buf.toString('utf8', at + 46, at + 46 + nameLen));
    at += 46 + nameLen + buf.readUInt16LE(at + 30) + buf.readUInt16LE(at + 32);
  }
  return names;
}

test('build-zip đặt mọi tệp dưới thư mục vina-me/, có SKILL.md và references, bỏ evals, tests, .github', () => {
  const out = path.join(tmp(), 'vina-me.zip');
  const r = spawnSync(process.execPath, [path.join(ROOT, '.github', 'scripts', 'build-zip.mjs'), '--out', out], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  const names = zipEntries(out);
  assert.ok(names.includes('vina-me/SKILL.md'));
  assert.ok(names.includes('vina-me/references/core-rules.md'));
  assert.ok(names.includes('vina-me/scripts/lint.mjs'));
  assert.ok(names.every((n) => n.startsWith('vina-me/')));
  assert.ok(!names.some((n) => /^vina-me\/(evals|tests|\.github|assets)\//.test(n)));
});

test('build-zip gặp option lạ thì dừng, không ghi tệp', () => {
  const out = path.join(tmp(), 'vina-me.zip');
  const r = spawnSync(process.execPath, [path.join(ROOT, '.github', 'scripts', 'build-zip.mjs'), '--outt', out], { encoding: 'utf8' });
  assert.equal(r.status, 2);
  assert.ok(!fs.existsSync(out));
});

// ChatGPT bản Free, Go cho 1.500 ký tự custom instructions, bản trả phí cho 5.000; đếm theo độ dài chuỗi.
test('bản rút gọn cho ChatGPT, Gemini vừa ô custom instructions', () => {
  const dir = path.join(ROOT, 'custom-instructions');
  assert.ok(read(path.join(dir, 'short.md')).trim().normalize('NFC').length <= 1500);
  assert.ok(read(path.join(dir, 'long.md')).trim().normalize('NFC').length <= 5000);
});

test('lint bắt chữ khen, lời giục của quảng cáo, câu mở "Bạn đã bao giờ"; chữ "nhất" chỉ ghi chú khi bài bán hàng', () => {
  const dir = tmp();
  const ad = path.join(dir, 'ad.md');
  fs.writeFileSync(ad, 'Bạn đã bao giờ thèm một ổ bánh mì nóng? Siêu phẩm bánh mì hoa cúc đẳng cấp nhất quận 3 đã có mặt.\n\nGiá chỉ 45.000 đồng. Nhanh tay đặt hàng kẻo lỡ nhé!\n');
  const o = node('lint.mjs', [ad]).stdout;
  assert.match(o, /- câu mở bằng "Bạn đã bao giờ"/);
  assert.match(o, /- chữ khen, lời giục của quảng cáo: siêu phẩm, đẳng cấp, nhanh tay, kẻo lỡ/);
  assert.match(o, /· bài bán hàng có đẳng cấp nhất/);
  const tech = path.join(dir, 'tech.md');
  fs.writeFileSync(tech, 'Máy chủ lớn nhất có 64 GB RAM. Đây là cách duy nhất để chạy lại job khi hàng đợi bị kẹt.\n');
  assert.doesNotMatch(node('lint.mjs', [tech]).stdout, /Luật Quảng cáo/);
});

test('lint đếm cụm chăm sóc khách dịch sát tiếng Anh', () => {
  const dir = tmp();
  const file = path.join(dir, 'reply.md');
  fs.writeFileSync(file, 'Cảm ơn bạn đã liên hệ với chúng tôi. Chúng tôi rất tiếc vì sự bất tiện này, vui lòng cung cấp mã đơn hàng để kiểm tra.\n');
  assert.match(node('lint.mjs', [file]).stdout, /sự bất tiện/);
});

test('check-translation báo mục danh sách, mã trong dòng, con số bị sót; bản dịch đủ thì thoát 0', () => {
  const dir = tmp();
  const src = path.join(dir, 'src.md');
  fs.writeFileSync(src, '# Title\n\nRun `ls -la` then open https://x.example/a. It needs 1.5 GB and takes 10 minutes.\n\n1. Step one\n2. Step two\n');
  const bad = path.join(dir, 'bad.md');
  fs.writeFileSync(bad, '# Tiêu đề\n\nChạy `ls -l` rồi mở https://x.example/a. Cần 1,5 GB.\n\n1. Bước một\n');
  const r = spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'check-translation.mjs'), src, bad], { encoding: 'utf8' });
  assert.equal(r.status, 1);
  assert.match(r.stdout, /mục danh sách: bản gốc 2, bản dịch 1/);
  assert.match(r.stdout, /`ls -la`/);
  assert.match(r.stdout, /không có: 10 /);
  const good = path.join(dir, 'good.md');
  fs.writeFileSync(good, '# Tiêu đề\n\nChạy `ls -la` rồi mở https://x.example/a. Lệnh cần 1,5 GB và chạy mất 10 phút.\n\n1. Bước một\n2. Bước hai\n');
  assert.equal(spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'check-translation.mjs'), src, good], { encoding: 'utf8' }).status, 0);
  const missing = spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'check-translation.mjs'), src, path.join(dir, 'none.md')], { encoding: 'utf8' });
  assert.equal(missing.status, 2);
  assert.match(missing.stderr, /Không thấy tệp: .*none\.md/);
});

test('lint liệt kê số hiệu văn bản pháp luật và số điều để đối chiếu', () => {
  const dir = tmp();
  const file = path.join(dir, 'legal.md');
  fs.writeFileSync(file, 'Căn cứ Nghị định số 145/2020/NĐ-CP và Quyết định số 2318/QĐ-UBND, theo Điều 112 Bộ luật Lao động, công ty cho nhân viên nghỉ Tết năm ngày.\n');
  assert.match(node('lint.mjs', [file]).stdout, /· dẫn văn bản pháp luật: 145\/2020\/NĐ-CP, 2318\/QĐ-UBND, Điều 112/);
});

test('lint bắt chữ gõ theo Unicode tổ hợp; --nfc đổi tệp sang dựng sẵn', () => {
  const dir = tmp();
  const file = path.join(dir, 'nfd.md');
  fs.writeFileSync(file, 'Ho\u0300a đọc la\u0323i tài liệu này trước khi gửi cho cả nhóm ở văn phòng.\n');
  assert.match(node('lint.mjs', [file]).stdout, /- chữ gõ theo Unicode tổ hợp: 2 chữ, như Hòa, lại/);
  const out = node('lint.mjs', ['--nfc', file]).stdout;
  assert.match(out, /Đã đổi/);
  assert.doesNotMatch(out, /tổ hợp/);
  assert.equal(fs.readFileSync(file, 'utf8'), 'Hòa đọc lại tài liệu này trước khi gửi cho cả nhóm ở văn phòng.\n'.normalize('NFC'));
});

test('plugin.json cùng số phiên bản với SKILL.md, marketplace trỏ về thư mục gốc', () => {
  const skill = read(path.join(ROOT, 'SKILL.md'));
  const version = skill.match(/version: "([^"]+)"/)[1];
  const plugin = JSON.parse(read(path.join(ROOT, '.claude-plugin', 'plugin.json')));
  assert.equal(plugin.name, 'vina-me');
  assert.equal(plugin.version, version);
  const market = JSON.parse(read(path.join(ROOT, '.claude-plugin', 'marketplace.json')));
  assert.deepEqual(market.plugins.map((p) => [p.name, p.source]), [['vina-me', './']]);
});

test('try/try.js chạy được lint.mjs: lint chỉ import node:fs, đúng một dòng, và chạy qua fs giả', async () => {
  const src = read(path.join(ROOT, 'scripts', 'lint.mjs'));
  assert.deepEqual(src.match(/^import .*$/gm), ["import fs from 'node:fs';"]);
  const patched = src.replace(/^import fs from 'node:fs';$/m, 'const fs = globalThis.__vinaFs;');
  const body = 'Siêu phẩm đẳng cấp đã có mặt, nhanh tay đặt hàng kẻo lỡ nhé.\n';
  globalThis.__vinaFs = { readFileSync: () => body, existsSync: () => true, writeFileSync() {} };
  const real = { process: globalThis.process, log: console.log };
  const out = [];
  globalThis.process = { argv: ['node', 'lint.mjs', 'bai-viet.md'], exit: (c) => { throw new Error('exit ' + c); } };
  console.log = (...a) => out.push(a.join(' '));
  try {
    await import('data:text/javascript;base64,' + Buffer.from(patched).toString('base64'));
  } finally {
    globalThis.process = real.process;
    console.log = real.log;
  }
  assert.match(out.join('\n'), /- chữ khen, lời giục của quảng cáo: siêu phẩm, đẳng cấp/);
});

test('description của SKILL.md đặt trong ngoặc đơn YAML và không quá 1024 ký tự, để trình đọc YAML chặt (npx skills) đọc được', () => {
  const line = read(path.join(ROOT, 'SKILL.md')).split('\n')[2];
  const m = line.match(/^description: '(.*)'$/);
  assert.ok(m, 'description phải đặt trong ngoặc đơn, vì giá trị có dấu hai chấm theo sau là dấu cách');
  assert.ok(!/(?<!')'(?!')/.test(m[1]), 'dấu nháy đơn bên trong phải viết đôi');
  assert.ok(m[1].length <= 1024);
});
