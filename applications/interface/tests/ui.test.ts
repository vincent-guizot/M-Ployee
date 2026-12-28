import { describe, expect, test } from "vitest";
import { pages, groups } from "../src/constants/workspace";
import {
  defaults,
  readPreferences,
  writePreferences,
} from "../src/features/settings/preferences";
import { dateLabel, fullId, matches } from "../src/helpers/format";

describe("UI formatting, preferences, and navigation", () => {
  test("ID dan pencarian direktori", () => {
    expect(fullId(9)).toBe("EMP-009");
    expect(fullId(1020)).toBe("EMP-1020");
    expect(matches(" REACT ", "Raka", "React", "Bandung")).toBe(true);
    expect(matches("EMP-001", "Nadya", fullId(1))).toBe(true);
  });

  test("Tanggal mengikuti waktu Jakarta", () => {
    expect(dateLabel("2026-12-25T18:01:00Z", false, "numeric")).toBe(
      "26/12/2026",
    );
    expect(dateLabel(null, true, "short")).toBe("–");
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
    expect(
      writePreferences(12, {
        ...defaults,
        view: "list",
        per: 8,
        home: "dashboard",
      }),
    ).toBe(true);
    expect(readPreferences(12).per).toBe(8);
    expect(readPreferences(18).per).toBe(12);
    cache.set("m-ployee:preferences:12", '{"per":0,"home":"fake","mini":true}');
    expect(readPreferences(12)).toEqual({ ...defaults, mini: true });
    Reflect.deleteProperty(globalThis, "localStorage");
  });

  test("Navigasi mencakup bantuan dan pengaturan", () => {
    expect(pages.help).toBe("Pusat Bantuan");
    expect(pages.settings).toBe("Pengaturan");
    expect(groups.flatMap(([, ...items]) => items).length + 2).toBe(
      Object.keys(pages).length,
    );
  });
});
