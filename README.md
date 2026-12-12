# Rowglass

[English](README.md) · [繁體中文](README.zh-TW.md) · [简体中文](README.zh-CN.md)

**[Try Rowglass online](https://lilun63.github.io/rowglass/)** · [Changelog](CHANGELOG.md) · [MIT license](LICENSE)

Rowglass is a free, open-source CSV diff tool. Drop two CSV or TSV files into your browser to compare rows by SKU, ID, or a composite key. Review added, removed, and modified rows even when the two exports use a different row or column order.

[![Rowglass comparing two CSV files and highlighting an inventory change](assets/rowglass-preview.png)](https://lilun63.github.io/rowglass/)

## Try it

Select **Try the coffee inventory example** in the web app to see 3 modified rows, 2 added rows, 1 removed row, and 4 unchanged rows. To compare offline, download [index.html](https://raw.githubusercontent.com/lilun63/rowglass/main/index.html) and open the saved file in a browser.

- Drop two files together or choose one file per slot. Swap versions if needed.
- Confirm a unique key such as a SKU or order number. Add more columns for a composite key. Rowglass preserves values such as `00104` and flags duplicate keys.
- Filter and search the differences, inspect field values, or download the complete HTML report.
- Choose English, Traditional Chinese, or Simplified Chinese. File contents are processed in the browser.

## Build and publish

Use Node.js 20 or later to rebuild the single HTML file from the editable files in [src](src). The demo data is in [examples](examples).

```sh
node --test tests/core.test.cjs
node build.mjs
```

Copy the rebuilt `dist/index.html` to the repository root and commit it. GitHub Pages publishes from the root of the `main` branch. If you publish a fork at a different address, update the canonical URL and sharing metadata in `src/page.html`.
