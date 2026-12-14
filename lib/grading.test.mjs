// Unit checks for lib/grading.ts. Run: node --test lib/grading.test.mjs (Node 24 strips the types).
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  PRESETS,
  PRESET_IDS,
  SIZE_SYSTEMS,
  fmtCm,
  gradeGrid,
  guessRule,
  nextCode,
  parseCm,
  presetRows,
  rebase,
  rowsFromAi,
  sizeRange,
  slugify,
  toCsv,
  toTsv,
} from "./grading.ts";

test("every preset has unique codes and a base size inside its system", () => {
  for (const id of PRESET_IDS) {
    const rows = presetRows(id);
    assert.ok(rows.length >= 6, id);
    assert.equal(new Set(rows.map((r) => r.code)).size, rows.length, id);
    const sys = SIZE_SYSTEMS[PRESETS[id].system];
    assert.ok(sys.sizes.includes(sys.base));
  }
});

test("linear grading around the base size, base column untouched", () => {
  const rows = presetRows("ayollar-koylak");
  const grid = gradeGrid(rows, SIZE_SYSTEMS.letter.sizes, "M");
  assert.equal(grid.baseIndex, 2);
  const chest = grid.rows.find((r) => r.row.code === "B");
  assert.deepEqual(chest.values, [84, 88, 92, 96, 100, 104, 108]);
  const sleeve = grid.rows.find((r) => r.row.code === "G");
  assert.deepEqual(sleeve.values.slice(0, 3), [59, 59.5, 60]);
});

test("half view halves girth rows only", () => {
  const rows = presetRows("futbolka");
  const grid = gradeGrid(rows, ["S", "M", "L"], "M", true);
  const chest = grid.rows.find((r) => r.row.code === "B");
  assert.deepEqual(chest.values, [50, 52, 54]);
  assert.equal(chest.step, 2);
  assert.equal(chest.tol, 1);
  const length = grid.rows.find((r) => r.row.code === "A");
  assert.deepEqual(length.values, [68, 70, 72]);
});

test("kids range grades by height from 104", () => {
  const grid = gradeGrid(presetRows("bolalar"), SIZE_SYSTEMS.kids.sizes, "104");
  const inseam = grid.rows.find((r) => r.row.code === "H");
  assert.equal(inseam.values[0], 40 - 3 * 4);
  assert.equal(inseam.values.at(-1), 40 + 4 * 4);
});

test("rebase moves the base column, the chart stays the same", () => {
  const rows = presetRows("shim");
  const sizes = SIZE_SYSTEMS.letter.sizes;
  const before = gradeGrid(rows, sizes, "M");
  const after = gradeGrid(rebase(rows, 2), sizes, "XL");
  assert.equal(after.baseIndex, 4);
  assert.deepEqual(
    after.rows.map((r) => r.values),
    before.rows.map((r) => r.values),
  );
});

test("size range trims and swaps ends", () => {
  assert.deepEqual(sizeRange("letter", "S", "XL"), ["S", "M", "L", "XL"]);
  assert.deepEqual(sizeRange("letter", "XL", "S"), ["S", "M", "L", "XL"]);
  assert.equal(sizeRange("numeric", "?", "?").length, 9);
});

test("numbers: Uzbek decimal comma in and out", () => {
  assert.equal(fmtCm(46.5), "46,5");
  assert.equal(fmtCm(0.1 + 0.2), "0,3");
  assert.equal(fmtCm(92), "92");
  assert.equal(parseCm("46,5"), 46.5);
  assert.equal(parseCm(" 12.25 "), 12.25);
  assert.equal(parseCm(""), null);
  assert.equal(parseCm("-1"), null);
  assert.equal(parseCm("abc"), null);
  assert.equal(parseCm("1000"), null);
});

test("CSV has BOM, ; separator, quoted cells; TSV uses tabs", () => {
  const rows = [{ id: "x", code: "A", name: 'Uzunlik; "old"', base: 70, step: 1, tol: 1 }];
  const grid = gradeGrid(rows, ["S", "M"], "M");
  const csv = toCsv(grid);
  assert.ok(csv.startsWith("﻿Kod;"));
  assert.ok(csv.includes('A;"Uzunlik; ""old""";1;69;70;1\r\n'));
  const tsv = toTsv(grid);
  assert.equal(tsv.split("\n")[1], 'A\tUzunlik; "old"\t1\t69\t70\t1');
});

test("guessRule follows the AI prefill defaults", () => {
  assert.deepEqual(guessRule("Ko‘krak aylanasi"), { step: 4, tol: 2, girth: true });
  assert.equal(guessRule("Ko‘krak kengligi").step, 2);
  assert.equal(guessRule("Uzunlik").step, 1);
  assert.equal(guessRule("Yelka kengligi").step, 1);
  assert.equal(guessRule("Yeng uzunligi").step, 1);
});

test("rowsFromAi validates and fills codes", () => {
  assert.equal(rowsFromAi(null), null);
  assert.equal(rowsFromAi("not json"), null);
  assert.equal(rowsFromAi("[]"), null);
  const rows = rowsFromAi(JSON.stringify([{ code: "P1", name: "Bel aylanasi", m: 78 }, { name: "Uzunlik", m: "65,5" }, { name: "", m: 3 }]));
  assert.equal(rows.length, 2);
  assert.equal(rows[0].code, "P1");
  assert.equal(rows[0].girth, true);
  assert.equal(rows[1].code, "A");
  assert.equal(rows[1].base, 65.5);
});

test("nextCode and slugify", () => {
  assert.equal(nextCode([{ code: "A" }, { code: "B" }]), "C");
  assert.equal(nextCode("ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("").map((code) => ({ code }))), "AA");
  assert.equal(slugify("Ayollar ko‘ylagi"), "ayollar-koylagi");
  assert.equal(slugify("Palto / kurtka"), "palto-kurtka");
});
