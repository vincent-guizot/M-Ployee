import type { WorkspaceContext } from "@/hooks/useWorkspace";
import { useOutletContext } from "react-router-dom";
import {
  ChevronRight,
  ChevronDown,
  ChevronLeft,
  Download,
  Plus,
  X,
  SlidersHorizontal,
  ArrowUpDown,
  LayoutGrid,
  List,
  Ellipsis,
  MapPin,
  Mail,
  Phone,
  Check,
  Pencil,
  Archive,
  Copy,
  ContactRound,
} from "lucide-react";
import { colors, blank } from "@/constants/workspace";
import { fullId, cls, downloadCSV } from "@/helpers/format";
import {
  Avatar,
  Tag,
  IconBtn,
  SearchBox,
  Empty,
  MenuPop,
  Heading,
} from "@/components/shared/controls";
import type { Employee } from "@/types/domain";
export function DirectoryPage() {
  const {
    menu,
    setMenu,
    view,
    sort,
    setSort,
    q,
    filter,
    setFilter,
    setPg,
    newPhoto,
    searchRef,
    notice,
    open,
    profile,
    toggle,
    me,
    hr,
    filterCount,
    labels,
    results,
    pagesN,
    currentPg,
    start,
    visible,
    setQuery,
    prefView,
    copy,
    personLink,
  } = useOutletContext<WorkspaceContext>();
  const rowMenu = (p: Employee) => (
    <div className="rel">
      <IconBtn
        className="more"
        aria-expanded={menu === "p" + p.id}
        icon={Ellipsis}
        title={"Opsi " + p.name}
        onClick={() => toggle("p" + p.id)}
      />
      {menu === "p" + p.id && (
        <MenuPop floating close={() => setMenu("")}>
          <button onClick={() => profile(p)}>
            <ContactRound />
            Lihat profil
          </button>
          <button onClick={() => copy(p.email)}>
            <Copy />
            Salin email
          </button>
          {hr && (
            <button onClick={() => open("edit", p)}>
              <Pencil />
              Edit profil
            </button>
          )}
          {hr && p.id !== me.employee && (
            <button onClick={() => open("archive", p)}>
              <Archive />
              {p.active ? "Arsipkan" : "Aktifkan"}
            </button>
          )}
        </MenuPop>
      )}
    </div>
  );
  function contactBtn(p: Employee, type: "email" | "phone") {
    return (
      <IconBtn
        icon={type === "email" ? Mail : Phone}
        title={(type === "email" ? "Email " : "Telepon ") + p.name}
        onClick={() => open("contact", p, { field: type })}
      />
    );
  }
  function changePg(p: number) {
    setPg(p);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  return (
    <>
      <Heading title="Direktori Karyawan" count={results.length}>
        <button
          className="btn"
          disabled={!results.length}
          onClick={() => {
            downloadCSV(results);
            notice(results.length + " profil diekspor ke CSV");
          }}
        >
          <Download />
          Ekspor
        </button>
        {hr && (
          <button className="btn primary" onClick={() => open("edit")}>
            <Plus />
            Tambah Karyawan
          </button>
        )}
      </Heading>
      <div className="toolbar">
        <SearchBox
          value={q}
          onChange={setQuery}
          inputRef={searchRef}
          placeholder="Cari nama, jabatan, atau email..."
        />
        <div className="tools">
          <button
            className={cls("btn", filterCount && "on")}
            onClick={() => open("filter")}
          >
            <SlidersHorizontal />
            Filter{filterCount > 0 ? " (" + filterCount + ")" : ""}
          </button>
          <div className="rel">
            <button
              className="btn"
              aria-expanded={menu === "sort"}
              onClick={() => toggle("sort")}
            >
              <ArrowUpDown />
              {labels[sort]}
              <ChevronDown className="small" />
            </button>
            {menu === "sort" && (
              <MenuPop align="right sort-options" close={() => setMenu("")}>
                {Object.entries(labels).map(([k, v]) => (
                  <button
                    key={k}
                    onClick={() => {
                      setSort(k);
                      setPg(1);
                      setMenu("");
                    }}
                  >
                    {k === "default" ? "Bawaan" : v}
                    {sort === k && <Check />}
                  </button>
                ))}
              </MenuPop>
            )}
          </div>
          <div className="switch">
            {(
              [
                ["grid", LayoutGrid, "Tampilan kartu"],
                ["list", List, "Tampilan tabel"],
              ] as const
            ).map(([key, I, t]) => (
              <IconBtn
                key={key}
                icon={I}
                className={view === key ? "chosen" : ""}
                title={t}
                aria-pressed={view === key}
                onClick={() => prefView(key)}
              />
            ))}
          </div>
        </div>
      </div>
      {filterCount > 0 && (
        <div className="chips">
          {(Object.keys(filter) as (keyof typeof blank)[])
            .filter((k) => filter[k] !== blank[k])
            .map((k) => (
              <button
                key={k}
                className="tag orange"
                onClick={() => setFilter({ ...filter, [k]: blank[k] })}
              >
                {filter[k]} <X />
              </button>
            ))}
          <button className="link" onClick={() => setFilter(blank)}>
            Hapus filter
          </button>
        </div>
      )}
      {!visible.length ? (
        <Empty>
          Tidak ada karyawan yang sesuai.
          <button
            className="btn"
            onClick={() => {
              setFilter(blank);
              setQuery("");
            }}
          >
            Tampilkan semua
          </button>
        </Empty>
      ) : view === "grid" ? (
        <div className="grid">
          {visible.map((p) => (
            <article
              key={p.id}
              className={cls("person", menu === "p" + p.id && "raised")}
            >
              <div className={"cover " + colors[(p.id - 1) % 16]}>
                <div className="waves" />
                {rowMenu(p)}
              </div>
              <button
                className="mainperson"
                onClick={() => profile(p)}
                aria-label={"Lihat profil " + p.name}
              >
                <span className="portrait">
                  <Avatar p={{ ...p, rev: newPhoto }} size={88} />
                </span>
                <h3>{p.name}</h3>
                <p>{p.job}</p>
                <Tag p={p} />
              </button>
              <div className="foot">
                <span>
                  <MapPin />
                  {p.location}
                </span>
                <div>
                  {contactBtn(p, "email")}
                  {contactBtn(p, "phone")}
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="panel scrolltable roster">
          <table>
            <thead>
              <tr>
                {[
                  "Karyawan",
                  "Jabatan",
                  "Departemen",
                  "Kota",
                  "Kontak",
                  "",
                ].map((t) => (
                  <th key={t}>{t}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visible.map((p) => (
                <tr key={p.id}>
                  <td>{personLink(p, fullId(p.id))}</td>
                  <td>{p.job}</td>
                  <td>
                    <Tag p={p} />
                  </td>
                  <td>{p.location}</td>
                  <td>
                    <div className="inline-row">
                      {contactBtn(p, "email")}
                      {contactBtn(p, "phone")}
                    </div>
                  </td>
                  <td>{rowMenu(p)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {results.length > 0 && (
        <div className="pager">
          <span>
            {start + 1}–{start + visible.length} dari {results.length} karyawan
          </span>
          <div className="inline-row">
            <IconBtn
              title="Sebelumnya"
              icon={ChevronLeft}
              disabled={currentPg === 1}
              onClick={() => changePg(currentPg - 1)}
            />
            {Array.from({ length: pagesN }, (_, i) => i + 1)
              .filter((k) => Math.abs(k - currentPg) < 3)
              .map((k) => (
                <button
                  key={k}
                  onClick={() => changePg(k)}
                  className={"icon " + (k === currentPg ? "chosen" : "")}
                >
                  {k}
                </button>
              ))}
            <IconBtn
              title="Berikutnya"
              icon={ChevronRight}
              disabled={currentPg === pagesN}
              onClick={() => changePg(currentPg + 1)}
            />
          </div>
        </div>
      )}
    </>
  );
}
