# Tests

Start the local server, then run the checks:

```
node tests/server.mjs &          # http://localhost:8766 (public/ + worker on in-memory SQLite)
node tests/golden.mjs            # app numbers and views vs tests/golden.json
node tests/worker.mjs            # worker helpers vs tests/worker-golden.json
```

After a change that is *meant* to change results, review the differences and re-save:
`node tests/golden.mjs save` / `node tests/worker.mjs save`.

The app exposes `window.__T` (its functions and state) only on localhost, for these tests.

## Ancient Adventurer questions (`tests/ai.mjs`)
`python3 tests/ai/make_questions.py` writes `tests/ai/questions.json` (~580 questions in Portuguese and English —
slang, typos, missing accents — each with what the answer must be about). With `tests/server.mjs` running,
`node tests/ai.mjs --fails` asks the assistant all of them and lists the ones it got wrong.
Add the questions from "Send log" there when teaching it something new.

## Load test (`tests/load/`)
Many people using the site at once, against the real worker code with the accounts Durable Object on its own thread
(single-threaded, like on Cloudflare); prices, news and grind rates come from a cache, as on the edge.
```
node tests/load/server.mjs 8790 &
node tests/load/run.mjs 1000 300 new      # people, seconds, old|new client, [port]
```
Prints requests per person per minute (Worker, Durable Object, SQLite rows written), the busiest second on the
Durable Object and latencies. `WORKER_SRC=<old worker/index.js> node tests/load/server.mjs 8791` runs an older worker
for comparison. Cloudflare Free: 100,000 Worker requests, 100,000 Durable Object requests and 100,000 rows written a day;
one Durable Object takes about 1,000 requests a second.
