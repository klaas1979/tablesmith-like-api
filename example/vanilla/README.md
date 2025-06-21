# Vanilla JS Example

This demonstrates usage of tablesmith-like-api in a plain browser page (no bundler).

## Setup

1. Install dependencies and build:

   ```bash
   npm install
   npm run build
   npm run bundle
   ```

2. Serve the project via a static file server (e.g. `http-server` or Python):

   ```bash
   # from repo root
   npx http-server . -c-1
   ```

3. Open the example in your browser:

   http://localhost:8080/example/vanilla/index.html

## How it works

- A `<textarea>` is used to load table definitions (.tab syntax).
- An input box for the call expression (e.g. `[Start]`, `[MyTable.Group]:3`).
- An "Execute" button evaluates the call and prints the results.

The example uses the UMD bundle at `dist/tablesmith.umd.js` and registers callbacks so that:
- `@Msg` calls append messages to the Messages log.
- `@Status` calls update the Status box.
- `@InputText` calls prompt for text input via `window.prompt`.
- `@InputList` calls prompt for choice selection via `window.prompt`.

The default table definition is now two ranges: the first range (`1, ...`) invokes all four function calls in sequence in one entry, and the second range (`2,Final line of demo`) shows a normal range entry. Rolling once on `Start` will execute the function calls, then show the final line when rolling twice.