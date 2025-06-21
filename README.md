# tablesmith-like-api

![CI](https://github.com/klaas1979/tablesmith-like-api/actions/workflows/node.js.yml/badge.svg)
[![GitHub release](https://img.shields.io/github/release/klaas1979/tablesmith-like-api?include_prereleases=&sort=semver&color=blue)](https://github.com/klaas1979/tablesmith-like-api/releases/)
[![License](https://img.shields.io/badge/License-MIT-blue)](https://github.com/klaas1979/tablesmith-like-api/blob/main/LICENSE.txt)

A minimal Tablesmith-like table parser and evaluator for JavaScript/TypeScript.

## Installation

Install from npm:

    npm install tablesmith-like-api

Use via unpkg CDN:

    <script src="https://unpkg.com/tablesmith-like-api/dist/tablesmith.umd.min.js"></script>

## Usage

### Importing

#### ES Module (ESM)

    import {
      Tablesmith,
      TableCallValues,
      CallResult,
      DSStoreFactory,
      ObjectArrayDSStore
    } from "tablesmith-like-api";

    const ts = new Tablesmith();

#### CommonJS (CJS)

    const {
      Tablesmith,
      DSStoreFactory,
      ObjectArrayDSStore
    } = require("tablesmith-like-api");

    const ts = new Tablesmith();

#### Browser (UMD)

    <script src="https://unpkg.com/tablesmith-like-api/dist/tablesmith.umd.min.js"></script>
    <script>
      const ts = new Tablesmith();
    </script>

### Loading Tables

Load table definitions from plain text:

    const content = `
    :Start
    1,Hello
    2,World
    `;
    ts.addTable("default", "example.tab", content);

### Evaluating Tables

Roll on a table/group and get results:

    (async () => {
      const result = await ts.evaluate("[Example.Start]:2");
      console.log(result.toString());
    })();

### Interactive Callbacks

Tables may contain @InputList, @InputText, @Msg or @Status calls. Register handlers:

    ts.registerInputListCallback(async (defaultIndex, prompt, options) => {
      // prompt user with list 'options', return selected index
    });

    ts.registerInputTextCallback(async (prompt, defaultValue) => {
      // prompt for text, return entered value
    });

    ts.registerMsgCallback(async (message) => {
      console.log(message);
    });

    ts.registerStatusCallback(async (status) => {
      console.info(status);
    });

### Dataset Support

Support DSRead, DSWrite and other dataset operations by registering a DSStores backend:

    import { DSStores, ObjectArrayDSStore } from "tablesmith-like-api";

    const db = {
      async get(name) { /* load JSON or DB by 'name' */ },
      async save(store) { /* persist store */ }
    };
    const factory = new ObjectArrayDSStore();
    const dsStores = new DSStores(db, factory);

    ts.registerDSStores(dsStores);

## API Reference

See FUNCTIONS.md for full documentation of available functions.

## Building

Clone and build from source:

    git clone https://github.com/klaas1979/tablesmith-like-api.git
    cd tablesmith-like-api
    npm install
    npm run build

## License

MIT © Klaas

## Example

See the [Vanilla JS example](example/vanilla/README.md) for a quick demo of using tablesmith-like-api in a plain browser page.