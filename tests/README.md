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
