import { test } from "node:test";
import assert from "node:assert/strict";
import { fullId, dateLabel, matches } from "../src/helpers/format";
import {
  defaults,
  readPreferences,
  writePreferences,
} from "../src/features/settings/preferences";
import { pages, groups } from "../src/constants/workspace";
test("ID dan pencarian direktori", () => {
  assert.equal(fullId(9), "EMP-009");
  assert.equal(fullId(1020), "EMP-1020");
  assert.equal(matches(" REACT ", "Raka", "React", "Bandung"), true);
  assert.equal(matches("EMP-001", "Nadya", fullId(1)), true);
});
test("Tanggal mengikuti waktu Jakarta", () => {
  assert.equal(
    dateLabel("2026-12-25T18:01:00Z", false, "numeric"),
    "26/12/2026",
  );
  assert.equal(dateLabel(null, true, "short"), "–");
});
test("Preferensi akun terpisah dan nilai tidak sah diabaikan", () => {
  const cache = new Map<string, string>();
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      getItem: (key: string) => cache.get(key) ?? null,
      setItem: (key: string, value: string) => cache.set(key, value),
    },
  });
  assert.equal(
    writePreferences(12, {
      ...defaults,
      view: "list",
      per: 8,
      home: "dashboard",
    }),
    true,
  );
  assert.equal(readPreferences(12).per, 8);
  assert.equal(readPreferences(18).per, 12);
  cache.set("m-ployee:preferences:12", '{"per":0,"home":"fake","mini":true}');
  assert.deepEqual(readPreferences(12), { ...defaults, mini: true });
  Reflect.deleteProperty(globalThis, "localStorage");
});
test("Navigasi mencakup bantuan dan pengaturan", () => {
  assert.equal(pages.help, "Pusat Bantuan");
  assert.equal(pages.settings, "Pengaturan");
  assert.equal(
    groups.flatMap(([, ...items]) => items).length + 2,
    Object.keys(pages).length,
  );
});
