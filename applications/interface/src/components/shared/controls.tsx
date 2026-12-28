import { useEffect, useRef, useLayoutEffect, useState } from "react";
import { ChevronDown, X, Search, type LucideIcon } from "lucide-react";
import { deptColors } from "@/constants/workspace";
import { cls } from "@/helpers/format";
import type { Employee } from "@/types/domain";
import { documentApiService } from "@/services/document.service";
export function Avatar({ p, size = 42 }: { p: Employee; size?: number }) {
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const hasPhoto = Boolean(p?.photo);
  const empId = p?.id ?? 0;
  const rev = p?.rev || 0;

  useEffect(() => {
    if (!hasPhoto || !empId) {
      setPhotoUrl(null);
      return;
    }
    let active = true;
    void documentApiService
      .fetchPhotoObjectUrl(empId, rev)
      .then((objectUrl) => {
        if (active) setPhotoUrl(objectUrl);
      })
      .catch(() => {
        if (active) setPhotoUrl(null);
      });
    return () => {
      active = false;
    };
  }, [hasPhoto, empId, rev]);

  if (!p) return null;
  const idx = p.avatar,
    url = hasPhoto ? photoUrl : null;
  return (
    <span
      className="avatar"
      role="img"
      aria-label={"Foto " + p.name}
      style={{
        width: size,
        height: size,
        fontSize: size * 0.31,
        backgroundImage: url
          ? "url(" + url + ")"
          : idx != null
            ? "url(/team.png)"
            : undefined,
        backgroundSize: url ? "cover" : "400% 400%",
        backgroundPosition:
          url || idx == null
            ? "center"
            : ((idx % 4) * 100) / 3 +
              "% " +
              (Math.floor(idx / 4) * 100) / 3 +
              "%",
      }}
    >
      {idx == null && !url
        ? p.name
            .split(" ")
            .slice(0, 2)
            .map((i) => i[0])
            .join("")
        : null}
    </span>
  );
}
export function Tag({ p }: { p: Employee }) {
  return (
    <span
      className={"tag " + (p.active ? deptColors[p.dept] || "slate" : "slate")}
    >
      {p.active ? p.dept : "Arsip"}
    </span>
  );
}
export function IconBtn({
  icon: I,
  title,
  className = "",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  icon: LucideIcon;
  title: string;
}) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      className={"icon " + className}
      {...props}
    >
      <I />
    </button>
  );
}
export function Select({
  values,
  placeholder,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement> & {
  values: (string | { name: string; id: number })[];
  placeholder?: string | null;
}) {
  return (
    <div className="select">
      <select {...props}>
        {placeholder && <option value="">{placeholder}</option>}
        {values.map((x) => (
          <option
            key={typeof x === "string" ? x : x.id}
            value={typeof x === "string" ? x : x.id}
          >
            {typeof x === "string" ? x : x.name}
          </option>
        ))}
      </select>
      <ChevronDown />
    </div>
  );
}
export function Field({
  label,
  wide = false,
  children,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  wide?: boolean;
}) {
  return (
    <label className={wide ? "wide" : ""}>
      <span>{label}</span>
      {children || <input {...props} />}
    </label>
  );
}
export function SearchBox({
  value,
  onChange,
  placeholder,
  inputRef,
  kbd,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  inputRef?: React.Ref<HTMLInputElement>;
  kbd?: boolean;
}) {
  return (
    <div className="search">
      <Search />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        ref={inputRef}
        placeholder={placeholder}
        aria-label={placeholder}
      />
      {kbd && !value && <kbd>⌘ K</kbd>}
    </div>
  );
}
export function Empty({
  children,
  icon: I = Search,
}: {
  children: React.ReactNode;
  icon?: LucideIcon;
}) {
  return (
    <div className="empty">
      <I />
      {children}
    </div>
  );
}
export function Popup({
  close,
  children,
  title,
  wide = false,
  sub,
  extra,
}: {
  close: () => void;
  children: React.ReactNode;
  title: string;
  wide?: boolean;
  sub?: React.ReactNode;
  extra?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      el.close();
      document.body.style.overflow = "";
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className={cls(wide && "large", extra)}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="inside">
        <div className="modalhead">
          <div>
            <h2>{title}</h2>
            {sub && <p>{sub}</p>}
          </div>
          <IconBtn icon={X} title="Tutup" onClick={close} />
        </div>
        {children}
      </div>
    </dialog>
  );
}
export function MenuPop({
  children,
  align = "right",
  close,
  floating = false,
}: {
  children: React.ReactNode;
  align?: string;
  close: () => void;
  floating?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (!floating) return;
    const popup = ref.current!;
    const trigger = popup.previousElementSibling!;
    const adjust = () => {
      const rect = trigger.getBoundingClientRect();
      const limit = window.innerWidth - popup.offsetWidth - 12;
      const under = window.innerHeight - rect.bottom - 12;
      const above = rect.top - 12;
      const up = under < popup.scrollHeight + 6 && above > under;
      popup.style.maxHeight = Math.max(100, (up ? above : under) - 6) + "px";
      popup.style.left =
        Math.max(12, Math.min(limit, rect.right - popup.offsetWidth)) + "px";
      popup.style.top =
        (up ? rect.top - popup.offsetHeight - 6 : rect.bottom + 6) + "px";
    };
    adjust();
    window.addEventListener("resize", adjust);
    window.addEventListener("scroll", adjust, true);
    return () => {
      window.removeEventListener("resize", adjust);
      window.removeEventListener("scroll", adjust, true);
    };
  }, [floating]);
  useEffect(() => {
    function click(e: PointerEvent) {
      if (!ref.current?.parentElement?.contains(e.target as Node)) close();
    }
    function key(e: KeyboardEvent) {
      if (e.key === "Escape") {
        (ref.current?.previousElementSibling as HTMLElement | null)?.focus();
        close();
      }
    }
    document.addEventListener("pointerdown", click);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", click);
      document.removeEventListener("keydown", key);
    };
  }, []);
  return (
    <div
      className={cls("pop", align, floating && "anchored")}
      ref={ref}
      onBlur={(e) => {
        if (
          e.relatedTarget &&
          !e.currentTarget.parentElement?.contains(e.relatedTarget)
        )
          close();
      }}
    >
      {children}
    </div>
  );
}
export function Stat({
  icon: I,
  title,
  value,
  shade = "orange",
}: {
  icon: LucideIcon;
  title: string;
  value: React.ReactNode;
  shade?: string;
}) {
  return (
    <article className="stat">
      <span className={"swatch " + shade}>
        <I />
      </span>
      <div>
        <p>{title}</p>
        <b>{value}</b>
      </div>
    </article>
  );
}
export function Heading({
  title,
  children,
  count,
}: {
  title: string;
  children?: React.ReactNode;
  count?: number;
}) {
  return (
    <div className="heading">
      <div className="inline-row">
        <h1>{title}</h1>
        {count != null && <span className="count">{count}</span>}
      </div>
      <div className="actions">{children}</div>
    </div>
  );
}
