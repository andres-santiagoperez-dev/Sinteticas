"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Building2,
  Eye,
  EyeOff,
  KeyRound,
  Layers,
  Lock,
  Mail,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { useGestionStore } from "@/context/gestion-store";
import { StaffUser } from "@/data/seed";

export default function LoginPage() {
  const router = useRouter();
  const { store, user, authReady, syncStatus, login, changeFirstPassword, logout } = useGestionStore();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [failedCount, setFailedCount] = useState(0);
  const [lockedUntilMs, setLockedUntilMs] = useState<number>(0);

  const [newPass, setNewPass] = useState("");
  const [confirmPass, setConfirmPass] = useState("");

  useEffect(() => {
    if (!authReady || !user) return;
    if (user.mustChangePassword) return;
    router.replace(user.role === "superadmin" ? "/plataforma" : "/panel");
  }, [authReady, router, user]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (Date.now() < lockedUntilMs) {
      setError("Demasiados intentos fallidos. Espera 30 segundos antes de volver a intentar.");
      return;
    }
    if (!email.trim() || !password) {
      setError("Ingresa tu correo y contraseña asignada.");
      return;
    }
    const res = login(email, password);
    if (!res.ok) {
      const nextFails = failedCount + 1;
      setFailedCount(nextFails);
      if (nextFails >= 3) {
        setLockedUntilMs(Date.now() + 30000);
        setFailedCount(0);
        setError("Bloqueo temporal (30 s) por 3 intentos fallidos (EMP-01).");
      } else {
        setError(res.error ?? "No pudimos validar tus credenciales.");
      }
      return;
    }
    setFailedCount(0);
    if (!res.mustChangePassword) {
      router.replace(res.role === "superadmin" ? "/plataforma" : "/panel");
    }
  };

  const handleFirstPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (newPass.trim().length < 6) {
      setError("La nueva clave debe tener al menos 6 caracteres.");
      return;
    }
    if (newPass !== confirmPass) {
      setError("Las claves no coinciden.");
      return;
    }
    await changeFirstPassword(newPass.trim());
    router.replace(user?.role === "superadmin" ? "/plataforma" : "/panel");
  };

  const quickFill = (account: StaffUser) => {
    setEmail(account.email);
    setPassword(account.password);
    setError(null);
  };

  const statusText =
    syncStatus === "live"
      ? "Sincronizado con tienda cliente (:3000)"
      : syncStatus === "syncing"
        ? "Conectando con almacén compartido..."
        : "Modo local sin conexión";

  if (authReady && user?.mustChangePassword) {
    return (
      <main className="min-h-dvh bg-[#0b0d10] text-[#f4f4f6] flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-[#101318] border border-white/10 rounded-xl p-6 sm:p-8 space-y-5">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-lg bg-amber-500/15 border border-amber-500/35 flex items-center justify-center text-amber-300">
              <KeyRound className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-display text-xl font-bold text-white">Cambio obligatorio de clave</h1>
              <p className="text-xs text-[#a1a6b0]">Primer ingreso de {user.name} (EMP-01)</p>
            </div>
          </div>

          <form onSubmit={(e) => void handleFirstPasswordSubmit(e)} className="space-y-4">
            <div>
              <label className="block text-xs text-[#a1a6b0] mb-1">Nueva contraseña personal</label>
              <input
                type="password"
                value={newPass}
                onChange={(e) => setNewPass(e.target.value)}
                placeholder="Mínimo 6 caracteres"
                className="w-full h-10 px-3 rounded-lg bg-[#14181f] border border-white/10 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-[#a1a6b0] mb-1">Confirmar contraseña</label>
              <input
                type="password"
                value={confirmPass}
                onChange={(e) => setConfirmPass(e.target.value)}
                className="w-full h-10 px-3 rounded-lg bg-[#14181f] border border-white/10 text-sm text-white"
              />
            </div>
            {error && (
              <p className="text-xs text-rose-300 bg-rose-500/10 border border-rose-500/30 rounded-lg p-2.5">
                {error}
              </p>
            )}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={logout}
                className="h-10 px-4 rounded-lg bg-[#14181f] border border-white/10 text-xs text-[#a1a6b0] cursor-pointer"
              >
                Salir
              </button>
              <button
                type="submit"
                className="flex-1 h-10 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#07110d] font-semibold text-sm cursor-pointer"
              >
                Guardar y entrar
              </button>
            </div>
          </form>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-dvh bg-[#0b0d10] text-[#f4f4f6] flex flex-col justify-between p-4 sm:p-8">
      <header className="max-w-5xl w-full mx-auto flex items-center justify-between gap-4 py-2">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-lg bg-emerald-500/15 border border-emerald-500/35 flex items-center justify-center text-emerald-400">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <span className="text-sm font-semibold tracking-tight text-white block">
              CanchaViva Gestión
            </span>
            <span className="text-xs text-[#727883] block">
              Mostrador, gerencia multi-sede y plataforma SaaS
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span className="hidden sm:inline-flex items-center gap-2 text-xs text-[#a1a6b0] px-2.5 py-1 rounded-md bg-[#14181f] border border-white/8">
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                syncStatus === "live" ? "bg-emerald-400" : "bg-amber-400"
              }`}
            />
            {statusText}
          </span>
          <a
            href="http://localhost:3000"
            target="_blank"
            rel="noreferrer"
            className="text-xs font-medium text-[#a1a6b0] hover:text-white px-3 py-1.5 rounded-lg bg-[#14181f] border border-white/10 portal-press"
          >
            Abrir app de clientes
          </a>
        </div>
      </header>

      <section className="max-w-5xl w-full mx-auto my-auto py-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-6 bg-[#101318] border border-white/10 rounded-xl p-6 sm:p-8">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Iniciar sesión
          </h1>
          <p className="mt-2 text-sm text-[#a1a6b0] leading-relaxed">
            Acceso por rol en la versión v2: Empleado (mostrador), Administrador (gerencia y auditoría) o Superadmin (plataforma).
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="login-email" className="block text-xs font-medium text-[#a1a6b0] mb-1.5">
                Correo corporativo
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#727883] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="nombre@canchaviva.co"
                  className="w-full h-11 pl-10 pr-3.5 rounded-lg bg-[#14181f] border border-white/10 text-sm text-white placeholder:text-[#727883] focus:border-emerald-500/60"
                />
              </div>
            </div>

            <div>
              <label htmlFor="login-password" className="block text-xs font-medium text-[#a1a6b0] mb-1.5">
                Contraseña
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#727883] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="Tu clave de acceso"
                  className="w-full h-11 pl-10 pr-10 rounded-lg bg-[#14181f] border border-white/10 text-sm text-white placeholder:text-[#727883] focus:border-emerald-500/60"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-[#727883] hover:text-white rounded-md"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-lg bg-rose-500/10 border border-rose-500/30 px-3.5 py-2.5 text-xs text-rose-200"
              >
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-400 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              className="w-full h-11 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#07110d] font-semibold text-sm portal-press cursor-pointer"
            >
              Entrar al portal
            </button>
          </form>
        </div>

        <div className="lg:col-span-6 space-y-4">
          <div className="bg-[#101318] border border-white/10 rounded-xl p-6">
            <div className="mb-4">
              <h2 className="text-base font-semibold text-white">Cuentas de prueba del prototipo</h2>
              <p className="text-xs text-[#a1a6b0] mt-0.5">
                Haz clic para rellenar y probar Empleado, Administrador o Superadmin (/plataforma).
              </p>
            </div>

            <div className="space-y-2.5 max-h-[380px] overflow-y-auto portal-scroll pr-1">
              {store.employees.map((acc) => {
                const venueNames = acc.venueIds
                  .map((id) => store.venues[id]?.complex)
                  .filter(Boolean);
                const isAdmin = acc.role === "admin";
                const isSuper = acc.role === "superadmin";
                const singleVenue = venueNames[0];

                return (
                  <button
                    key={acc.id}
                    type="button"
                    onClick={() => quickFill(acc)}
                    className={`w-full text-left p-3.5 rounded-lg border portal-press cursor-pointer transition-colors ${
                      email.toLowerCase() === acc.email.toLowerCase()
                        ? "bg-emerald-500/10 border-emerald-500/45"
                        : "bg-[#14181f] border-white/8 hover:border-white/20"
                    }`}
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <div
                        className={`h-8 w-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                          isSuper
                            ? "bg-amber-500/15 text-amber-300"
                            : isAdmin
                              ? "bg-emerald-500/15 text-emerald-400"
                              : "bg-sky-500/15 text-sky-300"
                        }`}
                      >
                        {isSuper ? (
                          <Layers className="w-4 h-4" />
                        ) : isAdmin ? (
                          <Building2 className="w-4 h-4" />
                        ) : (
                          <UserCheck className="w-4 h-4" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-semibold text-white">{acc.name}</span>
                          <span
                            className={`text-[11px] font-medium px-2 py-0.5 rounded ${
                              isSuper
                                ? "bg-amber-500/15 text-amber-300"
                                : isAdmin
                                  ? "bg-emerald-500/15 text-emerald-300"
                                  : "bg-white/8 text-[#a1a6b0]"
                            }`}
                          >
                            {isSuper ? "Superadmin" : isAdmin ? "Administrador" : "Empleado"}
                          </span>
                          {!acc.active && (
                            <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-rose-500/15 text-rose-300">
                              Suspendido
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#a1a6b0] mt-0.5 font-code truncate">
                          {acc.email} · clave: {acc.password}
                        </p>
                        <p className="text-xs text-[#727883] mt-1">
                          {isSuper
                            ? "Gestión SaaS (/plataforma): clientes, sedes, planes 2D/3D y demos"
                            : isAdmin
                              ? `Multi-sede (${venueNames.length} sedes) · Gerencia, auditoría y devoluciones`
                              : singleVenue
                                ? `${singleVenue.name} (${singleVenue.city}) · ${
                                    singleVenue.plan === "pro_3d" ? "Plan Pro 3D" : "Plan Básico 2D"
                                  }`
                                : acc.shiftLabel}
                        </p>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      <footer className="max-w-5xl w-full mx-auto py-3 text-xs text-[#727883] flex flex-wrap items-center justify-between gap-2 border-t border-white/8">
        <span>Prototipo v2 (.prototype-state.json) · Reglas RN-01..RN-25</span>
        <span className="font-mono-num">Gestión :3001 · Reservas :3000</span>
      </footer>
    </main>
  );
}
