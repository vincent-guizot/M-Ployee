import type { WorkspaceContext } from "@/hooks/useWorkspace";
import { Documents } from "@/features/documents/Documents";
import {
  Plus,
  Pencil,
  Trash2,
  BadgeCheck,
  Printer,
  Camera,
} from "lucide-react";
import { recordTypes } from "@/constants/workspace";
import { fullId, cls } from "@/helpers/format";
import { Avatar, Tag, IconBtn, Popup } from "@/components/shared/controls";
import type { Employee, RecordKey } from "@/types/domain";
export function EmployeeProfile({
  ctx,
  p,
}: {
  ctx: WorkspaceContext;
  p: Employee;
}) {
  const {
    fmt,
    error,
    tab,
    setTab,
    newPhoto,
    setNewPhoto,
    open,
    profile,
    close,
    save,
    me,
    hr,
    find,
    my,
    members,
    skills,
  } = ctx;
  const own = p.id === my.id,
    edit = hr || own,
    verify = hr || (me.role === 3 && p.manager === me.employee);
  const parts = [
    "Ringkasan",
    "Karier",
    "Kompetensi",
    "Kualifikasi",
    ...(edit ? ["Pribadi", "Dokumen"] : []),
  ];
  const manager = find(p.manager);
  const completion = [
    p.name,
    p.email,
    p.phone,
    p.bio,
    p.photo || p.avatar != null,
    p.joined,
    p.job,
    p.dept,
    p.location,
    skills(p.id).length,
    members("educations", p.id).length,
  ];
  const percent = Math.round(
    (100 * completion.filter(Boolean).length) / completion.length,
  );
  const fields = [
    ["ID Karyawan", fullId(p.id)],
    ["Bergabung", fmt(p.joined)],
    ["Email", p.email],
    ["Telepon", p.phone],
    ["Lokasi", p.location],
    ["Status kerja", p.kind],
    ["Departemen", p.dept],
    ["Atasan", manager?.name || "–"],
  ];
  return (
    <Popup wide close={close} title="Profil Karyawan" extra="profile">
      <div className="profile-top">
        <div className="rel">
          <Avatar p={{ ...p, rev: newPhoto }} size={86} />
          {edit && (
            <label className="icon change" title="Ganti foto">
              <Camera />
              <input
                hidden
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => {
                  if (!e.target.files?.[0]) return;
                  const f = new FormData();
                  f.set("file", e.target.files[0]);
                  f.set("action", "photo");
                  f.set("employee", String(p.id));
                  save(f, "Foto diperbarui", () => setNewPhoto(Date.now()));
                }}
              />
            </label>
          )}
        </div>
        <div className="fill">
          <h2>{p.name}</h2>
          <p>{p.job}</p>
          <Tag p={p} />
        </div>
        <div className="actions">
          <IconBtn
            icon={Printer}
            title="Cetak profil atau simpan PDF"
            onClick={() => window.print()}
          />
          {hr && (
            <button
              className="btn"
              onClick={() => open("edit", p, { back: tab })}
            >
              <Pencil />
              Edit
            </button>
          )}
          {own && (
            <button
              className="btn"
              onClick={() => open("request", p, { back: tab })}
            >
              Ajukan perubahan
            </button>
          )}
        </div>
      </div>
      <div className="tabs">
        {parts.map((t) => (
          <button
            key={t}
            className={tab === t ? "active" : ""}
            onClick={() => setTab(t)}
          >
            {t}
          </button>
        ))}
      </div>
      <div className="profile-body">
        {(tab === "Ringkasan" || tab === "Pribadi") && (
          <div className={tab === "Pribadi" ? "printonly" : ""}>
            {edit && (
              <div className="completion noprint">
                <div className="between">
                  <b>Kelengkapan profil</b>
                  <b>{percent}%</b>
                </div>
                <div>
                  <i style={{ width: percent + "%" }} />
                </div>
                {percent < 100 && (
                  <small>
                    Belum diisi ·{" "}
                    {[
                      "Nama",
                      "Email",
                      "Telepon",
                      "Bio",
                      "Foto",
                      "Tanggal bergabung",
                      "Jabatan",
                      "Departemen",
                      "Lokasi",
                      "Kompetensi",
                      "Pendidikan",
                    ]
                      .filter((s, i) => !completion[i])
                      .join(", ")}
                  </small>
                )}
              </div>
            )}
            <p className="bio">{p.bio}</p>
            <div className="fields">
              {fields.map(([k, v]) => (
                <div key={k}>
                  <small>{k}</small>
                  {k === "Atasan" && manager ? (
                    <button className="link" onClick={() => profile(manager)}>
                      {v}
                    </button>
                  ) : (
                    <b>{v}</b>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
        <div className={tab === "Karier" ? "" : "printonly"}>
          <h3>Riwayat karier internal</h3>
          {members("histories", p.id).map((h) => (
            <div className="career" key={h.id}>
              <b>{h.job}</b>
              <p>
                {h.dept} · {h.location} · {h.kind}
              </p>
              <small>
                {fmt(h.start)} –{" "}
                {h.end ? fmt(h.end) : p.active ? "Sekarang" : "Diarsipkan"}
                {h.manager ? " · Atasan " + h.manager : ""}
              </small>
            </div>
          ))}
        </div>
        <div className={tab === "Kompetensi" ? "" : "printonly"}>
          <div className="between">
            <h3>Kompetensi</h3>
            {edit && (
              <button
                className="link"
                onClick={() => open("skill", p, { back: tab })}
              >
                <Plus />
                Tambah
              </button>
            )}
          </div>
          {skills(p.id).map((s) => (
            <div key={s.id} className="line wrap">
              <strong>{s.name}</strong>
              <div className="inline-row wrap">
                <span className="tag blue">Level {s.level}/5</span>
                {s.verified ? (
                  <span className="tag green">
                    <BadgeCheck />
                    Terverifikasi
                  </span>
                ) : verify ? (
                  <button
                    className="link"
                    onClick={() =>
                      save(
                        { action: "verifySkill", employee: p.id, id: s.id },
                        "Kompetensi terverifikasi",
                        () => {},
                      )
                    }
                  >
                    Verifikasi
                  </button>
                ) : (
                  <small>Belum diverifikasi</small>
                )}
                {edit && (
                  <>
                    <IconBtn
                      icon={Pencil}
                      title="Ubah level"
                      onClick={() => open("skill", p, { back: tab, item: s })}
                    />
                    <IconBtn
                      icon={Trash2}
                      title="Hapus"
                      onClick={() =>
                        open("confirm", p, {
                          item: s.name,
                          do: {
                            action: "removeSkill",
                            employee: p.id,
                            id: s.id,
                          },
                          back: tab,
                        })
                      }
                    />
                  </>
                )}
              </div>
            </div>
          ))}
          {!skills(p.id).length && <p>Belum ada kompetensi.</p>}
        </div>
        {Object.entries(recordTypes).map(([k, [title, _a, _b, I]], i) => {
          if (i >= 3 && !edit) return null;
          const rows = members(k as RecordKey, p.id);
          return (
            <section
              key={k}
              className={cls(
                "record",
                tab !==
                  (i === 1 ? "Karier" : i >= 3 ? "Pribadi" : "Kualifikasi") &&
                  (i >= 3 ? "hide" : "printonly"),
                i >= 3 && "noprint",
              )}
            >
              <div className="between">
                <h3>
                  <I />
                  {title}
                </h3>
                {edit && (
                  <button
                    className="link"
                    onClick={() =>
                      open("detail", p, { k: k as RecordKey, back: tab })
                    }
                  >
                    <Plus />
                    Tambah
                  </button>
                )}
              </div>
              {rows.map((r) => (
                <div className="line" key={r.id}>
                  <div>
                    <b>{r.title}</b>
                    <p>{r.detail}</p>
                    {(r.start || r.end) && (
                      <small>
                        {fmt(r.start)} – {fmt(r.end)}
                      </small>
                    )}
                  </div>
                  {edit && (
                    <IconBtn
                      icon={Trash2}
                      title="Hapus"
                      onClick={() =>
                        open("confirm", p, {
                          item: r.title,
                          do: {
                            action: "deleteDetail",
                            id: r.id,
                            employee: p.id,
                            table: k,
                          },
                          back: tab,
                        })
                      }
                    />
                  )}
                </div>
              ))}
              {!rows.length && <p>Belum ada data.</p>}
            </section>
          );
        })}
        {tab === "Dokumen" && edit && (
          <div className="noprint">{<Documents ctx={ctx} p={p} />}</div>
        )}
        {error && <p className="error">{error}</p>}
      </div>
    </Popup>
  );
}
