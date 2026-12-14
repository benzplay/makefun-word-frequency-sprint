// Fastest Top-10 Word Frequency Sprint in Node (make.fun).
// Reads the only /input/<id>.in (ASCII lowercase words separated by
// whitespace), writes the ten most frequent words to /output/<id>.out,
// highest count first, ties in ascending byte order.
//
// One pass over the raw bytes: words are hashed as they are scanned and
// counted in a custom open-addressing table keyed by (hash, length) with
// an exact byte comparison on every hash hit, so no string is allocated
// per occurrence and hash collisions can never merge different words.
// The table stores each distinct word's first offset/length in the input
// buffer; the top ten are then picked by scanning the distinct slots,
// comparing candidate words as bytes in the buffer (Buffer.compare is
// lexicographic byte order, a word that begins another coming first),
// and only the final ten words are materialised as strings.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';

const inputDir = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const name = readdirSync(inputDir).find((f) => f.endsWith('.in'));
const buf = readFileSync(inputDir + '/' + name);
const n = buf.length;

// Table capacity: sized from the input length, grown (rehashing the
// distinct slots) if the distinct count passes 70% load.
let cap = 1024;
while (cap < n / 8 && cap < 262144) cap <<= 1;
let mask = cap - 1;
let starts = new Int32Array(cap);
let lens = new Int32Array(cap);
let counts = new Uint32Array(cap); // counts[j] === 0 marks an empty slot
let hashes = new Int32Array(cap);
let slots = new Int32Array(8192); // occupied slot indices, for the top-10 scan
let distinct = 0;
let growAt = (cap * 7) / 10; // grow past 70% load; precomputed for the hot loop

function grow() {
  const os = starts, ol = lens, oc = counts, oh = hashes;
  cap <<= 1;
  mask = cap - 1;
  growAt = (cap * 7) / 10;
  starts = new Int32Array(cap);
  lens = new Int32Array(cap);
  counts = new Uint32Array(cap);
  hashes = new Int32Array(cap);
  for (let d = 0; d < distinct; d++) {
    const i = slots[d];
    let j = (oh[i] ^ (oh[i] >>> 16)) & mask;
    while (counts[j]) j = (j + 1) & mask;
    starts[j] = os[i];
    lens[j] = ol[i];
    counts[j] = oc[i];
    hashes[j] = oh[i];
    slots[d] = j;
  }
}

let i = 0;
while (i < n) {
  let b = buf[i];
  if (b < 97 || b > 122) { i++; continue; } // whitespace between words
  const start = i;
  let h = 0;
  do {
    h = Math.imul(h ^ b, 2654435761);
    i++;
    b = i < n ? buf[i] : 32;
  } while (b >= 97 && b <= 122);
  const len = i - start;
  if (distinct > growAt) grow();
  let j = (h ^ (h >>> 16)) & mask;
  for (;;) {
    if (!counts[j]) {
      starts[j] = start;
      lens[j] = len;
      counts[j] = 1;
      hashes[j] = h;
      if (distinct === slots.length) {
        const grown = new Int32Array(slots.length * 2);
        grown.set(slots);
        slots = grown;
      }
      slots[distinct++] = j;
      break;
    }
    if (hashes[j] === h && lens[j] === len) {
      const s = starts[j];
      let eq;
      if (len > 12) {
        eq = buf.compare(buf, s, s + len, start, start + len) === 0;
      } else {
        eq = true;
        for (let k = 0; k < len; k++) {
          if (buf[s + k] !== buf[start + k]) { eq = false; break; }
        }
      }
      if (eq) { counts[j]++; break; }
    }
    j = (j + 1) & mask;
  }
}

// Top ten, kept sorted by count descending then word ascending. A
// candidate is only byte-compared when its count reaches the current
// tenth count. cmp(a, b) > 0 means word a sorts after word b:
// Buffer.compare(target=b, source=a) returns 1 when b comes before a.
const top = []; // [count, start, len]
for (let d = 0; d < distinct; d++) {
  const j = slots[d];
  const c = counts[j];
  if (top.length === 10 && c < top[9][0]) continue;
  const s = starts[j];
  const len = lens[j];
  if (top.length === 10 && c === top[9][0] &&
      buf.compare(buf, top[9][1], top[9][1] + top[9][2], s, s + len) >= 0) {
    continue; // tied with the tenth but not lexicographically smaller
  }
  let x = top.length < 10 ? top.length : 9;
  while (x > 0 && (top[x - 1][0] < c ||
      (top[x - 1][0] === c &&
       buf.compare(buf, s, s + len, top[x - 1][1], top[x - 1][1] + top[x - 1][2]) > 0))) {
    if (x < 10) top[x] = top[x - 1];
    x--;
  }
  top[x] = [c, s, len];
}

let out = '';
for (const e of top) out += buf.toString('latin1', e[1], e[1] + e[2]) + ' ' + e[0] + '\n';
writeFileSync(outputDir + '/' + name.slice(0, -3) + '.out', out);
