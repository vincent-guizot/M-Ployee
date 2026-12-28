import React from "react";
import type { WorkspaceContext } from "@/hooks/useWorkspace";
import { useOutletContext } from "react-router-dom";
import { Network, ChevronRight, Building2, RotateCcw } from "lucide-react";
import { matches } from "@/helpers/format";
import { Tag, SearchBox, Empty, Heading } from "@/components/shared/controls";
import type { Employee } from "@/types/domain";
export function OrganizationPage() {
  const { q, setQ, org, setOrg, searchRef, active, find, personLink } =
    useOutletContext<WorkspaceContext>();
  const root = active.filter((p) => !p.manager),
    leader = find(org),
    kids = leader ? active.filter((p) => p.manager === leader.id) : root;
  const chain: Employee[] = [];
  let x = leader;
  while (x && !chain.includes(x)) {
    chain.unshift(x);
    x = find(x.manager);
  }
  const matchesOrg = q
    ? active.filter((p) => matches(q, p.name, p.job, p.dept))
    : kids;
  const selectLeader = (p: Employee) => {
    setOrg(p.id);
    setQ("");
  };
  function branch(p: Employee) {
    const n = active.filter((a) => a.manager === p.id).length;
    return (
      <div key={p.id} className="branch panel">
        {personLink(p)}
        <div className="between">
          <Tag p={p} />
          {n > 0 ? (
            <button className="link" onClick={() => selectLeader(p)}>
              {n} anggota <ChevronRight />
            </button>
          ) : (
            <small>{p.location}</small>
          )}
        </div>
      </div>
    );
  }
  return (
    <>
      <Heading title="Struktur Organisasi" />
      <div className="toolbar">
        <SearchBox
          value={q}
          onChange={setQ}
          inputRef={searchRef}
          placeholder="Cari karyawan atau tim..."
        />
        <button
          className="btn"
          onClick={() => {
            setQ("");
            setOrg(0);
          }}
        >
          <RotateCcw />
          Tingkat teratas
        </button>
      </div>
      {!q && chain.length > 0 && (
        <div className="crumbs">
          <button onClick={() => setOrg(0)}>VSG Group</button>
          {chain.map((p) => (
            <React.Fragment key={p.id}>
              <ChevronRight />
              <button onClick={() => selectLeader(p)}>{p.name}</button>
            </React.Fragment>
          ))}
        </div>
      )}
      {!q && (
        <div className="orgLead">
          {leader ? (
            branch(leader)
          ) : (
            <h2>
              <Building2 /> VSG Group
            </h2>
          )}
          <div className="stem" />
        </div>
      )}
      <div className="orggrid">{matchesOrg.map(branch)}</div>
      {!q && !org && kids.length === 1 && (
        <>
          <div className="stem" />
          <div className="orggrid">
            {active.filter((p) => p.manager === kids[0].id).map(branch)}
          </div>
        </>
      )}
      {!matchesOrg.length && (
        <Empty icon={Network}>Tidak ada anggota yang ditemukan.</Empty>
      )}
    </>
  );
}
