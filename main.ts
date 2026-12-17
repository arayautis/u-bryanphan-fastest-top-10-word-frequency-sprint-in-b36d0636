// Fastest Top-10 Word Frequency Sprint in Node (make.fun)
//
// One pass over the raw input Buffer, no string allocation per occurrence:
//  - words of 1-3 letters go to direct radix counters (26 / 676 / 17576
//    buckets indexed by their letters), never touching the hash table;
//  - longer words go to a custom open-addressing hash table over the bytes
//    (multiplier-137 xor hash, linear probing). A probe hit is only counted
//    after the stored word's bytes compare equal in full (inline loop for
//    short words, native memcmp via Buffer.compare for long ones), so hash
//    collisions can never merge two different words;
//  - inserted slots are recorded in a list, so the final scan touches only
//    distinct words, not the whole table;
//  - the top 10 is kept as a small sorted list (count desc, word asc);
//    candidates tied at the 10th count are filtered by a byte-wise
//    lexicographic comparison before any string is materialised.
//
// Input : the only file in /input, named <id>.in (lowercase a-z words
//         separated by spaces, tabs, LFs and CRs).
// Output: /output/<id>.out, up to 10 lines "<word> <count>".

import { readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const inName = readdirSync('/input').find((f) => f.endsWith('.in'));
const buf = readFileSync('/input/' + inName);
const n = buf.length;

// Hash table sized from the input: distinct words cannot exceed the word
// count, and a word plus its separator averages well over 3 bytes, so
// cap >= n/3 keeps the load factor low without a huge table.
let cap = 1024;
while (cap < n / 3 && cap < 524288) cap <<= 1;
const mask = cap - 1;
const starts = new Int32Array(cap).fill(-1); // offset of first occurrence
const lens = new Int32Array(cap);
const counts = new Int32Array(cap);
const hashes = new Uint32Array(cap);
const used = new Int32Array(cap); // inserted slot indices, in order
let usedN = 0;

const c1 = new Int32Array(26);
const c2 = new Int32Array(676);
const c3 = new Int32Array(17576);

let i = 0;
while (i < n) {
  let b = buf[i];
  if (b < 97 || b > 122) { i++; continue; } // whitespace separator
  const start = i;
  const b0 = b; // first letter, reused by the short-word counters below
  let h = 2166136261 >>> 0;
  while (i < n) {
    b = buf[i];
    if (b < 97 || b > 122) break;
    h = (Math.imul(h, 137) ^ b) >>> 0;
    i++;
  }
  const len = i - start;
  if (len === 1) { c1[b0 - 97]++; continue; }
  if (len === 2) { c2[(b0 - 97) * 26 + buf[start + 1] - 97]++; continue; }
  if (len === 3) {
    c3[((b0 - 97) * 26 + buf[start + 1] - 97) * 26 + buf[start + 2] - 97]++;
    continue;
  }
  let idx = h & mask;
  for (;;) {
    const s = starts[idx];
    if (s === -1) {
      starts[idx] = start;
      lens[idx] = len;
      counts[idx] = 1;
      hashes[idx] = h;
      used[usedN++] = idx;
      break;
    }
    if (hashes[idx] === h && lens[idx] === len) {
      let eq;
      if (len > 24) {
        eq = buf.compare(buf, start, start + len, s, s + len) === 0;
      } else {
        eq = true;
        for (let k = 0; k < len; k++) {
          if (buf[s + k] !== buf[start + k]) { eq = false; break; }
        }
      }
      if (eq) { counts[idx]++; break; }
    }
    idx = (idx + 1) & mask;
  }
}

// Top 10, kept sorted by count descending then word ascending.
const top = [];
function consider(w, c) {
  if (c === 0) return;
  if (top.length === 10) {
    const l = top[9];
    if (c < l.c || (c === l.c && w >= l.w)) return;
  }
  let p = top.length;
  while (p > 0 && (top[p - 1].c < c || (top[p - 1].c === c && top[p - 1].w > w))) p--;
  top.splice(p, 0, { w, c });
  if (top.length > 10) top.length = 10;
}

for (let k = 0; k < 26; k++) consider(String.fromCharCode(97 + k), c1[k]);
for (let k = 0; k < 676; k++) {
  if (c2[k]) consider(String.fromCharCode(97 + ((k / 26) | 0), 97 + (k % 26)), c2[k]);
}
for (let k = 0; k < 17576; k++) {
  if (c3[k]) {
    consider(
      String.fromCharCode(97 + ((k / 676) | 0), 97 + (((k / 26) | 0) % 26), 97 + (k % 26)),
      c3[k],
    );
  }
}
for (let u = 0; u < usedN; u++) {
  const idx = used[u];
  const s = starts[idx];
  const c = counts[idx];
  const len = lens[idx];
  if (top.length === 10) {
    const l = top[9];
    if (c < l.c) continue;
    if (c === l.c) {
      // Byte-wise lexicographic filter against the current 10th word,
      // without materialising this candidate as a string.
      const lw = l.w;
      const m = Math.min(len, lw.length);
      let gt = false;
      let lt = false;
      for (let k = 0; k < m; k++) {
        const d = buf[s + k] - lw.charCodeAt(k);
        if (d) { gt = d > 0; lt = d < 0; break; }
      }
      if (!lt && (gt || len >= lw.length)) continue;
    }
  }
  consider(buf.toString('latin1', s, s + len), c);
}

mkdirSync('/output', { recursive: true });
writeFileSync(
  '/output/' + inName.slice(0, -3) + '.out',
  top.map((e) => e.w + ' ' + e.c).join('\n') + (top.length ? '\n' : ''),
);
