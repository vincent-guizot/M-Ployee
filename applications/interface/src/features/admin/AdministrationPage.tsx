import type { WorkspaceContext } from "@/hooks/useWorkspace";
import { useOutletContext } from "react-router-dom";
import { Settings2 } from "lucide-react";
import { pages, roleNames } from "@/constants/workspace";
import { matches } from "@/helpers/format";
import {
  IconBtn,
  SearchBox,
  Empty,
  Heading,
} from "@/components/shared/controls";
export function AdministrationPage() {
  const {
    data,
    fmt,
    page,
    q,
    setQ,
    searchRef,
    open,
    active,
    find,
    my,
    members,
    personLink,
  } = useOutletContext<WorkspaceContext>();
  const access = page === "access",
    list = access
      ? active.filter((p) => matches(q, p.name, p.email, p.job))
      : data.audit.filter((l) =>
          matches(q, l.actorName, l.action, find(l.employee)?.name),
        );
  return (
    <>
      <Heading title={pages[page]} />
      <div className="toolbar">
        <SearchBox
          value={q}
          onChange={setQ}
          inputRef={searchRef}
          placeholder={access ? "Cari karyawan..." : "Cari aktivitas..."}
        />
      </div>
      <div className="panel pad">
        {list.map((item) => {
          if ("email" in item) {
            const account = members("users", item.id)[0];
            return (
              <div className="line wrap" key={item.id}>
                {personLink(item, account?.email || item.email)}
                <span className="inline-row">
                  <span className="tag slate">
                    {roleNames[account?.role] || "Belum diatur"}
                  </span>
                  <span
                    className={"tag " + (account?.enabled ? "green" : "slate")}
                  >
                    {account?.enabled ? "Aktif" : "Nonaktif"}
                  </span>
                  {item.id !== my.id && (
                    <IconBtn
                      title="Atur akses"
                      icon={Settings2}
                      onClick={() => open("access", item, { account })}
                    />
                  )}
                </span>
              </div>
            );
          }
          return (
            <div className="line" key={item.id}>
              <div>
                <b>{item.action}</b>
                <small>
                  Oleh {item.actorName}
                  {item.employee ? " · " + find(item.employee)?.name : ""}
                </small>
              </div>
              <small>{fmt(item.created, true)}</small>
            </div>
          );
        })}
        {!list.length && <Empty>Tidak ada hasil.</Empty>}
      </div>
    </>
  );
}
