import type { WorkspaceContext } from "@/hooks/useWorkspace";
import { EmployeeProfile } from "./EmployeeProfile";
import { Mail, Phone, Copy } from "lucide-react";
import {
  kinds,
  recordTypes,
  blank,
  docCategories,
} from "@/constants/workspace";
import { today, fd } from "@/helpers/format";
import { IconBtn, Select, Field, Popup } from "@/components/shared/controls";
import type {
  Workspace,
  Change,
  Skill,
  Result,
  DialogState,
} from "@/types/domain";
export function EmployeeDialogs({
  ctx,
  mod,
}: {
  ctx: WorkspaceContext;
  mod: DialogState;
}) {
  const {
    data,
    busy,
    error,
    setError,
    toast,
    setMod,
    setSort,
    filter,
    setFilter,
    setPg,
    per,
    go,
    profile,
    close,
    save,
    hr,
    active,
    selected,
    options,
    copy,
    personLink,
  } = ctx;
  const { type, back } = mod,
    p = selected!,
    id = p?.id;
  const done = (d: Workspace, r: Result) => {
    if (back)
      profile(
        d.employees.find((t) => t.id === id),
        back,
      );
    else setMod(null);
  };
  const form = (
    title: string,
    content: React.ReactNode,
    fn: (
      fields: Record<string, string>,
      e: React.FormEvent<HTMLFormElement>,
    ) => void,
    primary = "Simpan",
    wide = false,
    sub: React.ReactNode = null,
    cancel: React.ReactNode = null,
  ) => (
    <Popup title={title} sub={sub} wide={wide} close={close}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          fn(fd(e), e);
        }}
      >
        <div className={"formbody " + (wide ? "two" : "")}>{content}</div>
        {error && <div className="error">{error}</div>}
        <div className="modalfoot">
          {cancel}
          <button type="button" className="btn" onClick={close}>
            Batal
          </button>
          <button
            disabled={busy}
            className={
              "btn " +
              (primary === "Hapus" || primary === "Arsipkan"
                ? "danger"
                : "primary")
            }
          >
            {busy ? "Memproses…" : primary}
          </button>
        </div>
      </form>
    </Popup>
  );
  const choosePerson = !id && (
    <Field label="Karyawan">
      <Select
        required
        name="employee"
        values={active}
        placeholder="Pilih karyawan"
      />
    </Field>
  );
  const listInput = (
    label: string,
    name: string,
    values: string[],
    def = "",
  ) => (
    <Field label={label}>
      <input
        name={name}
        required
        maxLength={120}
        defaultValue={def}
        placeholder="Pilih atau ketik baru"
        list={"list" + name}
      />
      <datalist id={"list" + name}>
        {values.map((s) => (
          <option value={s} key={s} />
        ))}
      </datalist>
    </Field>
  );
  const contactFields = (
    <>
      <Field
        label="Nomor telepon"
        name="phone"
        type="tel"
        required
        minLength={6}
        maxLength={28}
        defaultValue={p?.phone}
        placeholder="+62 812 0000 0000"
      />
      <Field wide label="Bio">
        <textarea
          name="bio"
          defaultValue={p?.bio}
          placeholder="Tentang karyawan"
          maxLength={600}
          rows={3}
        />
      </Field>
    </>
  );
  if (type === "profile") return <EmployeeProfile ctx={ctx} p={p} />;
  if (type === "contact") {
    const email = mod.field === "email",
      v = p[mod.field!];
    return (
      <Popup close={close} title={email ? "Email kantor" : "Nomor telepon"}>
        <div className="formbody">
          {personLink(p)}
          <div className="line">
            <b>{v}</b>
            <IconBtn title="Salin" icon={Copy} onClick={() => copy(v)} />
          </div>
          <a className="btn primary" href={(email ? "mailto:" : "tel:") + v}>
            {email ? <Mail /> : <Phone />}
            {email ? "Tulis email" : "Telepon"}
          </a>
          {toast && <small>{toast}</small>}
        </div>
      </Popup>
    );
  }
  if (type === "filter")
    return form(
      "Filter Karyawan",
      <>
        {(
          [
            ["dept", "Departemen", options("departments")],
            ["location", "Lokasi", options("locations")],
            ["kind", "Jenis pekerjaan", kinds],
            ["skill", "Kompetensi", options("skills")],
            ...(hr
              ? [["status", "Status profil", ["Aktif", "Arsip", "Semua"]]]
              : []),
          ] as [keyof typeof blank, string, string[]][]
        ).map(([k, n, values]) => (
          <Field label={n} key={k}>
            <Select
              values={values}
              name={k}
              defaultValue={filter[k]}
              placeholder={k !== "status" ? "Semua " + n.toLowerCase() : null}
            />
          </Field>
        ))}
      </>,
      (f) => {
        setFilter({ ...blank, ...f });
        setPg(1);
        setMod(null);
      },
      "Terapkan",
      false,
      null,
      <button
        type="button"
        className="link push"
        onClick={() => {
          setFilter(blank);
          setPg(1);
          setMod(null);
        }}
      >
        Reset
      </button>,
    );
  if (type === "edit")
    return form(
      id ? "Edit Karyawan" : "Tambah Karyawan",
      <>
        <Field
          label="Nama lengkap"
          name="name"
          defaultValue={p?.name}
          required
          placeholder="Nama karyawan"
          maxLength={120}
        />
        <Field
          label="Email kantor"
          name="email"
          type="email"
          required
          maxLength={200}
          defaultValue={p?.email}
          placeholder="nama@perusahaan.id"
        />
        {listInput("Jabatan", "job", options("jobs"), p?.job)}
        {listInput("Departemen", "dept", options("departments"), p?.dept)}
        {listInput(
          "Lokasi kerja",
          "location",
          options("locations"),
          p?.location,
        )}
        <Field label="Jenis pekerjaan">
          <Select name="kind" values={kinds} defaultValue={p?.kind} />
        </Field>
        <Field label="Atasan langsung">
          <Select
            name="manager"
            values={active.filter((t) => t.id !== id)}
            defaultValue={p?.manager || ""}
            placeholder="Tanpa atasan"
          />
        </Field>
        <Field
          label="Tanggal bergabung"
          name="joined"
          type="date"
          required
          max={today()}
          readOnly={!!id}
          defaultValue={p?.joined || today()}
        />
        {id && (
          <Field
            label="Tanggal efektif penempatan"
            name="effective"
            required
            type="date"
            min={p.joined}
            max={today()}
            defaultValue={today()}
          />
        )}
        {contactFields}
      </>,
      (f) =>
        save(
          {
            action: "employee",
            employee: id,
            data: { ...f, manager: +f.manager || null },
          },
          id ? "Profil diperbarui" : "Karyawan ditambahkan",
          (d, r) => {
            if (id) done(d, r);
            else {
              go("directory");
              setSort("default");
              setPg(
                Math.ceil(d.employees.filter((x) => x.active).length / per),
              );
              profile(d.employees.find((x) => x.id === r.createdId));
            }
          },
        ),
      id ? "Simpan Perubahan" : "Tambah Karyawan",
      true,
    );
  if (type === "archive")
    return form(
      p.active ? "Arsipkan karyawan?" : "Aktifkan kembali?",
      <p>
        {p.active
          ? p.name +
            " akan disembunyikan dari direktori aktif. Akses akun dinonaktifkan dan data profil tetap tersimpan."
          : p.name +
            " akan muncul kembali di direktori. Hak akses akun diatur terpisah."}
      </p>,
      () =>
        save(
          { action: "archive", employee: id },
          p.active ? "Karyawan diarsipkan" : "Karyawan diaktifkan",
        ),
      p.active ? "Arsipkan" : "Aktifkan",
    );
  if (type === "confirm")
    return form(
      "Hapus data?",
      <p>Data “{String(mod.item)}” akan dihapus secara permanen.</p>,
      () => save(mod.do!, "Data dihapus", done),
      "Hapus",
    );
  if (type === "skill") {
    const item = mod.item as Skill | undefined;
    return form(
      item ? "Ubah Kompetensi" : "Tambah Kompetensi",
      <>
        {choosePerson}
        {item ? (
          <>
            <strong>{item.name}</strong>
            <input type="hidden" name="name" value={item.name} />
          </>
        ) : (
          listInput("Kompetensi", "name", options("skills"))
        )}
        <Field label="Kategori untuk kompetensi baru">
          <Select
            values={data.categories}
            name="category"
            defaultValue={
              data.skills.find((s) => s.name === item?.name)?.category || 7
            }
          />
        </Field>
        <Field label="Tingkat kompetensi">
          <Select
            name="level"
            values={["Pemula", "Dasar", "Menengah", "Mahir", "Ahli"].map(
              (n, i) => ({ id: i + 1, name: i + 1 + " · " + n }),
            )}
            defaultValue={item?.level || 3}
          />
        </Field>
      </>,
      (f) =>
        save(
          {
            action: "skill",
            employee: id || +f.employee,
            name: f.name,
            category: +f.category,
            level: +f.level,
          },
          "Kompetensi disimpan",
          done,
        ),
      "Simpan",
      false,
      p?.name,
    );
  }
  if (type === "detail") {
    const [title, l1, l2] = recordTypes[mod.k!];
    return form(
      "Tambah " + title,
      <>
        <Field label={l1} name="title" required maxLength={120} />
        <Field label={l2} name="detail" required maxLength={350} />
        {["educations", "work_experiences", "certifications"].includes(
          mod.k!,
        ) && (
          <>
            <Field label="Mulai" name="start" type="date" />
            <Field
              label={mod.k === "certifications" ? "Berlaku hingga" : "Selesai"}
              name="end"
              type="date"
            />
          </>
        )}
      </>,
      (f) =>
        save(
          {
            action: "detail",
            employee: id,
            table: mod.k,
            data: { ...f, start: f.start || null, end: f.end || null },
          },
          "Informasi ditambahkan",
          done,
        ),
      "Simpan",
      false,
      p.name,
    );
  }
  if (type === "upload")
    return form(
      "Unggah Dokumen",
      <>
        {choosePerson}
        <Field label="Kategori">
          <Select name="category" values={docCategories} />
        </Field>
        <Field type="date" label="Berlaku hingga (opsional)" name="expiry" />
        <Field
          label="Berkas (PDF, JPG, PNG, WebP · maks. 5 MB)"
          type="file"
          name="file"
          required
          accept="application/pdf,image/png,image/jpeg,image/webp"
        />
      </>,
      (f, e) => {
        if (
          ((new FormData(e.currentTarget).get("file") as File)?.size || 0) >
          5242880
        ) {
          setError("Maksimal 5 MB.");
          return;
        }
        const form = new FormData(e.currentTarget);
        form.set("employee", String(id || f.employee));
        form.set("action", "upload");
        save(form, "Dokumen diunggah", done);
      },
      "Unggah",
      false,
      p?.name,
    );
  if (type === "request")
    return form(
      "Ajukan perubahan profil",
      contactFields,
      (f) =>
        save(
          { action: "request", employee: id, data: f },
          "Pengajuan dikirim",
          () => go("approvals"),
        ),
      "Kirim Pengajuan",
      false,
      "Perubahan berlaku setelah ditinjau oleh HR.",
    );
  if (type === "review") {
    const item = mod.item as Change;
    const before = item.before,
      after = item.after,
      can = hr && item.status === "pending";
    const changes = Object.keys(after)
      .filter((k) => before[k] !== after[k])
      .map((k) => (
        <div key={k} className="changebox">
          <h3>{k === "phone" ? "Telepon" : "Bio"}</h3>
          <small>Sebelumnya</small>
          <p>{before[k] || "–"}</p>
          <small>Diajukan</small>
          <p>{after[k] || "–"}</p>
        </div>
      ));
    if (!can)
      return (
        <Popup title="Detail pengajuan" close={close}>
          <div className="formbody">
            {personLink(p)}
            {changes}
            <b>
              {
                {
                  approved: "Disetujui",
                  pending: "Menunggu persetujuan",
                  rejected: "Ditolak",
                }[item.status]
              }
            </b>
            {item.note && <p>{item.note}</p>}
          </div>
        </Popup>
      );
    return form(
      "Tinjau perubahan",
      <>
        {personLink(p)}
        {changes}
        <Field label="Catatan (wajib jika ditolak)">
          <textarea name="note" maxLength={500} rows={2} />
        </Field>
      </>,
      (f, e) =>
        save(
          {
            action: "review",
            employee: id,
            id: item.id,
            approve:
              (
                (e.nativeEvent as SubmitEvent)
                  .submitter as HTMLButtonElement | null
              )?.value !== "reject",
            note: f.note,
          },
          "Pengajuan diproses",
        ),
      "Setujui",
      false,
      null,
      <button
        type="submit"
        className="btn reject push"
        value="reject"
        disabled={busy}
      >
        Tolak
      </button>,
    );
  }
  if (type === "access")
    return form(
      "Atur akses",
      <>
        <Field
          name="email"
          required
          type="email"
          label="Email akun"
          defaultValue={mod.account?.email || p.email}
        />
        <Field
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={12}
          maxLength={128}
          label={
            mod.account?.hasPassword
              ? "Kata sandi baru (opsional)"
              : "Kata sandi awal"
          }
          placeholder="Minimal 12 karakter"
        />
        <Field label="Peran">
          <Select
            name="role"
            values={data.roles}
            defaultValue={mod.account?.role || 4}
          />
        </Field>
        <label className="check">
          <input
            name="enabled"
            type="checkbox"
            defaultChecked={!!mod.account?.enabled}
          />
          Aktifkan akun
        </label>
        <p>
          Akun yang diaktifkan perlu memiliki kata sandi. Perubahan akses akan
          mengakhiri sesi akun ini.
        </p>
      </>,
      (f) =>
        save(
          {
            action: "access",
            employee: id,
            email: f.email,
            role: +f.role,
            enabled: !!f.enabled,
            password: f.password || undefined,
          },
          "Hak akses diperbarui",
        ),
      "Simpan",
      false,
      p.name,
    );
}
