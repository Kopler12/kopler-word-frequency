# Kopler Word Frequency — Fastest Top-10 in Node

[![make.fun](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636.svg)](https://make.fun/competitions/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)
[![rank](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/Kopler12/kopler-word-frequency/rank.svg)](https://make.fun/competitions/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)
[![reward](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/Kopler12/kopler-word-frequency/reward.svg)](https://make.fun/competitions/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)

Entry for the make.fun bounty **Fastest Top-10 Word Frequency Sprint in
Node**: read the ASCII text in `/input/<id>.in`, write the ten most
frequent lowercase words with their counts to `/output/<id>.out`
(count descending, ties in ascending lexicographic order), as fast as
possible under Node.js 22.

## How it works

`main.ts` (plain JavaScript, Node standard library only) makes a single
pass over the raw input bytes:

- Words are runs of `a`–`z`; every other byte is whitespace, so mixed
  spaces/tabs/CRLF, leading/trailing whitespace, and a missing final
  newline all fall out naturally.
- Counting uses a custom open-addressing hash table over typed arrays,
  keyed by `(start, length)` into the input buffer — no string is
  allocated per occurrence; only the ten answer words are decoded.
- A slot counts as the same word only after a full byte-by-byte
  comparison, so crafted hash collisions can never merge distinct
  words, and `constructor` needs no special case.
- The per-byte hash uses a golden-ratio multiply plus an avalanche
  finalizer, keeping the table balanced even for 3,000-letter words
  sharing a 2,999-letter prefix; counts are 32-bit, far past 131,074.
- One scan of the occupied slots keeps a ten-entry leaderboard ordered
  by count descending, then word ascending — settling 10th-place ties
  exactly, and writing every word when fewer than ten distinct exist.

Benchmarked locally against a regex + `Map` version, this table was
roughly 1.5–3.5× faster in CPU time across practice, repeated-vocabulary,
and many-distinct-words inputs, with identical output on every public
example.

## Run

```sh
node main.ts   # reads /input/<id>.in, writes /output/<id>.out
```

## License

MIT — see [LICENSE](LICENSE).
