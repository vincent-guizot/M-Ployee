import type { WorkspaceContext } from "@/hooks/useWorkspace";
import { useOutletContext } from "react-router-dom";
import { Plus, BadgeCheck } from "lucide-react";
import { matches } from "@/helpers/format";
import {
  Select,
  SearchBox,
  Empty,
  Heading,
} from "@/components/shared/controls";
export function TalentPage() {
  const {
    q,
    setQ,
    team,
    setTeam,
    level,
    setLevel,
    checked,
    setChecked,
    skill,
    setSkill,
    searchRef,
    open,
    profile,
    hr,
    active,
    my,
    skills,
    options,
    personLink,
  } = useOutletContext<WorkspaceContext>();
  const list = active.filter(
    (p) =>
      (!team || team === p.dept) &&
      matches(q, p.name, p.job, ...skills(p.id).map((s) => s.name)) &&
      skills(p.id).some(
        (s) =>
          (!skill || skill === s.name) &&
          s.level >= level &&
          (!checked || s.verified),
      ),
  );
  const cols = options("skills").filter(
    (n) =>
      (!skill || n === skill) &&
      list.some((p) => skills(p.id).some((s) => s.name === n)),
  );
  return (
    <>
      <Heading title="Kompetensi" count={list.length}>
        <button
          className="btn primary"
          onClick={() => open("skill", hr ? null : my)}
        >
          <Plus />
          Tambah Kompetensi
        </button>
      </Heading>
      <div className="toolbar wrap">
        <SearchBox
          value={q}
          onChange={setQ}
          inputRef={searchRef}
          placeholder="Cari nama atau kompetensi..."
        />
        <Select
          aria-label="Departemen"
          placeholder="Semua departemen"
          values={options("departments")}
          value={team}
          onChange={(e) => setTeam(e.target.value)}
        />
        <Select
          aria-label="Kompetensi"
          placeholder="Semua kompetensi"
          values={options("skills")}
          value={skill}
          onChange={(e) => setSkill(e.target.value)}
        />
        <Select
          aria-label="Level minimum"
          values={[1, 2, 3, 4, 5].map((id) => ({
            id,
            name: "Min. level " + id,
          }))}
          value={level}
          onChange={(e) => setLevel(+e.target.value)}
        />
      </div>
      <div className="between legend">
        <label className="check">
          <input
            type="checkbox"
            checked={checked}
            onChange={(e) => setChecked(e.target.checked)}
          />
          Hanya terverifikasi
        </label>
        <small>1 Pemula · 5 Ahli</small>
      </div>
      {list.length ? (
        <>
          <div className="mobile-skills panel">
            {list.map((p) => (
              <div key={p.id}>
                {personLink(p)}
                <div className="chips">
                  {skills(p.id)
                    .filter(
                      (s) =>
                        (!skill || skill === s.name) &&
                        s.level >= level &&
                        (!checked || s.verified),
                    )
                    .map((s) => (
                      <button
                        type="button"
                        key={s.id}
                        className={"tag " + (s.verified ? "green" : "slate")}
                        onClick={() => profile(p, "Kompetensi")}
                      >
                        {s.name} · {s.level}/5
                        {!!s.verified && (
                          <BadgeCheck aria-label="Terverifikasi" />
                        )}
                      </button>
                    ))}
                </div>
              </div>
            ))}
          </div>
          <div className="panel scrolltable matrix">
            <table>
              <thead>
                <tr>
                  <th>Karyawan</th>
                  {cols.map((c) => (
                    <th key={c}>{c}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {list.map((p) => (
                  <tr key={p.id}>
                    <td>{personLink(p)}</td>
                    {cols.map((c) => {
                      const s = skills(p.id).find(
                        (s) =>
                          s.name === c &&
                          s.level >= level &&
                          (!checked || s.verified),
                      );
                      return (
                        <td key={c}>
                          {s ? (
                            <button
                              onClick={() => profile(p, "Kompetensi")}
                              className={"rating l" + s.level}
                            >
                              {s.level}
                              {!!s.verified && <BadgeCheck />}
                            </button>
                          ) : (
                            "–"
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <Empty>Belum ada kompetensi yang sesuai.</Empty>
      )}
    </>
  );
}
