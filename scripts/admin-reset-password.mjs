#!/usr/bin/env node
/**
 * Local-only Admin Password & Session Secret Generator (`npm run admin:reset-password`).
 *
 * Security guarantees:
 * - Generates a high-entropy 24-character password using `crypto.randomBytes` (CSPRNG).
 * - Writes ONLY to `.env.local` (strictly ignored by `.gitignore`, NEVER committed to Git).
 * - Preserves all unrelated entries in `.env.local`.
 * - Supports optional flags:
 *     --username=<name>    Override ADMIN_USERNAME (default: admin)
 *     --hash               Store ADMIN_PASSWORD as `sha256:<hex>` in `.env.local`
 *     --rotate-secret      Force rotating ADMIN_SESSION_SECRET even if already set
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const ENV_LOCAL_PATH = path.join(ROOT_DIR, '.env.local');
const GITIGNORE_PATH = path.join(ROOT_DIR, '.gitignore');

// Unambiguous high-entropy alphabet (excludes 0/O/1/l/I and shell/env metacharacters $"'`\#)
const UPPER = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const LOWER = 'abcdefghijkmnopqrstuvwxyz';
const DIGITS = '23456789';
const SYMBOLS = '!@%^&*-_=+?';
const ALL_CHARS = UPPER + LOWER + DIGITS + SYMBOLS;

function pickRandomChar(alphabet) {
  const limit = 256 - (256 % alphabet.length);
  while (true) {
    const byte = crypto.randomBytes(1)[0];
    if (byte < limit) {
      return alphabet[byte % alphabet.length];
    }
  }
}

function generateStrongPassword(length = 24) {
  const chars = [
    pickRandomChar(UPPER),
    pickRandomChar(UPPER),
    pickRandomChar(LOWER),
    pickRandomChar(LOWER),
    pickRandomChar(DIGITS),
    pickRandomChar(DIGITS),
    pickRandomChar(SYMBOLS),
    pickRandomChar(SYMBOLS),
  ];
  while (chars.length < length) {
    chars.push(pickRandomChar(ALL_CHARS));
  }
  // Fisher-Yates shuffle using CSPRNG
  for (let i = chars.length - 1; i > 0; i--) {
    const j = crypto.randomInt(0, i + 1);
    const tmp = chars[i];
    chars[i] = chars[j];
    chars[j] = tmp;
  }
  return chars.join('');
}

function upsertEnvContent(existingContent, updates) {
  const lines = existingContent ? existingContent.split(/\r?\n/) : [];
  const seen = new Set();
  const nextLines = lines.map((line) => {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=/);
    if (match && Object.prototype.hasOwnProperty.call(updates, match[1])) {
      const key = match[1];
      seen.add(key);
      return `${key}=${updates[key]}`;
    }
    return line;
  });

  // Remove trailing blank lines before appending new keys
  while (nextLines.length > 0 && nextLines[nextLines.length - 1].trim() === '') {
    nextLines.pop();
  }

  for (const [key, value] of Object.entries(updates)) {
    if (!seen.has(key)) {
      nextLines.push(`${key}=${value}`);
    }
  }
  return `${nextLines.join('\n')}\n`;
}

function assertEnvLocalIgnored() {
  if (!fs.existsSync(GITIGNORE_PATH)) {
    throw new Error('Không tìm thấy .gitignore ở thư mục gốc dự án — dừng thao tác để bảo vệ bí mật.');
  }
  const gitignore = fs.readFileSync(GITIGNORE_PATH, 'utf-8');
  if (!/(^|\n)\.env\.local(\n|$)|(^|\n)\*\.local(\n|$)/m.test(gitignore)) {
    throw new Error('.gitignore chưa chặn .env.local — dừng thao tác để tránh lộ mật khẩu lên Git.');
  }
}

function main() {
  assertEnvLocalIgnored();

  const args = process.argv.slice(2);
  const useHash = args.includes('--hash');
  const rotateSecret = args.includes('--rotate-secret');
  const userArg = args.find((a) => a.startsWith('--username='));
  const username = (userArg ? userArg.slice('--username='.length).trim() : '') || 'admin';

  const existing = fs.existsSync(ENV_LOCAL_PATH) ? fs.readFileSync(ENV_LOCAL_PATH, 'utf-8') : '';
  const existingSecretMatch = existing.match(/^\s*ADMIN_SESSION_SECRET\s*=\s*(.+)\s*$/m);
  const currentSecret = existingSecretMatch ? existingSecretMatch[1].trim() : '';

  const plainPassword = generateStrongPassword(24);
  const sha256Digest = crypto.createHash('sha256').update(plainPassword, 'utf-8').digest('hex');
  const storedPasswordValue = useHash ? `sha256:${sha256Digest}` : plainPassword;
  const sessionSecret =
    !rotateSecret && currentSecret.length >= 32
      ? currentSecret
      : crypto.randomBytes(32).toString('hex');

  const updatedContent = upsertEnvContent(existing, {
    ADMIN_USERNAME: username,
    ADMIN_PASSWORD: storedPasswordValue,
    ADMIN_SESSION_SECRET: sessionSecret,
  });

  fs.writeFileSync(ENV_LOCAL_PATH, updatedContent, { encoding: 'utf-8', mode: 0o600 });
  try {
    fs.chmodSync(ENV_LOCAL_PATH, 0o600);
  } catch {
    // ignore on platforms without POSIX chmod
  }

  console.log('\n========================================================================');
  console.log('  ĐÃ CẤP LẠI MẬT KHẨU QUẢN TRỊ AN TOÀN VÀO .env.local (GITIGNORED)');
  console.log('========================================================================');
  console.log(`  • Tài khoản (ADMIN_USERNAME)        : ${username}`);
  console.log(`  • Mật khẩu mới (để đăng nhập)       : ${plainPassword}`);
  console.log(`  • Dạng băm SHA-256 (tùy chọn bảo mật): sha256:${sha256Digest}`);
  console.log(`  • Khóa phiên (ADMIN_SESSION_SECRET) : ${sessionSecret}`);
  console.log('------------------------------------------------------------------------');
  console.log('  HƯỚNG DẪN ĐỒNG BỘ LÊN VERCEL PRODUCTION (2 BƯỚC):');
  console.log('  1. Vào Vercel Dashboard → Project → Settings → Environment Variables');
  console.log('     Cập nhật 3 biến: ADMIN_USERNAME, ADMIN_PASSWORD, ADMIN_SESSION_SECRET');
  console.log('     (ADMIN_PASSWORD có thể dán trực tiếp mật khẩu mới hoặc chuỗi sha256:...)');
  console.log('  2. Vào Deployments → chọn bản mới nhất → bấm Redeploy để áp dụng ngay.');
  console.log('========================================================================\n');
}

main();
