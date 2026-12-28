# Tests

Start the local server, then run the checks:

```
node tests/server.mjs &          # http://localhost:8766 (public/ + worker on in-memory SQLite)
node tests/golden.mjs            # app numbers and views vs tests/golden.json
node tests/worker.mjs            # worker helpers vs tests/worker-golden.json
node tests/accounts.mjs          # accounts, limits and attacks
```

After a change that is *meant* to change results, review the differences and re-save:
`node tests/golden.mjs save` / `node tests/worker.mjs save`.

The app exposes `window.__T` (its functions and state) only on localhost, for these tests.

## Ancient Adventurer questions (`tests/ai.mjs`)
`python3 tests/ai/make_questions.py` writes `tests/ai/questions.json` (~580 questions in Portuguese and English —
slang, typos, missing accents — each with what the answer must be about). With `tests/server.mjs` running,
`node tests/ai.mjs --fails` asks the assistant all of them and lists the ones it got wrong.
Add the questions from "Send log" there when teaching it something new.

## Accounts (`tests/accounts.mjs`)
`node tests/accounts.mjs` signs up, logs in and attacks its own copy of the worker: guessing passwords and codes, IPv6 hopping, mass sign-ups,
other people's data, flooding the visit counter, and look-ups that would read a whole table. Run it after any change in `worker/index.js`.

## The published site (`tests/live.mjs`)
`node tests/live.mjs` looks at bdocraft.com from outside without changing anything. GitHub runs it by itself after a change in `worker/` (Actions, "Live check").

## A whole day of visitors (`tests/load/day.mjs`)
```
node tests/load/day.mjs 10000 new         # visitors a day, new|old client, [members %]
```
The real worker on a virtual clock (a day of 10,000 people takes under a minute). Prints how much of the Cloudflare Free plan the day uses:
100,000 Worker requests, 100,000 object requests, 5,000,000 rows read and 100,000 rows written. When the client asks the server
in a new way, change `visitor()` there too. `WORKER=<folder>` runs an older worker for comparison.
