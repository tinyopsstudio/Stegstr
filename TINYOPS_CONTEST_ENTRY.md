# Stegstr Reliability and Privacy Hardening

Prepared by TinyOps Studio LLC for Freelancer contest 2774754.

## What changed

1. Removed raw payload bytes and decoded message text from browser and cryptography console logs.
2. Removed local filenames and filesystem paths from browser, desktop, and in-app diagnostic logs.
3. Added an automated regression test that embeds and decodes a unique private payload, then proves the payload never appears in console output.
4. Added a bounded outbound relay queue so signed events are not silently lost while a WebSocket is connecting or offline.
5. Added automatic relay reconnection with capped exponential backoff, queued-event flushing, and explicit-close protection.
6. Fixed relay shutdown so active Nostr subscriptions receive their close frames before the socket closes.
7. Refreshed the locked JavaScript dependency graph from 8 known audit findings, including 1 critical and 6 high findings, to zero known findings.

These changes preserve the existing codec and user flow while closing an important privacy gap. A steganography app should not reveal hidden content in developer tools or durable diagnostics.

## Verification

Run from the repository root:

```text
npm ci
npm test
npm run build
npm audit
```

Validated result:

- 6 test files passed
- 62 tests passed
- Production web build passed
- npm audit reported 0 known vulnerabilities

Run the enclosed channel matrix from `channel_simulator` after installing its requirements:

```text
python run_matrix.py
```

Validated synthetic channel result:

| Encoder | WhatsApp | Instagram | Facebook | Twitter |
| --- | --- | --- | --- | --- |
| dct_qim | PASS | PASS | PASS | PASS |

The matrix uses deterministic local simulations. It should complement, not replace, the contest holder's real uploads through WhatsApp, Telegram, Instagram, and other platforms.

## Review path

The smallest useful review is:

1. Inspect `src/__tests__/privacy-logging.test.ts`.
2. Review the logging changes in `src/App.tsx`, `src/platform-web.ts`, `src/stego-crypto.ts`, and `src/stego-web.ts`.
3. Run the four verification commands above.
4. Exercise one browser embed and detect flow with developer tools open, confirming that logs show sizes and status without message content, filenames, or local paths.
