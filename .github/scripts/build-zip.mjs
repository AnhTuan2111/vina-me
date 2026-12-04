#!/usr/bin/env node
// Dựng vina-me.zip để người dùng Claude trên web, ứng dụng desktop tải lên ở mục Skills mà không phải tự đổi tên thư mục.
// Claude chỉ nhận zip có một thư mục ở trên cùng, tên trùng trường name của SKILL.md, nên mọi tệp nằm dưới "vina-me/".
// Workflow .github/workflows/release-zip.yml gọi script này mỗi khi có bản phát hành rồi gắn tệp zip vào bản đó.
//
//   node .github/scripts/build-zip.mjs                          lấy từ HEAD, ghi ra ./vina-me.zip
//   node .github/scripts/build-zip.mjs --ref v0.29.0 --out x.zip
//
// Chỉ lấy phần skill dùng tới: SKILL.md, references/, scripts/, mẫu bộ nhớ, giấy phép. Bỏ evals/ (đề thử và bài làm), tests/,
// assets/ và .github/. Tệp lấy từ commit của --ref qua git archive, nên tệp đang sửa mà chưa commit không vào zip.

import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ZIP_PATHS = ['SKILL.md', 'LICENSE', 'references', 'scripts', 'memory-template'];

const args = process.argv.slice(2);
if (args.includes('--help')) {
  console.log('node .github/scripts/build-zip.mjs [--ref <commit hay tag>] [--out <tệp zip>]');
  process.exit(0);
}
const known = ['--ref', '--out'];
for (let i = 0; i < args.length; i += 2) {
  if (!known.includes(args[i]) || args[i + 1] === undefined) {
    console.error(`Option không hợp lệ: ${args[i]}. Chỉ nhận --ref <commit hay tag> và --out <tệp zip>.`);
    process.exit(2);
  }
}
const valueOf = (name) => { const i = args.indexOf(name); return i === -1 ? undefined : args[i + 1]; };
const ref = valueOf('--ref') ?? 'HEAD';
const out = path.resolve(valueOf('--out') ?? 'vina-me.zip');

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const r = spawnSync('git', ['-C', root, 'archive', '--format=zip', '--prefix=vina-me/', '-o', out, ref, '--', ...ZIP_PATHS], { encoding: 'utf8' });
if (r.status !== 0) {
  console.error(`git archive không chạy được với ${ref}: ${r.stderr.trim()}`);
  process.exit(1);
}
console.log(`Đã ghi ${out} từ ${ref}.`);
