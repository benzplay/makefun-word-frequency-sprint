# Fastest Top-10 Word Frequency Sprint in Node

[![make.fun](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636) [![rank](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/benzplay/makefun-word-frequency-sprint/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636) [![reward](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/benzplay/makefun-word-frequency-sprint/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)

The ten most frequent words of a text, with their counts, entered in
the make.fun bounty
[Fastest Top-10 Word Frequency Sprint in Node](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)
($2 pool paid across the top 3, entry fee: null — free; deadline
2026-12-18T02:00:00Z). Least CPU time among exact entries wins.

## How it works

`main.ts` (Node.js 22 standard library only, plain JavaScript) reads
the text from `/input/<id>.in` and writes the ten most frequent words
to `/output/<id>.out`, one per line as `word count`: highest count
first, ties in ascending byte order, a word that begins another
coming first. With fewer than ten distinct words all of them are
written.

It makes one pass over the raw bytes. Each word is hashed as it is
scanned and counted in a custom open-addressing table keyed by hash
and length, with an exact byte comparison on every hash hit — so no
string is allocated per occurrence, the word `constructor` counts
like any other, counts past 65,535 are exact, and hash collisions
can never merge different words. The table stores each distinct
word's first offset and length in the input buffer; the top ten are
picked by scanning only the distinct slots, byte-comparing a
candidate against the current tenth word only when its count reaches
the tenth count, and only the final ten words are materialised as
strings.

Verified against all four public examples (`ex1-brief`, `ex2-edges`,
`ex3-few`, `p1-practice`) and against an independent regex-and-Map
reference on generated texts covering ties at the tenth place,
prefix words, mixed whitespace (tabs, CRLF, lone CR, runs), the
word `constructor`, 3,000-letter words sharing a 2,999-letter
prefix, counts past 131,000, and table growth past 5,000 distinct
words. Locally it runs the 1.37 MB practice test in roughly a third
of the time of a split-and-Map program measured beside it.

## Run

```sh
node main.ts
```

MIT license — see `LICENSE`.
