/**
 * TOTP（RFC 6238，HMAC-SHA1 / 30 秒 / 6 位）与恢复码工具（零依赖，Node 22）
 */
import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto'

const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'

export function base32Encode(buf) {
  let bits = 0
  let value = 0
  let out = ''
  for (const byte of buf) {
    value = (value << 8) | byte
    bits += 8
    while (bits >= 5) {
      out += B32[(value >>> (bits - 5)) & 31]
      bits -= 5
    }
  }
  if (bits > 0) out += B32[(value << (5 - bits)) & 31]
  return out
}

export function base32Decode(str) {
  const clean = String(str || '').toUpperCase().replace(/[^A-Z2-7]/g, '')
  let bits = 0
  let value = 0
  const bytes = []
  for (const ch of clean) {
    const idx = B32.indexOf(ch)
    if (idx === -1) continue
    value = (value << 5) | idx
    bits += 5
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 0xff)
      bits -= 8
    }
  }
  return Buffer.from(bytes)
}

export function generateTotpSecret() {
  return base32Encode(randomBytes(20))
}

function hotp(secret, counter) {
  const key = base32Decode(secret)
  const buf = Buffer.alloc(8)
  buf.writeBigUInt64BE(BigInt(counter))
  const mac = createHmac('sha1', key).update(buf).digest()
  const offset = mac[mac.length - 1] & 0x0f
  const code = ((mac[offset] & 0x7f) << 24)
    | ((mac[offset + 1] & 0xff) << 16)
    | ((mac[offset + 2] & 0xff) << 8)
    | (mac[offset + 3] & 0xff)
  return String(code % 1_000_000).padStart(6, '0')
}

export function totpCode(secret, step = Math.floor(Date.now() / 30000)) {
  return hotp(secret, step)
}

export function verifyTotp(secret, token, window = 1) {
  const s = String(token || '').replace(/\s+/g, '')
  if (!/^\d{6}$/.test(s)) return false
  if (!secret) return false
  const step = Math.floor(Date.now() / 30000)
  const got = Buffer.from(s)
  for (let i = -window; i <= window; i++) {
    const expected = Buffer.from(hotp(secret, step + i))
    if (got.length === expected.length && timingSafeEqual(got, expected)) return true
  }
  return false
}

export function otpauthUrl({ secret, account = 'admin', issuer = 'GH-Proxy' }) {
  const label = encodeURIComponent(`${issuer}:${account}`)
  const params = new URLSearchParams({
    secret,
    issuer,
    algorithm: 'SHA1',
    digits: '6',
    period: '30',
  })
  return `otpauth://totp/${label}?${params.toString()}`
}

export function hashRecoveryCode(code) {
  const normalized = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '')
  return createHash('sha256').update('gh-proxy-recovery:' + normalized).digest('hex')
}

export function generateRecoveryCodes(count = 8) {
  const codes = []
  for (let i = 0; i < count; i++) {
    const raw = randomBytes(5).toString('hex').toUpperCase()
    codes.push(raw.slice(0, 5) + '-' + raw.slice(5))
  }
  return codes
}