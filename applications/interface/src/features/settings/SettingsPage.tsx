import { useState } from "react";
import { defaults, choices, type Preferences } from "./preferences";
import {
  Users,
  ChevronDown,
  Bell,
  LayoutGrid,
  List,
  Check,
  RotateCcw,
  Monitor,
  Save,
} from "lucide-react";
export function SettingsPage({
  value,
  save,
}: {
  value: Preferences;
  save: (v: Preferences) => boolean;
}) {
  const [form, setForm] = useState(value);
  const [warning, setWarning] = useState("");
  const changed = (Object.keys(defaults) as (keyof Preferences)[]).some(
    (k) => form[k] !== value[k],
  );
  function change(k: keyof Preferences, v: string | number | boolean) {
    setForm((f) => ({ ...f, [k]: v }));
    setWarning("");
  }
  function set(next: Preferences) {
    if (save(next)) {
      setForm(next);
      setWarning("");
    } else
      setWarning(
        "Penyimpanan di browser diblokir. Izinkan penyimpanan situs, lalu coba lagi.",
      );
  }
  const field = (k: "home" | "per" | "sort" | "date", title: string) => (
    <label className="pref-select">
      <span>{title}</span>
      <div className="select">
        <select
          value={form[k]}
          onChange={(e) =>
            change(k, k === "per" ? Number(e.target.value) : e.target.value)
          }
        >
          {choices[k].map(([v, t]) => (
            <option key={v} value={v}>
              {t}
            </option>
          ))}
        </select>
        <ChevronDown />
      </div>
    </label>
  );
  const toggle = (
    k: "unread" | "pending" | "mini",
    label: string,
    detail: string,
  ) => (
    <label className="pref-toggle">
      <span>
        <b>{label}</b>
        <small>{detail}</small>
      </span>
      <input
        type="checkbox"
        role="switch"
        checked={form[k]}
        onChange={(e) => change(k, e.target.checked)}
      />
    </label>
  );
  return (
    <>
      <div className="heading">
        <h1>Pengaturan</h1>
      </div>
      <form
        className="preferences"
        onSubmit={(e) => {
          e.preventDefault();
          set(form);
        }}
      >
        <div className="pref-columns">
          <section className="panel pref-section">
            <h2>
              <span className="tile">
                <Users />
              </span>
              Direktori karyawan
            </h2>
            <div
              className="view-choice"
              role="group"
              aria-label="Tampilan direktori"
            >
              {choices.view.map(([k, t]) => (
                <button
                  type="button"
                  key={k}
                  aria-pressed={form.view === k}
                  onClick={() => change("view", k)}
                >
                  <span
                    className={"miniature " + k + "-sample"}
                    aria-hidden="true"
                  >
                    {Array.from({ length: k === "grid" ? 3 : 4 }, (_, i) => (
                      <i key={i} />
                    ))}
                  </span>
                  <span className="view-title">
                    {k === "grid" ? <LayoutGrid /> : <List />}
                    {t}
                    {form.view === k && <Check />}
                  </span>
                </button>
              ))}
            </div>
            {field("per", "Karyawan per halaman")}
            {field("sort", "Urutan awal")}
          </section>
          <div className="pref-stack">
            <section className="panel pref-section">
              <h2>
                <span className="tile">
                  <Monitor />
                </span>
                Tampilan & navigasi
              </h2>
              {field("home", "Halaman awal")}
              {field("date", "Format tanggal")}
              {toggle(
                "mini",
                "Menu samping ringkas",
                "Hanya tampilkan ikon saat membuka aplikasi di desktop.",
              )}
            </section>
            <section className="panel pref-section">
              <h2>
                <span className="tile">
                  <Bell />
                </span>
                Notifikasi
              </h2>
              {toggle(
                "unread",
                "Tanda notifikasi baru",
                "Tampilkan titik pada lonceng untuk pesan yang belum dibaca.",
              )}
              {toggle(
                "pending",
                "Jumlah pengajuan",
                "Tampilkan jumlah pengajuan yang menunggu di menu Persetujuan.",
              )}
            </section>
          </div>
        </div>
        {warning && (
          <p className="error" role="alert">
            {warning}
          </p>
        )}
        <div className="pref-bottom">
          <small>Preferensi disimpan di browser ini untuk akun Anda.</small>
          <div className="actions">
            <button
              className="btn"
              type="button"
              onClick={() => set({ ...defaults })}
            >
              <RotateCcw />
              Kembalikan bawaan
            </button>
            <button className="btn primary" disabled={!changed} type="submit">
              <Save />
              Simpan perubahan
            </button>
          </div>
        </div>
      </form>
    </>
  );
}
