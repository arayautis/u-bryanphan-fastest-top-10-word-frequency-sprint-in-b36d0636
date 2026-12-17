# Fastest Top-10 Word Frequency Sprint in Node

[![make.fun · u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)
[![rank](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/arayautis/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)
[![reward](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/arayautis/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)

![License](https://img.shields.io/github/license/arayautis/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)
![Last commit](https://img.shields.io/github/last-commit/arayautis/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)
![Repo size](https://img.shields.io/github/repo-size/arayautis/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)

Entry for the make.fun bounty "Fastest Top-10 Word Frequency Sprint in Node":
read the text in `/input/<id>.in` (lowercase a-z words separated by
whitespace) and write the 10 most frequent words to `/output/<id>.out`, one
`<word> <count>` per line, count descending then word ascending.

## Approach (v3)

One pass over the raw input `Buffer`, with no string allocation per word
occurrence:

- **Radix-bucket direct counters** for 1-, 2- and 3-letter words
  (26 / 676 / 17,576 buckets indexed by their letters).
- **Open-addressing hash table over the bytes** for longer words
  (multiplier-137 xor hash, linear probing, table sized from the input).
  A probe hit counts only after the stored word's bytes compare equal in
  full — inline loop for short words, native `Buffer.compare` memcmp for
  long ones — so hash collisions never merge different words.
- **Inserted-slot list**, so the final scan touches only distinct words.
- **Top-10 selection** as a small sorted list; candidates tied at the 10th
  count are filtered byte-wise lexicographically before any string is
  materialised. No full sort of the vocabulary.

## Local benchmark

Best of 15 runs, solver core only (excluding Node start-up and file I/O),
against a naive baseline (`split(/[^a-z]+/)` + `Map` + full sort):

| input | size | naive | this solver |
|---|---|---|---|
| kit practice (20k distinct) | 1.30 MB | 62.8 ms | **10.9 ms** |
| 88k distinct | 0.74 MB | 111.2 ms | **5.6 ms** |
| 38.4k distinct, all tied | 0.94 MB | 64.0 ms | **8.8 ms** |
| 1-2 letter words | 0.69 MB | 39.7 ms | **3.0 ms** |
| ~2,900-letter words | 3.87 MB | 15.5 ms | **10.2 ms** |
| 7 distinct, counts to 131,074 | 1.23 MB | 55.5 ms | **10.2 ms** |

Total across the six shapes: ~49 ms vs ~349 ms naive (7.2x). Outputs were
verified identical to the naive reference on every shape, and the program
passes all four public kit examples.

## Run

```sh
node main.ts   # reads /input/<id>.in, writes /output/<id>.out
```

Node.js standard library only.
