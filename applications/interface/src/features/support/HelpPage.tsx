import { useState } from "react";
import {
  Network,
  ClipboardCheck,
  ShieldCheck,
  ChevronDown,
  Bell,
  Download,
  Search,
  SlidersHorizontal,
  BriefcaseBusiness,
  Settings2,
  UserRound,
  Archive,
  BadgeCheck,
  GraduationCap,
  Printer,
  Camera,
  type LucideIcon,
  CalendarDays,
  FileUp,
  FolderLock,
  PencilLine,
} from "lucide-react";

const topics: [string, [LucideIcon, string, string, string?][]][] = [
  [
    "Direktori",
    [
      [
        Search,
        "Bagaimana cara mencari rekan kerja?",
        "Di Direktori Karyawan, ketik nama, email, jabatan, atau ID karyawan. Anda juga bisa mencari keahlian seperti React. Tekan Ctrl + K atau ⌘ + K untuk langsung menuju kolom pencarian.",
        "directory",
      ],
      [
        SlidersHorizontal,
        "Bagaimana cara memfilter dan mengurutkan karyawan?",
        "Pilih Filter, tentukan departemen, lokasi, jenis pekerjaan, atau kompetensi, lalu pilih Terapkan. Gunakan Urutkan untuk mengatur nama atau tanggal bergabung. Hapus filter untuk menampilkan kembali seluruh hasil.",
        "directory",
      ],
      [
        Download,
        "Bagaimana cara mengekspor direktori ke CSV?",
        "Cari atau filter karyawan terlebih dahulu, lalu pilih Ekspor. File CSV memuat semua hasil yang cocok, termasuk yang berada di halaman lain. Pastikan hanya pihak yang berwenang menerima file tersebut.",
        "directory",
      ],
      [
        Archive,
        "Di mana saya bisa menemukan profil yang diarsipkan?",
        "HR Admin dan Super Admin dapat memilih Filter, lalu mengubah Status profil menjadi Arsip. Buka menu tiga titik pada kartu dan pilih Aktifkan untuk mengembalikan profil. Akses akun perlu diaktifkan secara terpisah.",
        "directory",
      ],
      [
        Network,
        "Bagaimana cara melihat atasan dan anggota tim?",
        "Buka Struktur Organisasi. Pilih jumlah anggota di kartu atasan untuk melihat bawahannya. Gunakan nama pada jalur organisasi untuk naik satu tingkat atau pilih Tingkat teratas untuk kembali ke awal.",
        "org",
      ],
    ],
  ],
  [
    "Profil & karier",
    [
      [
        UserRound,
        "Di mana saya bisa melihat profil lengkap?",
        "Buka menu akun di kanan atas dan pilih Profil Saya. Di direktori, pilih nama atau foto rekan kerja untuk melihat profil profesionalnya.",
        "profile",
      ],
      [
        Camera,
        "Bagaimana cara mengganti foto profil?",
        "Di Profil Saya, pilih ikon kamera pada foto. Gunakan berkas JPG, PNG, atau WebP berukuran maksimal 5 MB. Foto baru langsung ditampilkan di direktori.",
        "profile",
      ],
      [
        PencilLine,
        "Bagaimana cara memperbarui nomor telepon atau bio?",
        "Pilih Ajukan perubahan di Profil Saya. Periksa informasi baru, lalu pilih Kirim Pengajuan. Perubahan akan muncul setelah disetujui. Selesaikan pengajuan yang masih menunggu sebelum mengirim pengajuan berikutnya.",
        "profile",
      ],
      [
        BriefcaseBusiness,
        "Apa perbedaan riwayat karier dan pengalaman kerja?",
        "Tab Karier mencatat perubahan penempatan di perusahaan saat ini. Bagian Pengalaman kerja digunakan untuk riwayat pekerjaan sebelumnya. Perubahan jabatan internal dicatat oleh HR.",
        "profile",
      ],
      [
        GraduationCap,
        "Bagaimana cara menambahkan pendidikan dan sertifikasi?",
        "Buka tab Kualifikasi di Profil Saya. Pilih Tambah di bagian yang sesuai, isi institusi atau penerbit dan periode, kemudian pilih Simpan.",
        "profile",
      ],
      [
        Printer,
        "Bagaimana cara menyimpan profil sebagai PDF?",
        "Buka profil dan pilih ikon printer. Pilih Simpan sebagai PDF di dialog cetak jika tersedia. Periksa pratinjau sebelum menyimpan atau membagikannya.",
        "profile",
      ],
    ],
  ],
  [
    "Kompetensi & dokumen",
    [
      [
        BadgeCheck,
        "Apa arti level dan tanda verifikasi kompetensi?",
        "Level 1 berarti pemula dan level 5 berarti ahli. Tanda centang menunjukkan keahlian yang sudah diverifikasi oleh atasan langsung atau admin. Gunakan Hanya terverifikasi untuk melihat kompetensi yang telah diperiksa.",
        "talent",
      ],
      [
        FileUp,
        "Bagaimana cara mengunggah dokumen?",
        "Pilih Unggah Dokumen, pilih kategori, lalu tentukan tanggal berlaku jika diperlukan. Pilih berkas PDF, JPG, PNG, atau WebP hingga 5 MB dan tekan Unggah.",
        "docs",
      ],
      [
        FolderLock,
        "Siapa yang bisa melihat dokumen pribadi?",
        "Dokumen pribadi, alamat, tanggungan, dan kontak darurat hanya dapat dilihat oleh pemilik profil, HR Admin, dan Super Admin. Fitur ini terpisah dari informasi profesional di direktori.",
        "docs",
      ],
      [
        CalendarDays,
        "Bagaimana cara memeriksa masa berlaku dokumen?",
        "Bagian Masa berlaku dokumen di Dasbor menampilkan dokumen dan sertifikasi yang sudah kedaluwarsa atau akan kedaluwarsa dalam 90 hari. Isi tanggal berlaku agar berkas tercatat di sana.",
        "dashboard",
      ],
    ],
  ],
  [
    "Akun & akses",
    [
      [
        ClipboardCheck,
        "Di mana saya bisa mengecek status pengajuan?",
        "Pilih Persetujuan, lalu buka tab Menunggu, Disetujui, atau Ditolak. Pilih Lihat detail untuk membaca catatan peninjau. Jika ditolak, perbaiki data dan ajukan kembali.",
        "approvals",
      ],
      [
        ShieldCheck,
        "Mengapa beberapa menu tidak terlihat?",
        "Menu mengikuti peran akun. Super Admin mengatur hak akses, sedangkan HR Admin dan Super Admin dapat meninjau pengajuan. Jika peran tidak sesuai, hubungi administrator perusahaan.",
      ],
      [
        Bell,
        "Bagaimana cara menandai notifikasi sebagai dibaca?",
        "Pilih ikon lonceng di bagian atas, lalu Baca semua. Anda juga dapat menyembunyikan titik notifikasi di Pengaturan tanpa menghapus pesan.",
        "settings",
      ],
      [
        Settings2,
        "Di mana preferensi tampilan disimpan?",
        "Pilihan tampilan disimpan untuk akun ini di browser yang sedang digunakan. Gunakan Kembalikan bawaan di Pengaturan jika ingin memulai dari preferensi awal.",
        "settings",
      ],
    ],
  ],
];
export function HelpPage({
  navigate,
  profile,
  pages,
  searchRef,
}: {
  navigate: (page: string) => void;
  profile: () => void;
  pages: Record<string, string>;
  searchRef: React.Ref<HTMLInputElement>;
}) {
  const [query, setQuery] = useState("");
  const [topic, setTopic] = useState("Semua");
  const [opened, setOpened] = useState("");
  const words = query.trim().toLocaleLowerCase("id").split(/\s+/);
  const matches = topics
    .filter(([name]) => topic === "Semua" || name === topic)
    .flatMap(([name, items]) =>
      items.filter(([, question, answer]) =>
        words.every((w) =>
          (name + " " + question + " " + answer)
            .toLocaleLowerCase("id")
            .includes(w),
        ),
      ),
    );
  return (
    <>
      <div className="heading">
        <h1>Pusat Bantuan</h1>
      </div>
      <div className="help-layout">
        <div className="help-topics">
          <div className="search">
            <Search />
            <input
              ref={searchRef}
              type="search"
              placeholder="Cari topik bantuan..."
              aria-label="Cari topik bantuan"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setOpened("");
                setTopic("Semua");
              }}
            />
          </div>
          <div
            className="help-filters"
            role="group"
            aria-label="Kategori bantuan"
          >
            {["Semua", ...topics.map((t) => t[0])].map((t) => (
              <button
                key={t}
                aria-pressed={topic === t}
                onClick={() => {
                  setTopic(t);
                  setOpened("");
                }}
              >
                {t}
              </button>
            ))}
          </div>
        </div>
        <section
          aria-label="Pertanyaan yang sering diajukan"
          className="panel faq"
        >
          <div className="faq-title">
            <h2>
              {query.trim()
                ? "Hasil pencarian"
                : topic === "Semua"
                  ? "Pertanyaan umum"
                  : topic}
            </h2>
            <small aria-live="polite">{matches.length} pertanyaan</small>
          </div>
          {matches.map(([Icon, question, answer, to]) => {
            const expanded = opened === question;
            const id = "answer-" + question.replace(/[^a-z0-9]/gi, "-");
            return (
              <div key={question} className="question">
                <button
                  aria-controls={id}
                  aria-expanded={expanded}
                  onClick={() => setOpened(expanded ? "" : question)}
                >
                  <span>
                    <Icon />
                  </span>
                  {question}
                  <ChevronDown />
                </button>
                <div className="answer" id={id} hidden={!expanded}>
                  <p>{answer}</p>
                  {to && (
                    <button
                      className="link"
                      onClick={to === "profile" ? profile : () => navigate(to)}
                    >
                      Buka {to === "profile" ? "Profil Saya" : pages[to]}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
          {!matches.length && (
            <div className="empty">
              <Search />
              <b>Topik tidak ditemukan</b>
              <button
                className="link"
                onClick={() => {
                  setQuery("");
                  setTopic("Semua");
                }}
              >
                Tampilkan semua pertanyaan
              </button>
            </div>
          )}
        </section>
      </div>
    </>
  );
}
