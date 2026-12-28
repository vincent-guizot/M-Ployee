import type { WorkspaceContext } from "@/hooks/useWorkspace";
import {
  Download,
  FolderOpen,
  Eye,
  Trash2,
  Upload,
  FileText,
} from "lucide-react";
import { docCategories } from "@/constants/workspace";
import { matches } from "@/helpers/format";
import {
  IconBtn,
  Select,
  SearchBox,
  Empty,
  Heading,
} from "@/components/shared/controls";
import type { Employee } from "@/types/domain";
import { toastMessageFor } from "@/lib/error-messages";
import { documentApiService } from "@/services/document.service";
export function Documents({ ctx, p }: { ctx: WorkspaceContext; p?: Employee }) {
  const {
    data,
    fmt,
    tab,
    q,
    setQ,
    docType,
    setDocType,
    searchRef,
    open,
    save,
    hr,
    find,
    my,
    members,
  } = ctx;
  const docs = p
    ? members("docs", p.id)
    : data.docs.filter(
        (d) =>
          matches(q, d.name, find(d.employee)?.name) &&
          (!docType || docType === d.category),
      );
  return (
    <>
      {!p && (
        <>
          <Heading title="Dokumen" count={docs.length}>
            <button
              className="btn primary"
              onClick={() => open("upload", hr ? null : my)}
            >
              <Upload />
              Unggah Dokumen
            </button>
          </Heading>
          <div className="toolbar">
            <SearchBox
              value={q}
              onChange={setQ}
              inputRef={searchRef}
              placeholder="Cari dokumen atau karyawan..."
            />
            <Select
              aria-label="Kategori"
              values={docCategories}
              placeholder="Semua kategori"
              value={docType}
              onChange={(e) => setDocType(e.target.value)}
            />
          </div>
        </>
      )}
      {p && (
        <button
          className="btn"
          onClick={() => open("upload", p, { back: tab })}
        >
          <Upload />
          Unggah Dokumen
        </button>
      )}
      {docs.length ? (
        <div className={p ? "" : "panel pad"}>
          {docs.map((d) => (
            <div key={d.id} className="line wrap">
              <div className="inline-row">
                <span className="swatch blue">
                  <FileText />
                </span>
                <div>
                  <strong>{d.name}</strong>
                  <small>
                    {find(d.employee)?.name} · {d.category} ·{" "}
                    {Math.ceil(d.size / 1024)} KB
                  </small>
                  {d.expiry && <small>Berlaku hingga {fmt(d.expiry)}</small>}
                </div>
              </div>
              <div className="inline-row">
                {d.verified ? (
                  <span className="tag green">Terverifikasi</span>
                ) : hr ? (
                  <button
                    className="link"
                    onClick={() =>
                      save(
                        {
                          action: "verifyDoc",
                          id: d.id,
                          employee: d.employee,
                        },
                        "Dokumen terverifikasi",
                        () => {},
                      )
                    }
                  >
                    Verifikasi
                  </button>
                ) : (
                  <small>Menunggu</small>
                )}
                <IconBtn
                  icon={Eye}
                  title="Pratinjau"
                  onClick={() => {
                    void documentApiService
                      .openDocument(d.id, d.name, false)
                      .catch((e) =>
                        ctx.notice(toastMessageFor(e, "Gagal membuka berkas.")),
                      );
                  }}
                />
                <IconBtn
                  icon={Download}
                  title="Unduh"
                  onClick={() => {
                    void documentApiService
                      .openDocument(d.id, d.name, true)
                      .catch((e) =>
                        ctx.notice(
                          toastMessageFor(e, "Gagal mengunduh berkas."),
                        ),
                      );
                  }}
                />
                <IconBtn
                  icon={Trash2}
                  title="Hapus dokumen"
                  onClick={() =>
                    open("confirm", find(d.employee), {
                      item: d.name,
                      do: {
                        action: "deleteDoc",
                        employee: d.employee,
                        id: d.id,
                      },
                      back: p ? tab : undefined,
                    })
                  }
                />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <Empty icon={FolderOpen}>
          {q || (docType && !p)
            ? "Dokumen tidak ditemukan."
            : "Belum ada dokumen."}
          <small>PDF, JPG, PNG, atau WebP hingga 5 MB.</small>
        </Empty>
      )}
    </>
  );
}
