# 025: open any archive (#457)

## Decision

A separate extract-only tool at `/tools/archive-extractor`, with libarchive running in a worker.

The engine is `archive-wasm` 2.1.0 (GPL-3.0-or-later), not `libarchive.js` as first planned:

- `libarchive.js` 2.0.2 links OpenSSL 1.0.2s, whose licence does not combine with AGPL. `archive-wasm` uses
  Mbed TLS.
- It decodes non-ASCII names correctly (`libarchive-wasm` printed them as `*`), and also reads zstd and lz4.
- It can be read in pieces, so the size limit counts the bytes that really come out.

No unrar code is used. RAR is read by libarchive's own reader.

## Limits

1 GB archive, 1 GB unpacked, 10,000 entries. Both the sizes in the headers and the bytes unpacked are counted.

## Measured (2026-12-17)

Archives made with 7-Zip and bsdtar from the same three files (one non-ASCII name, 200 KB of random bytes),
opened in Chrome and unpacked as one ZIP. 7z, tar.gz, tar.bz2, tar.xz, tar.zst, ZIP, AES-256 ZIP and ZipCrypto
ZIP came out byte-identical. RAR4 and RAR5 samples unpacked with the listed sizes. Encrypted 7z and RAR are
refused with a message.

Not compared with a competitor's site.
