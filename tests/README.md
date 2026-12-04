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
