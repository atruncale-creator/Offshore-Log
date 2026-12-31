/* Reader for the compact form NOAA's depth service sends when asked for format=lerc, version 1 ("CntZImage").
   Only that one form, and only what the app needs: one sheet of 32-bit depths.

   The format is Esri's Limited Error Raster Compression. This reader was written for Greenhorn, following
   the layout in Esri's reference decoder (LercDecode.js, Copyright 2015-2021 Esri, licensed under the
   Apache License, Version 2.0: http://www.apache.org/licenses/LICENSE-2.0). That decoder is distributed
   on an "AS IS" basis, without warranties or conditions of any kind; so is this one.

   lercRead(buffer) gives {w, h, tol, a}: a is a Float32Array of w * h values, top row first; tol is the most
   any value can be off by, as written in the file. A place the file marks as having no value reads as 0, which is
   what the plain form sends there and what the app already treats as "no answer here".
   Anything unexpected throws, and the caller asks for the plain form instead. */
window.lercRead = buf => {
  const u8 = new Uint8Array(buf), dv = new DataView(buf), end = buf.byteLength, need = n => { if (n > end) throw new Error('lerc: cut short'); };
  need(34); for (let i = 0; i < 10; i++) if (u8[i] !== 'CntZImage '.charCodeAt(i)) throw new Error('lerc: not version 1');
  if (dv.getInt32(10, true) !== 11 || dv.getInt32(14, true) !== 8) throw new Error('lerc: unknown kind');
  const h = dv.getUint32(18, true), w = dv.getUint32(22, true), tol = dv.getFloat64(26, true), n = w * h; let p = 34;
  if (!(w > 0 && h > 0 && n <= 1 << 24) || !(tol >= 0)) throw new Error('lerc: bad size');
  /* which places have a value: one bit each, run-length packed; or none of that, when all do (or none do) */
  need(p + 16); const mBy = dv.getUint32(p, true), mBx = dv.getUint32(p + 4, true), mN = dv.getUint32(p + 8, true), mMax = dv.getFloat32(p + 12, true); p += 16; let bits = null;
  if (mN > 0) { need(p + mN); bits = new Uint8Array(Math.ceil(n / 8)); let ip = p, op = 0, c = dv.getInt16(ip, true); ip += 2;
    do { if (c > 0) { if (op + c > bits.length || ip + c > p + mN) throw new Error('lerc: mask'); while (c--) bits[op++] = u8[ip++]; } else { const v = u8[ip++]; c = -c; if (op + c > bits.length) throw new Error('lerc: mask'); while (c--) bits[op++] = v; } c = dv.getInt16(ip, true); ip += 2; } while (ip < p + mN);
    if (c !== -32768 || op < bits.length) throw new Error('lerc: mask ends early'); p += mN; }
  else if (mBy === 0 && mBx === 0 && mMax === 0) return {w, h, tol, a: new Float32Array(n)}; /* nothing has a value */
  const has = bits ? i => bits[i >> 3] & (128 >> (i & 7)) : null;
  /* the values, in blocks */
  need(p + 16); const nBy = dv.getUint32(p, true), nBx = dv.getUint32(p + 4, true), pN = dv.getUint32(p + 8, true), max = dv.getFloat32(p + 12, true); p += 16; const stop = p + pN; need(stop);
  if (!nBx || !nBy || nBx > w || nBy > h) throw new Error('lerc: bad blocks');
  const a = new Float32Array(n), bw = Math.floor(w / nBx), bh = Math.floor(h / nBy), scale = 2 * tol;
  for (let by = 0; by <= nBy; by++) { const th = by !== nBy ? bh : h % nBy; if (!th) continue;
    for (let bx = 0; bx <= nBx; bx++) { const tw = bx !== nBx ? bw : w % nBx; if (!tw) continue;
      if (p >= stop) throw new Error('lerc: blocks cut short'); let hb = u8[p++]; const enc = hb & 63; if (enc > 3) throw new Error('lerc: unknown block');
      const o0 = (by * bh) * w + bx * bw; let off = 0, bpp = 0, cnt = 0;
      if (enc !== 2 && hb !== 0) { const t = hb >> 6; if (t === 2) { off = dv.getInt8(p); p += 1; } else if (t === 1) { off = dv.getInt16(p, true); p += 2; } else if (t === 0) { off = dv.getFloat32(p, true); p += 4; } else throw new Error('lerc: offset');
        if (enc === 1) { hb = u8[p++]; bpp = hb & 63; const t2 = hb >> 6; if (t2 === 2) { cnt = u8[p]; p += 1; } else if (t2 === 1) { cnt = dv.getUint16(p, true); p += 2; } else if (t2 === 0) { cnt = dv.getUint32(p, true); p += 4; } else throw new Error('lerc: count'); } }
      if (enc >= 2) { const v = enc === 2 ? 0 : off; for (let y = 0; y < th; y++) for (let x = 0, o = o0 + y * w; x < tw; x++, o++) if (!has || has(o)) a[o] = v; continue; }
      if (enc === 0) { /* plain 32-bit values, one for each place in the block that has one */
        for (let y = 0; y < th; y++) for (let x = 0, o = o0 + y * w; x < tw; x++, o++) if (!has || has(o)) { if (p + 4 > stop) throw new Error('lerc: plain block cut short'); a[o] = dv.getFloat32(p, true); p += 4; } continue; }
      /* packed: each value is a whole number of steps (twice the allowed error) above the block's lowest, bpp bits each, in 32-bit words read from the top bit down */
      if (bpp > 32) throw new Error('lerc: bits'); const nb = Math.ceil(cnt * bpp / 8); if (p + nb > stop) throw new Error('lerc: packed block cut short');
      const nmax = Math.ceil((max - off) / scale), mask = 2 ** bpp - 1; let ip = p, left = 0, word = 0, k = 0;
      const next = () => { let v = 0; const m = Math.min(4, p + nb - ip); for (let i = 0; i < m; i++) v |= u8[ip + i] << (8 * i); ip += 4; if (m < 4) v <<= 8 * (4 - m); return v >>> 0; }; /* the last word may be short: its bytes sit at the top */
      for (let y = 0; y < th; y++) for (let x = 0, o = o0 + y * w; x < tw; x++, o++) if (!has || has(o)) { if (k++ >= cnt) throw new Error('lerc: more places than values'); let q = 0;
        if (bpp) { if (!left) { word = next(); left = 32; }
          if (left >= bpp) { q = (word >>> (left - bpp)) & mask; left -= bpp; } else { const miss = bpp - left; q = ((word & mask) << miss) & mask; word = next(); left = 32 - miss; q += word >>> left; } q >>>= 0; }
        a[o] = q < nmax ? off + q * scale : max; }
      if (k !== cnt) throw new Error('lerc: fewer places than values'); p += nb; } }
  if (p !== stop) throw new Error('lerc: length does not add up');
  return {w, h, tol, a};
};
