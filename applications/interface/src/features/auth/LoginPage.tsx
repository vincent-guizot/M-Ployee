import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail } from "lucide-react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { readPreferences } from "@/features/settings/preferences";
import { toastMessageFor } from "@/lib/error-messages";
import { authApiService } from "@/services/auth.service";
import { useSession } from "@/stores/session";
export function LoginPage() {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);
  const navigate = useNavigate();
  const refresh = useSession((s) => s.refresh);
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      const auth = await authApiService.login(
        String(form.get("email")),
        String(form.get("password")),
      );
      await refresh();
      const home = readPreferences(auth.user.id).home;
      void navigate(`/${home}`, { replace: true });
    } catch (err) {
      setError(toastMessageFor(err, "Tidak dapat masuk."));
      setBusy(false);
    }
  }
  return (
    <div className="sign-in min-h-dvh flex flex-col items-center justify-center p-4 sm:p-8">
      <motion.div
        className="w-full max-w-[430px]"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.24 }}
      >
        <div className="flex items-center justify-center gap-2 mb-7 text-2xl font-extrabold tracking-tight">
          <img width="38" alt="" src="/favicon.svg" />
          Mployee
        </div>
        <section
          className="bg-card rounded-3xl p-6 sm:p-9 shadow-xl shadow-black/5"
          aria-labelledby="login-heading"
        >
          <h1 id="login-heading" className="text-2xl font-bold tracking-tight">
            Selamat datang
          </h1>
          <p className="mt-2">Masuk untuk mengakses direktori karyawan.</p>
          <form onSubmit={submit} className="mt-7 flex flex-col gap-5">
            <label className="text-sm font-semibold">
              Email akun
              <span className="relative block mt-2">
                <Mail
                  className="absolute left-3 top-3.5 text-muted-foreground"
                  size={18}
                />
                <input
                  type="email"
                  name="email"
                  autoComplete="username"
                  placeholder="nama@perusahaan.com"
                  required
                  className="w-full pl-10 h-12 rounded-lg"
                />
              </span>
            </label>
            <div>
              <label htmlFor="password" className="text-sm font-semibold">
                Kata sandi
              </label>
              <div className="relative mt-2">
                <LockKeyhole
                  size={18}
                  className="absolute left-3 top-3.5 text-muted-foreground"
                />
                <input
                  id="password"
                  type={show ? "text" : "password"}
                  name="password"
                  className="w-full h-12 rounded-lg pl-10 pr-12"
                  autoComplete="current-password"
                  required
                  placeholder="Masukkan kata sandi"
                />
                <Button
                  variant="ghost"
                  type="button"
                  size="icon"
                  className="absolute right-1.5 top-1.5 text-muted-foreground"
                  aria-label={
                    show ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"
                  }
                  aria-pressed={show}
                  onClick={() => setShow(!show)}
                >
                  {show ? <EyeOff /> : <Eye />}
                </Button>
              </div>
            </div>
            {error && (
              <p role="alert" className="text-destructive">
                {error}
              </p>
            )}
            <Button
              type="submit"
              size="lg"
              className="h-12 mt-1 font-bold bg-brand-deep hover:bg-brand-deep/90"
              disabled={busy}
            >
              {busy ? "Memeriksa akun…" : "Masuk"}
              <ArrowRight />
            </Button>
          </form>
        </section>
        <p className="text-center mt-6 text-xs">
          Belum punya akses? Hubungi administrator HR.
        </p>
      </motion.div>
    </div>
  );
}
