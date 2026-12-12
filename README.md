# Rowglass

Compare two CSV or TSV snapshots in your browser. Rowglass matches records by key, so you can see what changed even when exports reorder rows and columns.

## Try it

Follow the live demo link in the repository’s **About** section. Select **Try the coffee inventory example** to see 3 modified rows, 2 added rows, 1 removed row, and 4 unchanged rows. You can also download [index.html](index.html) and open it locally.

- Drop two files together or choose one file per slot. Swap versions if needed.
- Confirm a unique key such as a SKU or order number. Add more columns for a composite key.
- Filter and search the differences, inspect field values, or download the complete HTML report.
- Choose English, Traditional Chinese, or Simplified Chinese. File contents are processed in the browser.

## Build and publish

Use Node.js 20 or later to rebuild the single HTML file from the editable files in [src](src). The demo data is in [examples](examples).

```sh
node --test tests/core.test.cjs
node build.mjs
```

Copy the rebuilt `dist/index.html` to the repository root and commit it. This GitHub Pages site publishes from the root of the `main` branch. Users only need a browser, and deployment needs no application API keys.

[Changelog](CHANGELOG.md) · [MIT license](LICENSE)
