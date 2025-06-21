# Vanilla JS Example

This demonstrates usage of tablesmith-like-api in a plain browser page (no bundler).

## Setup

1. Build the library:

   ```bash
   npm install
   npm run build
   ```

2. Serve the repo via a static file server (to allow ES module imports). For example:

   ```bash
   npx http-server . -c-1
   ```

3. Open the example in your browser:

   http://localhost:8080/example/vanilla/index.html

## How it works

- A `<textarea>` is used to load table definitions (.tab syntax).
- An input box for the call expression (e.g. `[Start]`, `[MyTable.Group]:3`).
- An "Execute" button evaluates the call and prints the results.

The example imports the ES module build from `lib/esm/src/index.js` and uses it directly in the browser.