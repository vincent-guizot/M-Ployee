import { Outlet } from "react-router-dom";
import { motion } from "framer-motion";
import { useSession } from "@/stores/session";
import { useWorkspace } from "@/hooks/useWorkspace";
import { EmployeeDialogs } from "@/features/profile/EmployeeDialogs";
import {
  PanelLeft,
  ChevronDown,
  Bell,
  X,
  CheckCheck,
  Settings2,
  CircleHelp,
  UserRound,
  LogOut,
  Shield,
  Menu,
} from "lucide-react";
import { groups, roleNames } from "@/constants/workspace";
import { cls } from "@/helpers/format";
import { Avatar, IconBtn, Empty, MenuPop } from "@/components/shared/controls";
import type { Workspace } from "@/types/domain";
export function WorkspaceShell({ data }: { data: Workspace }) {
  const ctx = useWorkspace(data);
  const {
    prefs,
    fmt,
    mobileButton,
    menuPanel,
    toast,
    page,
    nav,
    setNav,
    mini,
    setMini,
    menu,
    setMenu,
    mod,
    newPhoto,
    go,
    notice,
    profile,
    toggle,
    save,
    me,
    notifications,
    admin,
    hr,
    my,
    pending,
    unread,
  } = ctx;
  const allowed = (k: string) =>
    k === "access" ? admin : k === "audit" ? hr : true;
  return (
    <div className={cls("app", mini && "mini", nav && "showNav")}>
      {nav && (
        <button
          className="blocker"
          aria-label="Tutup menu"
          onClick={() => setNav(false)}
        />
      )}
      <aside id="sidebar" ref={menuPanel} aria-label="Navigasi aplikasi">
        <nav>
          {groups.map(([label, ...links]) => (
            <div key={label}>
              <h4>{label}</h4>
              {links
                .filter(([k]) => allowed(k))
                .map(([k, title, I]) => (
                  <button
                    title={title}
                    key={k}
                    onClick={() => go(k)}
                    className={page === k ? "current" : ""}
                  >
                    <I />
                    <span>{title}</span>
                    {prefs.pending && k === "approvals" && pending > 0 && (
                      <i>{pending}</i>
                    )}
                  </button>
                ))}
            </div>
          ))}
        </nav>
        <div className="low">
          <button
            className={page === "help" ? "current" : ""}
            onClick={() => go("help")}
            title="Pusat Bantuan"
          >
            <CircleHelp />
            <span>Pusat Bantuan</span>
          </button>
          <button
            className={page === "settings" ? "current" : ""}
            onClick={() => go("settings")}
            title="Pengaturan"
          >
            <Settings2 />
            <span>Pengaturan</span>
          </button>
        </div>
      </aside>
      <header>
        <div className="brandbar">
          <button
            ref={mobileButton}
            type="button"
            className="icon mobile"
            aria-controls="sidebar"
            aria-label={nav ? "Tutup navigasi" : "Buka menu"}
            aria-expanded={nav}
            onClick={() => setNav(!nav)}
          >
            {nav ? <X /> : <Menu />}
          </button>
          <button
            className="brand"
            onClick={() => go("directory")}
            aria-label="Mployee, direktori karyawan"
          >
            <img src="/favicon.svg" width="36" alt="" />
            <span>Mployee</span>
          </button>
          <IconBtn
            title={mini ? "Perluas menu" : "Ringkas menu"}
            aria-controls="sidebar"
            aria-expanded={!mini}
            className="desktop"
            icon={PanelLeft}
            onClick={() => setMini(!mini)}
          />
        </div>
        <div className="inline-row">
          <div className="rel">
            <IconBtn
              title="Notifikasi"
              aria-expanded={menu === "bell"}
              icon={Bell}
              onClick={() => toggle("bell")}
            />
            {prefs.unread && unread > 0 && <span className="dot" />}
            {menu === "bell" && (
              <MenuPop close={() => setMenu("")} align="right bells">
                <div className="between">
                  <b>Notifikasi</b>
                  {unread > 0 && (
                    <button
                      className="link"
                      onClick={() =>
                        save(
                          { action: "seen" },
                          "Notifikasi ditandai dibaca",
                          () => {},
                        )
                      }
                    >
                      <CheckCheck />
                      Baca semua
                    </button>
                  )}
                </div>
                {notifications.map((n) => (
                  <button
                    key={n.id}
                    className={n.seen ? "" : "fresh"}
                    onClick={() => {
                      if (!n.seen) save({ action: "seen" }, null, () => {});
                      go(n.target || "approvals");
                    }}
                  >
                    <span>
                      {n.message}
                      <small>{fmt(n.created, true)}</small>
                    </span>
                  </button>
                ))}
                {!notifications.length && <p>Tidak ada notifikasi.</p>}
              </MenuPop>
            )}
          </div>
          <i className="sep" />
          <div className="rel">
            <button
              className="account"
              aria-expanded={menu === "account"}
              aria-label={"Menu akun " + my.name}
              onClick={() => toggle("account")}
            >
              <Avatar p={{ ...my, rev: newPhoto }} size={39} />
              <span>
                <b>{my.name}</b>
                <small>{roleNames[me.role]}</small>
              </span>
              <ChevronDown />
            </button>
            {menu === "account" && (
              <MenuPop close={() => setMenu("")} align="right account-menu">
                <div className="account-info">
                  <Avatar p={{ ...my, rev: newPhoto }} size={46} />
                  <div>
                    <b>{my.name}</b>
                    <small>{my.email}</small>
                    <span className="tag orange">{roleNames[me.role]}</span>
                  </div>
                </div>
                <button onClick={() => profile(my)}>
                  <UserRound />
                  Profil Saya
                </button>
                <button onClick={() => go("settings")}>
                  <Settings2 />
                  Pengaturan
                </button>
                <button onClick={() => go("help")}>
                  <CircleHelp />
                  Pusat Bantuan
                </button>
                <button
                  className="logout"
                  onClick={() =>
                    useSession
                      .getState()
                      .signOut()
                      .catch(() => notice("Tidak dapat keluar. Coba lagi."))
                  }
                >
                  <LogOut />
                  Keluar
                </button>
              </MenuPop>
            )}
          </div>
        </div>
      </header>
      <div className="workspace" inert={nav}>
        <motion.main
          key={page}
          initial={{ opacity: 0.6 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.15 }}
          className={"screen-" + page}
        >
          {allowed(page) ? (
            <Outlet context={ctx} />
          ) : (
            <Empty icon={Shield}>Halaman ini hanya untuk administrator.</Empty>
          )}
        </motion.main>
      </div>
      {mod && (
        <EmployeeDialogs key={mod.type + "-" + mod.id} mod={mod} ctx={ctx} />
      )}
      {toast && !mod && (
        <div role="status" className="toast">
          {toast}
        </div>
      )}
    </div>
  );
}
