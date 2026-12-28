import type { WorkspaceContext } from "@/hooks/useWorkspace";
import { useOutletContext } from "react-router-dom";
import { ClipboardCheck, Plus } from "lucide-react";
import { Empty, Heading } from "@/components/shared/controls";
export function ApprovalsPage() {
  const {
    fmt,
    state,
    setState,
    open,
    requests,
    hr,
    find,
    my,
    pending,
    personLink,
  } = useOutletContext<WorkspaceContext>();
  const filtered = requests.filter((item) => item.status === state);
  return (
    <>
      <Heading title="Persetujuan" count={pending}>
        <button className="btn" onClick={() => open("request", my)}>
          <Plus />
          Ajukan Perubahan
        </button>
      </Heading>
      <div className="tabs">
        {[
          ["pending", "Menunggu"],
          ["approved", "Disetujui"],
          ["rejected", "Ditolak"],
        ].map(([k, v]) => (
          <button
            key={k}
            className={state === k ? "active" : ""}
            onClick={() => setState(k)}
          >
            {v}
          </button>
        ))}
      </div>
      <div className="panel pad">
        {filtered.map((item) => (
          <div className="line wrap" key={item.id}>
            {personLink(find(item.employee), "Perubahan profil")}
            <small>{fmt(item.created, true)}</small>
            <button
              className="btn"
              onClick={() => open("review", find(item.employee), { item })}
            >
              {hr && state === "pending" ? "Tinjau" : "Lihat detail"}
            </button>
          </div>
        ))}
        {!filtered.length && (
          <Empty icon={ClipboardCheck}>Belum ada pengajuan di sini.</Empty>
        )}
      </div>
    </>
  );
}
