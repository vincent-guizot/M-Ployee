import { blank } from "@/constants/workspace";
import type { WorkspaceContext } from "@/hooks/useWorkspace";
import { useOutletContext } from "react-router-dom";
import {
  Users,
  ClipboardCheck,
  MapPin,
  Building2,
  FileCheck2,
} from "lucide-react";
import { Empty, Stat, Heading } from "@/components/shared/controls";
export function DashboardPage() {
  const { data, fmt, setFilter, go, active, find, pending, personLink } =
    useOutletContext<WorkspaceContext>();
  const bars = (key: "location" | "dept") => {
    const counts = new Map<string, number>();
    for (const e of active) counts.set(e[key], (counts.get(e[key]) || 0) + 1);
    const max = Math.max(1, ...counts.values());
    return Array.from(counts, ([n, value]) => ({ n, value }))
      .sort((a, b) => b.value - a.value)
      .map(({ n, value }) => (
        <button
          key={n}
          className="bar"
          onClick={() => {
            go("directory");
            setFilter({ ...blank, [key]: n });
          }}
        >
          <span>{n}</span>
          <div>
            <i style={{ width: (value / max) * 100 + "%" }} />
          </div>
          <b>{value}</b>
        </button>
      ));
  };
  const upcoming = [
    ...data.certifications,
    ...data.docs.map((d) => ({ ...d, end: d.expiry, title: d.name })),
  ]
    .filter(
      (c) =>
        c.end &&
        new Date(c.end).getTime() - Date.now() < 90 * 864e5 &&
        find(c.employee)?.active,
    )
    .sort((a, b) => a.end!.localeCompare(b.end!));
  return (
    <>
      <Heading title="Dasbor">
        <button className="btn" onClick={() => go("directory")}>
          <Users />
          Direktori Karyawan
        </button>
      </Heading>
      <div className="stats">
        <Stat title="Karyawan aktif" value={active.length} icon={Users} />
        <Stat
          title="Departemen aktif"
          value={new Set(active.map((p) => p.dept)).size}
          shade="purple"
          icon={Building2}
        />
        <Stat
          title="Kota"
          value={new Set(active.map((p) => p.location)).size}
          shade="blue"
          icon={MapPin}
        />
        <Stat
          title="Menunggu persetujuan"
          value={pending}
          shade="green"
          icon={ClipboardCheck}
        />
      </div>
      <div className="twocol">
        <section className="panel pad">
          <h2>Karyawan per departemen</h2>
          {bars("dept")}
        </section>
        <section className="panel pad">
          <h2>Lokasi karyawan</h2>
          {bars("location")}
        </section>
        <section className="panel pad">
          <h2>Baru bergabung</h2>
          {[...active]
            .sort((a, b) => b.joined.localeCompare(a.joined))
            .slice(0, 5)
            .map((p) => (
              <div className="line" key={p.id}>
                {personLink(p)}
                <small>{fmt(p.joined)}</small>
              </div>
            ))}
        </section>
        <section className="panel pad">
          <h2>Masa berlaku dokumen</h2>
          <p>Kedaluwarsa atau tersisa kurang dari 90 hari</p>
          {upcoming.map((c, i) => (
            <div className="line" key={i}>
              {personLink(find(c.employee), c.title)}
              <span className="tag orange">{fmt(c.end)}</span>
            </div>
          ))}
          {!upcoming.length && (
            <Empty icon={FileCheck2}>Semua dokumen telah ditinjau.</Empty>
          )}
        </section>
      </div>
    </>
  );
}
