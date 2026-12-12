# Rowglass · CSV 檔案比對

[English](README.md) · [繁體中文](README.zh-TW.md) · [简体中文](README.zh-CN.md)

**[線上試用 Rowglass](https://lilun63.github.io/rowglass/)** · [版本紀錄](CHANGELOG.md) · [MIT 授權](LICENSE)

Rowglass 是免費開源的 CSV／TSV 比對工具。把兩份檔案拖進瀏覽器，依品號、訂單編號或多個欄位組成的複合鍵對齊資料。即使兩份檔案的列或欄順序不同，也能找出新增、移除與修改的資料。

[![Rowglass 比對兩份庫存 CSV，標示變更前後的數值](assets/rowglass-preview.png)](https://lilun63.github.io/rowglass/)

## 開始使用

開啟網頁後，在右上角選擇「繁體中文」。點選「試用咖啡庫存範例」，可以看到 3 筆修改、2 筆新增、1 筆移除與 4 筆未變更。

1. 拖入舊版及新版檔案。也可一次拖入兩份，再用「交換新舊版本」調整方向。
2. 確認識別欄位。在每份資料中，每組鍵值都應該只出現一次。如果單一欄位不足，例如同一訂單有多筆品項，就加上品項編號。
3. 點開資料列查看欄位的舊值與新值。你可以搜尋、篩選，或下載完整 HTML 報告。

CSV 內容在瀏覽器內處理。比對會保留 `00104` 這類前導零，也會指出重複鍵的位置。離線使用時，可下載 [index.html](https://raw.githubusercontent.com/lilun63/rowglass/main/index.html)，再用瀏覽器開啟存好的檔案。

## 重建與發布

使用 Node.js 20 或以上版本。可編輯原始碼在 [src](src)，範例資料在 [examples](examples)。

```sh
node --test tests/core.test.cjs
node build.mjs
```

把重建的 `dist/index.html` 複製到儲存庫根目錄再提交。GitHub Pages 會從 `main` 分支的根目錄發布。如果將分支專案發布到不同網址，請在 `src/page.html` 更新正式網址和分享資訊。
