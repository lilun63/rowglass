/* Browser and Node share the same parser and comparison rules. */
const Rowglass = (() => {
  class InputError extends Error {
    constructor(code, values = {}) {
      super(code);
      this.code = code;
      this.values = values;
    }
  }

  function separator(text, name) {
    if (/\.(tsv|tab)$/i.test(name)) return "\t";
    const counts = new Map([[",", 0], [";", 0], ["\t", 0]]);
    let quoted = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (ch === '"') {
        if (quoted && text[i + 1] === '"') i++;
        else quoted = !quoted;
      } else if (!quoted) {
        if (ch === "\r" || ch === "\n") break;
        if (counts.has(ch)) counts.set(ch, counts.get(ch) + 1);
      }
    }
    return [...counts].sort((a, b) => b[1] - a[1])[0][0];
  }

  function parse(input, name) {
    const text = input.replace(/^\uFEFF/, "");
    const delim = separator(text, name);
    let columns = null, row = [], field = "", line = 1, start = 1;
    let quoted = false, closed = false, touched = false;
    const rows = [];
    function fail(code, values) { throw new InputError(code, { name, line, ...values }); }
    function finishRow() {
      if (!touched && !row.length && columns) return;
      row.push(field);
      if (!columns) {
        if (row.some(s => !s.trim())) fail("headers");
        if (new Set(row).size !== row.length) fail("duplicateHeaders");
        columns = row;
      } else {
        if (row.length !== columns.length) fail("width", { expected: columns.length, actual: row.length });
        rows.push({ values: row, line: start });
      }
      row = []; field = ""; closed = false; touched = false;
    }
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (ch === "\r" || ch === "\n") {
        let newline = ch;
        if (ch === "\r" && text[i + 1] === "\n") { newline = "\r\n"; i++; }
        if (quoted) field += newline;
        else finishRow();
        line++;
        if (!quoted) start = line;
        continue;
      }
      touched = true;
      if (quoted) {
        if (ch !== '"') field += ch;
        else if (text[i + 1] === '"') { field += '"'; i++; }
        else { quoted = false; closed = true; }
      } else if (ch === delim) {
        row.push(field); field = ""; closed = false;
      } else if (closed) {
        fail("closingQuote");
      } else if (ch === '"' && !field) {
        quoted = true;
      } else {
        field += ch;
      }
    }
    if (quoted) fail("unclosedQuote");
    if (touched || row.length) finishRow();
    if (!columns) throw new InputError("emptyFile", { name });
    return { name, columns, rows, positions: new Map(columns.map((c, i) => [c, i])) };
  }

  function shared(a, b) { return a.columns.filter(c => b.positions.has(c)); }
  function uniqueColumn(snap, column) {
    const idx = snap.positions.get(column), seen = new Set();
    for (const r of snap.rows) {
      const value = r.values[idx];
      if (!value.trim() || seen.has(value)) return false;
      seen.add(value);
    }
    return true;
  }
  function suggest(a, b) {
    const columns = shared(a, b);
    const identity = /^(id|sku|uuid|code|key|品號|料號|品号|料号|編號|代碼|编号|代码)$|(_id|編號|代碼|编号|代码)$/i;
    const ordered = [...columns.filter(c => identity.test(c)), ...columns.filter(c => !identity.test(c))];
    return ordered.find(c => uniqueColumn(a, c) && uniqueColumn(b, c)) ?? null;
  }
  function indexBy(snap, keys) {
    const indices = keys.map(k => snap.positions.get(k)), map = new Map();
    for (const row of snap.rows) {
      const parts = indices.map(i => row.values[i]);
      if (parts.some(s => !s.trim())) throw new InputError("blankKey", { name: snap.name, line: row.line });
      const id = JSON.stringify(parts);
      if (map.has(id)) {
        throw new InputError("duplicateKey", { name: snap.name, first: map.get(id).line, line: row.line, key: parts.join(" / ") });
      }
      map.set(id, row);
    }
    return map;
  }
  function compare(a, b, keys) {
    if (!keys.length || new Set(keys).size !== keys.length || !keys.every(k => a.positions.has(k) && b.positions.has(k))) {
      throw new InputError("invalidKey");
    }
    const before = indexBy(a, keys), after = indexBy(b, keys);
    const colsA = a.columns.filter(c => !keys.includes(c)), colsB = b.columns.filter(c => !keys.includes(c));
    const common = colsB.filter(c => a.positions.has(c));
    const schema = { added: colsB.filter(c => !a.positions.has(c)), removed: colsA.filter(c => !b.positions.has(c)) };
    const label = common.find(c => /^(coffee|name|title|品名|商品名稱|商品名称|名稱|名称|姓名)$/i.test(c));
    const records = [], counts = { changed: 0, added: 0, removed: 0, unchanged: 0 };
    function add(kind, id, row, snap, cells) {
      counts[kind]++;
      records.push({ kind, key: JSON.parse(id), label: label ? row.values[snap.positions.get(label)] : "", cells });
    }
    for (const [id, row] of after) {
      if (!before.has(id)) {
        add("added", id, row, b, colsB.map(c => [c, null, row.values[b.positions.get(c)]]));
        continue;
      }
      const prior = before.get(id), cells = [];
      for (const c of common) {
        const old = prior.values[a.positions.get(c)], now = row.values[b.positions.get(c)];
        if (old !== now) cells.push([c, old, now]);
      }
      if (cells.length) add("changed", id, row, b, cells);
      else counts.unchanged++;
    }
    for (const [id, row] of before) if (!after.has(id)) {
      add("removed", id, row, a, colsA.map(c => [c, row.values[a.positions.get(c)], null]));
    }
    return { counts, records, schema, keys, before: a.name, after: b.name };
  }
  return { InputError, parse, shared, suggest, compare };
})();
if (typeof module !== "undefined" && module.exports) module.exports = Rowglass;
