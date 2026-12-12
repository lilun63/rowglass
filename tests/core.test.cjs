const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const R = require("../src/core.js");
const parse = (text, name = "data.csv") => R.parse(text, name);
const diff = (a, b, keys = ["id"]) => R.compare(parse(a), parse(b), keys);

test("both shipped fixtures produce the CLI counts and preserve leading zeroes", () => {
  const [a, b] = ["before", "after"].map(side => parse(fs.readFileSync(path.join(__dirname, "../examples/stock-" + side + ".csv"), "utf8")));
  assert.equal(R.suggest(a, b), "sku");
  const r = R.compare(a, b, ["sku"]);
  assert.deepEqual(r.counts, {changed:3, added:2, removed:1, unchanged:4});
  assert.deepEqual(r.records[0].key, ["00104"]);
  assert.deepEqual(r.records[0].cells, [["stock","42","27"],["price_usd","18.00","19.50"]]);
});
test("row and column reordering", () => {
  const r = diff("id,n\n1,a\n2,b", "n,id\nb,2\na,1");
  assert.equal(r.counts.unchanged, 2); assert.equal(r.records.length, 0);
});
test("BOM, quoted CRLF, delimiters and escaped quotes", () => {
  const a = parse('\ufeffid,n\r\n1,"a,b\r\nc""d"\r\n\r\n');
  assert.deepEqual(a.rows[0].values, ["1", 'a,b\r\nc"d']);
});
test("tab and semicolon separators", () => {
  assert.deepEqual(parse('id;n\n1;"a;b"').rows[0].values, ["1","a;b"]);
  assert.deepEqual(parse("id\tn\n1\tx", "file.tsv").rows[0].values, ["1","x"]);
});
test("text and numeric formatting stay exact", () => {
  const r = diff("id,n\n001,18.00\n1, x ", "id,n\n1,x\n001,18.0");
  assert.equal(r.counts.changed, 2);
});
test("empty strings differ from absent rows", () => {
  assert.deepEqual(diff("id,n\n1,", "id,n\n2,").records.map(r => r.cells[0]), [["n",null,""],["n","",null]]);
});
test("column changes separate from row counts", () => {
  const r = diff("id,old\n1,x", "new,id\nz,1");
  assert.deepEqual(r.schema, {added:["new"], removed:["old"]}); assert.equal(r.counts.unchanged, 1);
});
test("empty and key-only files", () => {
  assert.equal(diff("id\n","id\n1").records[0].cells.length, 0);
  assert.throws(() => parse(""), { code: "emptyFile", values: { name: "data.csv" } });
});
test("duplicate and empty key diagnostics", () => {
  assert.throws(() => diff("id\n1\n1","id"), {
    code: "duplicateKey", values: { name: "data.csv", first: 2, line: 3, key: "1" },
  });
  assert.throws(() => diff("id\n ","id"), { code: "blankKey", values: { name: "data.csv", line: 2 } });
});
test("composite key identities remain distinct", () => {
  const a = "a,b,v\na / b,c,1\na,b / c,2";
  assert.deepEqual(diff(a,a.replace(",2",",3"),["a","b"]).records[0].key,["a","b / c"]);
});
test("suggest known IDs first and avoid duplicate/blank guesses", () => {
  const a = parse("desc,id\none,1\ntwo,2"); assert.equal(R.suggest(a,a),"id");
  const simplified = parse("名称,商品编号\n咖啡,001");
  assert.equal(R.suggest(simplified, simplified), "商品编号");
  const b = parse("id,n\n1,x\n1,x"); assert.equal(R.suggest(b,b),null);
});
test("malformed headers, quotes, row widths and inconsistent keys", () => {
  for (const csv of ["id,id\n", "id,\n", 'id,n\n1,"unterminated', 'id,n\n1,"x"!', "id,n\n1"]) assert.throws(() => parse(csv));
  assert.throws(() => diff("id","id", ["other"]));
});
test("unusual field names stay literal", () => {
  const r = diff("id,__proto__\n1,x","__proto__,id\n<b>,1");
  assert.deepEqual(r.records[0].cells, [["__proto__", "x", "<b>"]]);
});
test("all languages cover the same messages without losing shared placeholders", () => {
  const source = fs.readFileSync(path.join(__dirname, "../src/strings.js"), "utf8");
  const catalogs = vm.runInNewContext(source + "\nMESSAGES");
  const keys = Object.keys(catalogs["zh-Hant"]).sort();
  const placeholders = message => (message.match(/\{\w+\}/g) || []).filter(name => !name.endsWith("Unit}")).sort();
  for (const catalog of Object.values(catalogs)) {
    assert.deepEqual(Object.keys(catalog).sort(), keys);
    for (const key of keys) assert.deepEqual(placeholders(catalog[key]), placeholders(catalogs["zh-Hant"][key]), key);
  }
});
