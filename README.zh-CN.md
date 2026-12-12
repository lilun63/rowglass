# Rowglass · CSV 文件对比

[English](README.md) · [繁體中文](README.zh-TW.md) · [简体中文](README.zh-CN.md)

**[在线试用 Rowglass](https://lilun63.github.io/rowglass/)** · [版本记录](CHANGELOG.md) · [MIT 许可证](LICENSE)

Rowglass 是免费的开源 CSV／TSV 对比工具。把两个文件拖进浏览器，按商品编号、订单编号或由多个字段组成的复合键对齐记录。即使两个文件的行或列顺序不同，也能找出新增、删除和修改的记录。

[![Rowglass 对比两份库存 CSV，标出变更前后的数值](assets/rowglass-preview.png)](https://lilun63.github.io/rowglass/)

## 开始使用

打开网页后，在右上角选择「简体中文」。点击「试用咖啡库存示例」，可以看到 3 条修改、2 条新增、1 条删除和 4 条未变更的记录。

1. 拖入旧版和新版文件，也可以一次拖入两个文件，再用「交换新旧版本」调整顺序。
2. 确认标识字段。每个键值在各自文件中应只出现一次。遇到一个订单包含多个商品的情况，可以把订单编号和商品明细编号组合为复合键。
3. 展开记录查看每个字段的旧值和新值。你可以搜索、筛选，或者下载完整的 HTML 报告。

CSV 内容在浏览器内处理。对比时会保留 `00104` 这样的前导零，并显示重复键所在的行。离线使用时，可以下载 [index.html](https://raw.githubusercontent.com/lilun63/rowglass/main/index.html)，再用浏览器打开保存的文件。

## 构建与发布

使用 Node.js 20 或更高版本。可编辑源代码在 [src](src)，示例数据在 [examples](examples)。

```sh
node --test tests/core.test.cjs
node build.mjs
```

把重新生成的 `dist/index.html` 复制到仓库根目录并提交。GitHub Pages 会从 `main` 分支的根目录发布。如果将派生仓库部署到其他网址，请在 `src/page.html` 更新正式网址和分享信息。
