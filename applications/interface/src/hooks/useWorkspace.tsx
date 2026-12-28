import { useEffect, useRef, useState } from "react";
import { useNavigate, useLocation, useNavigationType } from "react-router-dom";
import { useSession } from "@/stores/session";
import {
  readPreferences,
  writePreferences,
  type Preferences,
} from "@/features/settings/preferences";
import { pages, blank } from "@/constants/workspace";
import { dateLabel, fullId, matches, byName } from "@/helpers/format";
import { Avatar } from "@/components/shared/controls";
import type {
  Employee,
  Workspace,
  Skill,
  Command,
  Result,
  RecordKey,
  DialogState,
} from "@/types/domain";
import { toastMessageFor } from "@/lib/error-messages";
import { ApiError } from "@/services/api";
import { workspaceApiService } from "@/services/workspace.service";
export function useWorkspace(data: Workspace) {
  const navigate = useNavigate();
  const location = useLocation();
  const page = location.pathname.slice(1) || "directory";
  const refresh = useSession((state) => state.refresh);
  const [prefs, setPrefs] = useState(() => readPreferences(data.me.id));
  const fmt = (value: string | null, withTime = false) =>
    dateLabel(value, withTime, prefs.date);
  const mobileButton = useRef<HTMLButtonElement>(null);
  const menuPanel = useRef<HTMLElement>(null);
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [toast, setToast] = useState("");
  const [nav, setNav] = useState(false),
    [mini, setMini] = useState(prefs.mini);
  const [menu, setMenu] = useState(""),
    [mod, setMod] = useState<DialogState | null>(null),
    [tab, setTab] = useState("Ringkasan"),
    [view, setView] = useState(prefs.view),
    [sort, setSort] = useState(prefs.sort);
  const [q, setQ] = useState(""),
    [filter, setFilter] = useState(blank),
    [pg, setPg] = useState(1),
    [per, setPer] = useState(prefs.per);
  const [state, setState] = useState("pending"),
    [team, setTeam] = useState(""),
    [org, setOrg] = useState(0),
    [level, setLevel] = useState(1),
    [checked, setChecked] = useState(false),
    [docType, setDocType] = useState(""),
    [skill, setSkill] = useState(""),
    [newPhoto, setNewPhoto] = useState(0);
  const searchRef = useRef<HTMLInputElement>(null),
    timer = useRef<number | undefined>(undefined);
  function resetPage() {
    setNav(false);
    setMenu("");
    setMod(null);
    setQ("");
    setPg(1);
    setFilter(blank);
    setOrg(0);
    setTeam("");
    setSkill("");
    setLevel(1);
    setChecked(false);
    setDocType("");
    setState("pending");
    window.scrollTo(0, 0);
  }
  function go(to: string) {
    resetPage();
    void navigate("/" + to);
  }
  const action = useNavigationType();
  useEffect(() => {
    if (action === "POP") resetPage();
  }, [location.key, action]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (
        (e.ctrlKey || e.metaKey) &&
        e.key === "k" &&
        !document.querySelector("dialog")
      ) {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };

    window.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("keydown", key);
    };
  }, []);
  useEffect(() => {
    document.title = pages[page] + " · M-Ployee";
  }, [page]);
  useEffect(() => {
    if (!nav) return;
    setMenu("");
    const query = window.matchMedia("(max-width: 1000px)");
    const closeDrawer = () => {
      setNav(false);
      mobileButton.current?.focus();
    };
    function handle(e: KeyboardEvent) {
      if (e.key === "Escape") closeDrawer();
      if (e.key === "Tab") {
        const buttons = [...menuPanel.current!.querySelectorAll("button")];
        if (e.shiftKey && document.activeElement === buttons[0]) {
          e.preventDefault();
          buttons.at(-1)?.focus();
        } else if (!e.shiftKey && document.activeElement === buttons.at(-1)) {
          e.preventDefault();
          buttons[0]?.focus();
        }
      }
    }
    menuPanel.current
      ?.querySelector<HTMLButtonElement>(".current, nav button")
      ?.focus({ preventScroll: true });
    query.addEventListener("change", closeDrawer);
    window.addEventListener("keydown", handle);
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
      query.removeEventListener("change", closeDrawer);
      window.removeEventListener("keydown", handle);
    };
  }, [nav]);
  function notice(t: string) {
    setToast(t);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setToast(""), 3100);
  }
  function open(
    type: string,
    p?: Employee | null,
    extra: Partial<DialogState> = {},
  ) {
    setNav(false);
    setMenu("");
    setError("");
    setMod({ type, id: p?.id, ...extra });
  }
  function profile(p: Employee | undefined, t = "Ringkasan") {
    if (!p) return;
    setTab(t);
    open("profile", p);
  }
  function close() {
    if (busy) return;
    setError("");
    if (mod?.back) profile(find(mod.id), mod.back);
    else setMod(null);
  }
  function toggle(key: string) {
    setMenu((prev) => (prev === key ? "" : key));
  }
  async function save(
    payload: Command | FormData,
    message?: string | null,
    after?: (d: Workspace, r: Result) => void,
  ) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const res = await workspaceApiService.execute(payload);
      const d = await refresh();
      if (message) notice(message);
      if (after) after(d, res);
      else {
        setMod(null);
        setMenu("");
      }
    } catch (e) {
      if (e instanceof ApiError && e.status === 401)
        useSession.getState().expire();
      const msg = toastMessageFor(e, "Gagal menyimpan perubahan.");
      if (mod) setError(msg);
      else notice(msg);
    } finally {
      setBusy(false);
    }
  }
  const { employees: all, me, requests, notifications } = data,
    admin = me.role === 1,
    hr = me.role <= 2;
  const active = all.filter((e) => e.active),
    find = (id?: number | null) => all.find((e) => e.id === id),
    my = find(me.employee)!,
    selected = find(mod?.id);
  function members<K extends RecordKey | "histories" | "users" | "docs">(
    k: K,
    id: number,
  ) {
    return data[k].filter((item) => item.employee === id) as Workspace[K];
  }
  const skillIndex = new Map<number, Skill[]>();
  for (const s of data.employee_skills) {
    if (!skillIndex.has(s.employee)) skillIndex.set(s.employee, []);
    skillIndex.get(s.employee)!.push(s);
  }
  const skills = (id: number) => skillIndex.get(id) || [];
  const pending = requests.filter((r) => r.status === "pending").length;
  const unread = notifications.filter((n) => !n.seen).length;
  const filterCount = (Object.keys(blank) as (keyof typeof blank)[]).filter(
    (k) => filter[k] !== blank[k],
  ).length;
  const options = (k: "departments" | "locations" | "jobs" | "skills") =>
    data[k].map((o) => o.name);
  const labels: Record<string, string> = {
    default: "Urutkan",
    az: "Nama A–Z",
    za: "Nama Z–A",
    new: "Terbaru",
    old: "Terlama",
  };
  const results = all.filter(
    (e) =>
      (filter.status === "Semua" ||
        !!e.active === (filter.status === "Aktif")) &&
      (["dept", "location", "kind"] as const).every(
        (k) => !filter[k] || e[k] === filter[k],
      ) &&
      (!filter.skill || skills(e.id).some((s) => s.name === filter.skill)) &&
      matches(
        q,
        e.name,
        e.job,
        e.email,
        e.dept,
        e.location,
        fullId(e.id),
        skills(e.id)
          .map((s) => s.name)
          .join(" "),
      ),
  );
  if (sort !== "default")
    results.sort(
      (a, b) =>
        (
          ({
            az: byName(a, b),
            za: byName(b, a),
            new: b.joined.localeCompare(a.joined),
            old: a.joined.localeCompare(b.joined),
          }) as Record<string, number>
        )[sort],
    );
  const pagesN = Math.max(1, Math.ceil(results.length / per)),
    currentPg = Math.min(pg, pagesN),
    start = (currentPg - 1) * per;
  const visible = results.slice(start, start + per);
  const setQuery = (v: string) => {
    setQ(v);
    setPg(1);
  };
  const prefView = (v: string) => {
    setView(v);
    const next = { ...prefs, view: v };
    setPrefs(next);
    if (!writePreferences(me.id, next))
      notice("Tampilan hanya berlaku selama sesi ini.");
  };
  function applyPrefs(next: Preferences) {
    if (!writePreferences(me.id, next)) return false;
    setPrefs(next);
    setMini(next.mini);
    setSort(next.sort);
    setPer(next.per);
    setView(next.view);
    setPg(1);

    notice("Pengaturan disimpan");
    return true;
  }
  async function copy(v: string) {
    try {
      await navigator.clipboard.writeText(v);
      notice("Disalin ke papan klip");
    } catch {
      prompt("Salin informasi berikut", v);
    }
    setMenu("");
  }
  function personLink(p: Employee | undefined, detail?: string) {
    return p ? (
      <button className="who" onClick={() => profile(p)}>
        <Avatar p={p} size={39} />
        <span>
          <b>{p.name}</b>
          <small>{detail || p.job}</small>
        </span>
      </button>
    ) : (
      <span>Karyawan diarsipkan</span>
    );
  }
  return {
    data,
    prefs,
    fmt,
    mobileButton,
    menuPanel,
    busy,
    error,
    setError,
    toast,
    page,
    nav,
    setNav,
    mini,
    setMini,
    menu,
    setMenu,
    mod,
    setMod,
    tab,
    setTab,
    view,
    sort,
    setSort,
    q,
    setQ,
    filter,
    setFilter,
    pg,
    setPg,
    per,
    setPer,
    state,
    setState,
    team,
    setTeam,
    org,
    setOrg,
    level,
    setLevel,
    checked,
    setChecked,
    docType,
    setDocType,
    skill,
    setSkill,
    newPhoto,
    setNewPhoto,
    searchRef,
    go,
    notice,
    open,
    profile,
    close,
    toggle,
    save,
    all,
    me,
    requests,
    notifications,
    admin,
    hr,
    active,
    find,
    my,
    selected,
    members,
    skills,
    pending,
    unread,
    filterCount,
    options,
    labels,
    results,
    pagesN,
    currentPg,
    start,
    visible,
    setQuery,
    prefView,
    applyPrefs,
    copy,
    personLink,
  };
}
export type WorkspaceContext = ReturnType<typeof useWorkspace>;
