(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const el = (tag, text, cls) => {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (cls) node.className = cls;
    return node;
  };
  const sides = ["before", "after"], slots = [null, null], serial = [0, 0], views = [];
  let keys = [], report = null, filter = "all", page = 0;
  let errors = [], waiting = "waiting";
  const languageKey = "rowglass-language";
  let language = document.documentElement.lang;
  try {
    const saved = localStorage.getItem(languageKey);
    if (Object.hasOwn(MESSAGES, saved)) language = saved;
  } catch { /* The language still works when browser storage is disabled. */ }
  const t = (key, values) => message(language, key, values);
  const number = n => n.toLocaleString(language);
  const list = values => values.join(language === "en" ? ", " : "、");
  const unit = (n, singular) => n === 1 ? singular : singular + "s";
  const pageSize = 50;

  function showErrors(next = errors) {
    errors = next;
    $("message").textContent = errors.map(error => t(error.code, error.values)).join(" ");
    $("message").hidden = !errors.length;
  }
  function drawSlots() {
    slots.forEach((slot, i) => {
      const { zone, tag, title, pick, note } = views[i];
      const side = t(sides[i]);
      tag.textContent = side;
      zone.classList.toggle("loaded", !!slot?.data);
      title.textContent = slot?.name || t(i === 0 ? "dropBefore" : "dropAfter");
      pick.textContent = t(slot ? "replace" : "choose");
      if (slot?.data) {
        const { rows, columns } = slot.data;
        note.textContent = t("fileSize", { rows: number(rows.length), columns: number(columns.length),
          rowUnit: unit(rows.length, "row"), columnUnit: unit(columns.length, "column") });
      } else {
        note.textContent = slot ? t(slot.error ? "chooseAgain" : "reading") : "CSV / TSV · UTF-8";
      }
      zone.setAttribute("aria-label", slot ? t("filePicker", { side, name: slot.name }) : title.textContent);
    });
    $("swap").disabled = !slots.every(s => s?.data);
  }
  async function readSide(file, i) {
    const token = ++serial[i];
    slots[i] = { name: file.name };
    try {
      const buffer = await file.arrayBuffer();
      if (token !== serial[i]) return;
      let text;
      try { text = new TextDecoder("utf-8", { fatal: true }).decode(buffer); }
      catch { throw new Rowglass.InputError("encoding", { name: file.name }); }
      if (text.includes("\0") || /\.xlsx?$/i.test(file.name)) {
        throw new Rowglass.InputError("fileType", { name: file.name });
      }
      slots[i].data = Rowglass.parse(text, file.name);
    } catch (err) {
      if (token === serial[i]) {
        const error = err instanceof Rowglass.InputError ? err : new Rowglass.InputError("readError", { name: file.name });
        slots[i] = { name: file.name, error };
      }
    }
    if (token === serial[i]) refresh();
  }
  function accept(files, side) {
    if (!files.length) return;
    if (files.length > 2) { showErrors([new Rowglass.InputError("tooMany")]); return; }
    if (files.length === 2) {
      keys = [];
      readSide(files[0], 0);
      readSide(files[1], 1);
    } else readSide(files[0], side);
    refresh();
  }
  for (let i = 0; i < 2; i++) {
    const box = el("div"), input = el("input");
    input.type = "file"; input.accept = ".csv,.tsv,.tab,.txt,text/csv,text/tab-separated-values";
    input.multiple = true; input.hidden = true; input.id = "file-" + i;
    const zone = el("button", undefined, "zone " + (i ? "new" : "old"));
    zone.type = "button"; zone.style.width = "100%"; zone.dataset.side = i;
    const sheet = el("i", undefined, "sheet"); sheet.setAttribute("aria-hidden", "true");
    const title = el("strong"), pick = el("span", undefined, "pick"), note = el("span", undefined, "zone-note");
    const tag = el("span", undefined, "tag");
    zone.append(tag, sheet, title, pick, note);
    box.append(zone, input); $("slots").append(box);
    views.push({ zone, tag, title, pick, note });
    zone.onclick = () => input.click();
    input.onchange = () => { accept(Array.from(input.files), i); input.value = ""; };
  }
  function hasFiles(e) { return Array.from(e.dataTransfer?.types || []).includes("Files"); }
  document.addEventListener("dragover", e => {
    if (!hasFiles(e)) return;
    e.preventDefault(); e.dataTransfer.dropEffect = "copy";
    const target = e.target.closest?.(".zone");
    views.forEach(v => v.zone.classList.toggle("drag", v.zone === target));
  });
  document.addEventListener("dragleave", e => {
    if (!e.relatedTarget) views.forEach(v => v.zone.classList.remove("drag"));
  });
  document.addEventListener("drop", e => {
    if (!e.dataTransfer?.files.length) return;
    e.preventDefault(); views.forEach(v => v.zone.classList.remove("drag"));
    const target = e.target.closest?.(".zone");
    const side = target ? Number(target.dataset.side) : slots[0]?.data && !slots[1]?.data ? 1 : 0;
    accept(Array.from(e.dataTransfer.files), side);
  });
  $("swap").onclick = () => { [slots[0], slots[1]] = [slots[1], slots[0]]; refresh(); };
  $("demo").onclick = () => {
    EXAMPLES.forEach(([name, csv], i) => {
      serial[i]++; slots[i] = { name, data: Rowglass.parse(csv, name) };
    });
    keys = ["sku"]; refresh();
    $("result").scrollIntoView({ block: "start", behavior: "instant" });
  };

  function options(select, columns, value, prompt) {
    select.replaceChildren();
    if (prompt) select.add(new Option(prompt, ""));
    columns.forEach(c => select.add(new Option(c, c)));
    select.value = value ?? "";
  }
  function keyControls(columns) {
    const primary = $("primary"), usable = columns.length > 0;
    primary.disabled = !usable;
    options(primary, columns.filter(c => !keys.slice(1).includes(c)), keys[0],
      t(usable ? "selectKey" : slots.every(s => s?.data) ? "noShared" : "pickBoth"));
    $("extra-keys").replaceChildren();
    keys.slice(1).forEach((key, offset) => {
      const row = el("div", undefined, "key-row"), select = el("select"), remove = el("button", t("remove"), "remove-key");
      const index = offset + 1;
      select.setAttribute("aria-label", t("extraKey", { n: index + 1 }));
      options(select, columns.filter(c => c === key || !keys.includes(c)), key);
      select.onchange = () => { keys[index] = select.value; recalculate(columns); };
      remove.type = "button"; remove.setAttribute("aria-label", t("removeKey", { key }));
      remove.onclick = () => { keys.splice(index, 1); recalculate(columns); };
      row.append(select, remove); $("extra-keys").append(row);
    });
    $("more-key").hidden = !keys.length || keys.length >= columns.length;
    $("more-key").onclick = () => {
      const next = columns.find(c => !keys.includes(c));
      if (next !== undefined) { keys.push(next); recalculate(columns); }
    };
    primary.onchange = () => {
      keys = primary.value ? [primary.value, ...keys.slice(1)] : [];
      recalculate(columns);
    };
  }
  function clearResult(reason) {
    waiting = reason;
    report = null; $("output").hidden = true; $("download").hidden = true; $("waiting").hidden = false;
    $("waiting-text").textContent = t(waiting); $("announce").textContent = "";
    $("records").replaceChildren();
  }
  function refresh() {
    drawSlots(); showErrors(slots.filter(s => s?.error).map(s => s.error));
    if (!slots.every(s => s?.data)) {
      keyControls([]); clearResult("waiting"); return;
    }
    const [a, b] = slots.map(s => s.data), columns = Rowglass.shared(a, b);
    keys = keys.filter(k => columns.includes(k));
    if (!keys.length) {
      const guess = Rowglass.suggest(a, b);
      if (guess !== null) keys = [guess];
    }
    recalculate(columns);
  }
  function recalculate(columns) {
    keyControls(columns); showErrors([]);
    if (!keys.length) {
      clearResult(columns.length ? "keyNeeded" : "sharedNeeded");
      return;
    }
    try { report = Rowglass.compare(slots[0].data, slots[1].data, keys.slice()); }
    catch (err) {
      showErrors([err instanceof Rowglass.InputError ? err : new Rowglass.InputError("compareError")]);
      clearResult("tryKey"); return;
    }
    $("output").hidden = false; $("waiting").hidden = true; $("download").hidden = false;
    filter = "all"; page = 0; $("search").value = "";
    drawReport();
  }
  function drawReport(openRows) {
    $("metrics").replaceChildren(...Object.entries(report.counts).map(([kind, n]) => {
      const metric = el("div", undefined, "metric " + kind);
      metric.append(el("span", t(kind)), el("b", number(n))); return metric;
    }));
    const schemaNotes = [];
    if (report.schema.added.length) schemaNotes.push(t("addedCols", { columns: list(report.schema.added) }));
    if (report.schema.removed.length) schemaNotes.push(t("removedCols", { columns: list(report.schema.removed) }));
    $("schema").hidden = !schemaNotes.length;
    $("schema").replaceChildren();
    for (const note of [...schemaNotes, t("sharedScope")]) $("schema").append(el("p", note));
    $("filters").replaceChildren();
    for (const kind of ["all", "changed", "added", "removed"]) {
      const n = kind === "all" ? report.records.length : report.counts[kind];
      const button = el("button", t(kind) + " " + number(n));
      button.dataset.filter = kind;
      button.onclick = () => { filter = kind; page = 0; drawRecords(); };
      $("filters").append(button);
    }
    drawRecords(openRows);
    const n = report.records.length;
    $("announce").textContent = t("compared", { keys: list(keys), n: number(n), rowUnit: unit(n, "row") });
  }
  function valueCell(value, cls) {
    const td = el("td");
    td.append(value === null ? el("i", t("absent"), "special") : value === "" ? el("i", t("blank"), "special") : el("span", value, cls));
    return td;
  }
  function recordNode(row, open) {
    const d = el("details", undefined, "record " + row.kind); d.open = open;
    const summary = el("summary");
    summary.append(el("span", t(row.kind), "badge"), el("strong", row.key.join(" / "), "row-key"));
    if (row.label) summary.append(el("span", row.label, "row-label"));
    const n = row.cells.length;
    summary.append(el("span", t("fields", { n: number(n), fieldUnit: unit(n, "field") }), "cell-count"), el("i", undefined, "caret"));
    d.append(summary);
    if (!row.cells.length) { d.append(el("p", t("keyOnly"), "key-only")); return d; }
    const table = el("table"), head = table.createTHead().insertRow(), body = table.createTBody();
    for (const title of ["field", "before", "after"]) head.append(el("th", t(title)));
    for (const [c, a, b] of row.cells) {
      const tr = body.insertRow(), th = el("th", c); th.scope = "row";
      tr.append(th, valueCell(a, "old-value"), valueCell(b, "new-value"));
    }
    d.append(table); return d;
  }
  function drawRecords(openRows) {
    if (!report) return;
    const query = $("search").value.trim().toLowerCase();
    const matches = report.records.filter(r => (filter === "all" || r.kind === filter) && (!query ||
      [...r.key, r.label, ...r.cells.flat()].some(val => val !== null && val.toLowerCase().includes(query))));
    $("filters").querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.filter === filter)));
    const current = matches.slice(page * pageSize, (page + 1) * pageSize);
    $("records").replaceChildren(...current.map((r, i) => recordNode(r, openRows?.[i] ?? (i === 0))));
    if (!current.length) $("records").append(el("p", t(report.records.length ? "noMatches" : "noChanges"), "empty"));
    $("pages").replaceChildren();
    if (matches.length > pageSize) {
      const prev = el("button", t("previous"), "page-btn"), next = el("button", t("next"), "page-btn");
      const pages = Math.ceil(matches.length / pageSize);
      prev.disabled = page === 0; next.disabled = page + 1 >= pages;
      prev.onclick = () => { page--; drawRecords(); }; next.onclick = () => { page++; drawRecords(); };
      $("pages").append(prev, el("span", number(page + 1) + " / " + number(pages)), next);
    }
  }
  $("search").oninput = () => { page = 0; drawRecords(); };
  $("download").onclick = () => {
    if (!report) return;
    const doc = document.implementation.createHTMLDocument("Rowglass · " + t("report"));
    doc.documentElement.lang = language;
    const charset = el("meta"); charset.setAttribute("charset", "utf-8"); doc.head.prepend(charset);
    const viewport = el("meta"); viewport.name = "viewport"; viewport.content = "width=device-width,initial-scale=1"; doc.head.append(viewport);
    doc.head.append(document.querySelector("style").cloneNode(true));
    const main = el("main", undefined, "frame");
    main.append(el("h1", t("report")), el("p", report.before + " → " + report.after),
      el("p", t("reportKeys", { keys: list(report.keys) })), $("metrics").cloneNode(true));
    if (!$("schema").hidden) main.append($("schema").cloneNode(true));
    main.append(el("h2", t("reportChanges", { n: number(report.records.length) })));
    for (const r of report.records) main.append(recordNode(r, true));
    doc.body.append(main);
    const blob = new Blob(["<!doctype html>\n", doc.documentElement.outerHTML], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob), a = el("a"); a.href = url; a.download = t("reportFile");
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 30000);
  };
  function applyLanguage() {
    document.documentElement.lang = language;
    document.title = "Rowglass · " + t("pageTitle");
    document.querySelector('meta[name="description"]').content = t("pageDescription");
    document.querySelectorAll("[data-text]").forEach(node => { node.textContent = t(node.dataset.text); });
    $("language").value = language;
    $("language").setAttribute("aria-label", t("language"));
    $("primary").setAttribute("aria-label", t("primary"));
    $("filters").setAttribute("aria-label", t("filter"));
    $("search").setAttribute("aria-label", t("search"));
    $("search").placeholder = t("search");
    $("waiting-text").textContent = t(waiting);
    drawSlots();
    showErrors();
    keyControls(slots.every(s => s?.data) ? Rowglass.shared(slots[0].data, slots[1].data) : []);
    if (report) {
      const openRows = Array.from($("records").querySelectorAll("details"), row => row.open);
      drawReport(openRows);
    }
  }
  $("language").onchange = () => {
    language = $("language").value;
    try { localStorage.setItem(languageKey, language); } catch { /* Optional preference storage. */ }
    applyLanguage();
  };
  applyLanguage();
})();
