"use client";

import React, { useMemo, useState } from "react";
import {
  Activity,
  Building2,
  Eye,
  FileText,
  Layers,
  PlusCircle,
  RotateCcw,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import {
  DEFAULT_TODAY_ID,
  SubscriptionStatus,
  TenantClient,
  VenueOperationalState,
  VenuePlan,
} from "@/data/seed";
import { useGestionStore } from "@/context/gestion-store";
import { PortalNavItem, PortalShell } from "@/components/PortalShell";
import { formatCOP } from "@/lib/utils";

type PlatformTab = "metricas" | "clientes" | "soporte";

export function PlatformWorkspace() {
  const {
    store,
    user,
    superadminUpsertClient,
    superadminToggleClient,
    superadminCreateVenue,
    superadminUpdateSubscription,
    superadminLogSupportAccess,
    superadminUpdatePrivacy,
    superadminResetDemoClient,
  } = useGestionStore();

  const [activeTab, setActiveTab] = useState<PlatformTab>("clientes");

  // Alta de cliente + primer admin (SUP-02)
  const [cliName, setCliName] = useState("");
  const [cliNit, setCliNit] = useState("");
  const [cliEmail, setCliEmail] = useState("");
  const [adminName, setAdminName] = useState("");
  const [adminPass, setAdminPass] = useState("temporal123");
  const [cliIsDemo, setCliIsDemo] = useState(false);

  // Nueva sede (SUP-03)
  const [newVenueClientId, setNewVenueClientId] = useState("cli-demo-grupo");
  const [newVenueName, setNewVenueName] = useState("");
  const [newVenueCity, setNewVenueCity] = useState("");
  const [newVenuePlan, setNewVenuePlan] = useState<VenuePlan>("basico_2d");

  // Soporte solo lectura auditado (SUP-05)
  const [supportVenueId, setSupportVenueId] = useState("monaco-club");
  const [supportReason, setSupportReason] = useState("Validación de disponibilidad reportada por soporte");
  const [supportInspectedVenueId, setSupportInspectedVenueId] = useState<string | null>(null);

  // Privacidad (SUP-07)
  const [privacyVerInput, setPrivacyVerInput] = useState(store.privacyVersion);

  const allVenues = useMemo(() => Object.values(store.venues), [store.venues]);
  const allClients = useMemo(() => Object.values(store.clients), [store.clients]);

  const mrrTotal = useMemo(
    () =>
      allVenues
        .filter((v) => v.complex.subscriptionStatus === "activa" && store.clients[v.complex.clientId]?.active)
        .reduce((sum, v) => sum + v.complex.monthlyFeeCOP, 0),
    [allVenues, store.clients]
  );

  const upgradeRequestsCount = useMemo(
    () => allVenues.filter((v) => v.complex.upgradeRequested).length,
    [allVenues]
  );

  const surfaceStats = useMemo(() => {
    let web2d = 0;
    let web3d = 0;
    allVenues.forEach((v) => {
      v.reservations.forEach((r) => {
        if (r.uiSurface === "3d") web3d += 1;
        else web2d += 1;
      });
    });
    return { web2d, web3d };
  }, [allVenues]);

  const handleCreateClient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cliName.trim() || !cliNit.trim() || !cliEmail.trim()) return;
    const clientId = `cli-${Date.now().toString().slice(-5)}`;
    const client: TenantClient = {
      id: clientId,
      name: cliName.trim(),
      nit: cliNit.trim(),
      contactEmail: cliEmail.trim().toLowerCase(),
      active: true,
      isDemo: cliIsDemo,
      createdAt: new Date().toISOString(),
    };
    const adminUser = {
      id: `usr-adm-${Date.now().toString().slice(-5)}`,
      name: adminName.trim() || `Admin ${cliName.trim()}`,
      email: cliEmail.trim().toLowerCase(),
      password: adminPass.trim() || "temporal123",
      role: "admin" as const,
      clientId,
      venueIds: [],
      active: true,
      mustChangePassword: true,
      shiftLabel: `Gerencia · ${cliName.trim()}`,
    };
    await superadminUpsertClient(client, adminUser);
    setCliName("");
    setCliNit("");
    setCliEmail("");
    setAdminName("");
  };

  const handleCreateVenue = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newVenueName.trim() || !newVenueCity.trim()) return;
    const slug = newVenueName
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    const venueId = `${slug}-${Date.now().toString().slice(-4)}`;
    const baseVenue: VenueOperationalState = {
      complex: {
        id: venueId,
        clientId: newVenueClientId,
        name: newVenueName.trim(),
        city: newVenueCity.trim(),
        citySlug: newVenueCity.trim().toLowerCase().replace(/\s+/g, "-"),
        department: "Colombia",
        address: `Sede Principal · ${newVenueCity.trim()}`,
        whatsapp: "573000000000",
        openHour: 6,
        closeHour: 23,
        depositPercent: 30,
        wompiPayer: "complex",
        plan: newVenuePlan,
        subscriptionStatus: "activa",
        monthlyFeeCOP: newVenuePlan === "pro_3d" ? 249000 : 149000,
        cancelWindowHours: 24,
        graceMinutesNoShow: 15,
        creditValidityDays: 30,
        cashDiffThreshold: 10000,
      },
      tagline: "Fútbol 5 y 7",
      sportsSummary: ["Fútbol 5", "Fútbol 7"],
      courts: [
        {
          id: `${venueId}-c1`,
          name: "Cancha 1 · Principal",
          shortName: "C1 · Fút 5",
          sport: "futbol5",
          covered: false,
          dimensionsLabel: "25 × 15 m",
          surfaceLabel: "Grama sintética FIFA",
          valleyPrice: 85000,
          peakPrice: 115000,
          active: true,
          x: 240,
          y: 130,
          w: 440,
          h: 260,
          rotation: 0,
          features: ["Iluminación LED"],
        },
      ],
      zones: [
        { id: `${venueId}-rec`, label: "Recepción", sublabel: "Check-in", x: 40, y: 130, w: 160, h: 120, kind: "reception" },
      ],
      reservations: [],
      blocks: [],
      hourInquiries: { 18: 4, 19: 8, 20: 6 },
    };
    await superadminCreateVenue(baseVenue);
    setNewVenueName("");
    setNewVenueCity("");
  };

  const navItems: PortalNavItem[] = [
    { id: "clientes", label: "Clientes, Sedes y Planes", icon: Building2, badge: upgradeRequestsCount },
    { id: "metricas", label: "Métricas SaaS", icon: Activity },
    { id: "soporte", label: "Soporte, Privacidad y Demo", icon: ShieldCheck },
  ];

  const inspectedVenue = supportInspectedVenueId ? store.venues[supportInspectedVenueId] : null;

  return (
    <PortalShell
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={(id) => setActiveTab(id as PlatformTab)}
      hideVenueControls
      title="Portal Plataforma · Superadmin SaaS"
      subtitle={`Vendedor: ${user?.name ?? ""} · Gestión de clientes, planes 2D/Pro 3D y soporte auditado`}
    >
      {activeTab === "metricas" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-xl bg-[#101318] border border-white/10 p-5">
              <span className="text-xs text-[#a1a6b0] block">MRR mensual SaaS (SUP-06)</span>
              <span className="text-2xl font-bold font-mono-num text-emerald-400 mt-1.5 block">
                {formatCOP(mrrTotal)}
              </span>
              <span className="text-xs text-[#727883] mt-1 block">
                {allVenues.filter((v) => v.complex.subscriptionStatus === "activa").length} sedes activas
              </span>
            </div>

            <div className="rounded-xl bg-[#101318] border border-white/10 p-5">
              <span className="text-xs text-[#a1a6b0] block">Solicitudes de Pro 3D</span>
              <span className="text-2xl font-bold font-mono-num text-amber-300 mt-1.5 block">
                {upgradeRequestsCount}
              </span>
              <span className="text-xs text-[#727883] mt-1 block">Pendientes de activar tras cobro</span>
            </div>

            <div className="rounded-xl bg-[#101318] border border-white/10 p-5">
              <span className="text-xs text-[#a1a6b0] block">Conversión 2D vs 3D</span>
              <span className="text-2xl font-bold font-mono-num text-white mt-1.5 block">
                {surfaceStats.web2d} / {surfaceStats.web3d}
              </span>
              <span className="text-xs text-[#727883] mt-1 block">Reservas originadas en 2D vs 3D</span>
            </div>

            <div className="rounded-xl bg-[#101318] border border-white/10 p-5">
              <span className="text-xs text-[#a1a6b0] block">Clientes SaaS registrados</span>
              <span className="text-2xl font-bold font-mono-num text-white mt-1.5 block">
                {allClients.length}
              </span>
              <span className="text-xs text-[#727883] mt-1 block">
                {allClients.filter((c) => c.isDemo).length} demo ·{" "}
                {allClients.filter((c) => !c.isDemo).length} reales
              </span>
            </div>
          </div>

          <div className="rounded-xl bg-[#101318] border border-white/10 p-5">
            <h2 className="text-base font-semibold text-white mb-3">
              Sedes y estado de facturación SaaS (SUP-04)
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/8 text-[#a1a6b0]">
                    <th className="py-2 pr-3 font-medium">Sede / Ciudad</th>
                    <th className="py-2 px-3 font-medium">Cliente</th>
                    <th className="py-2 px-3 font-medium">Plan</th>
                    <th className="py-2 px-3 font-medium">Estado</th>
                    <th className="py-2 pl-3 font-medium text-right">Mensualidad SaaS</th>
                  </tr>
                </thead>
                <tbody>
                  {allVenues.map((v) => (
                    <tr key={v.complex.id} className="border-b border-white/6 last:border-b-0">
                      <td className="py-3 pr-3 font-semibold text-white">
                        {v.complex.name} ({v.complex.city})
                      </td>
                      <td className="py-3 px-3 text-[#a1a6b0]">
                        {store.clients[v.complex.clientId]?.name ?? v.complex.clientId}
                      </td>
                      <td className="py-3 px-3">
                        <span className="px-2 py-0.5 rounded bg-white/8 text-white">
                          {v.complex.plan === "pro_3d" ? "Pro 3D" : "Básico 2D"}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-[#a1a6b0]">{v.complex.subscriptionStatus}</td>
                      <td className="py-3 pl-3 text-right font-mono-num text-emerald-400">
                        {formatCOP(v.complex.monthlyFeeCOP)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeTab === "clientes" && (
        <div className="space-y-6">
          {/* Planes y suscripción por sede */}
          <div className="rounded-xl bg-[#101318] border border-white/10 p-5 space-y-4">
            <div>
              <h2 className="text-base font-semibold text-white">
                Control de planes 2D / Pro 3D y suscripciones por sede (SUP-03)
              </h2>
              <p className="text-xs text-[#a1a6b0] mt-0.5">
                Único lugar autorizado para activar Pro 3D o marcar mora/suspensión (sin cancelar reservas existentes).
              </p>
            </div>
            <div className="space-y-2.5">
              {allVenues.map((v) => (
                <div
                  key={v.complex.id}
                  className="rounded-lg bg-[#14181f] border border-white/8 p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-sm text-white">{v.complex.name}</span>
                      <span className="text-[#727883]">{v.complex.city}</span>
                      {v.complex.upgradeRequested && (
                        <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 font-medium inline-flex items-center gap-1">
                          <Sparkles className="w-3 h-3" />
                          Solicitó Pro 3D
                        </span>
                      )}
                    </div>
                    <span className="text-[#727883] block mt-0.5">
                      Cliente: {store.clients[v.complex.clientId]?.name ?? v.complex.clientId} · Reservas:{" "}
                      {v.reservations.length}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={v.complex.plan}
                      onChange={(e) => {
                        const nextPlan = e.target.value as VenuePlan;
                        void superadminUpdateSubscription({
                          venueId: v.complex.id,
                          plan: nextPlan,
                          subscriptionStatus: v.complex.subscriptionStatus,
                          monthlyFeeCOP: nextPlan === "pro_3d" ? 249000 : 149000,
                        });
                      }}
                      className="h-8 px-2.5 rounded bg-[#0b0d10] border border-white/12 text-white"
                    >
                      <option value="basico_2d">Plan Básico 2D ($149.000)</option>
                      <option value="pro_3d">Plan Pro 3D ($249.000)</option>
                    </select>

                    <select
                      value={v.complex.subscriptionStatus}
                      onChange={(e) =>
                        void superadminUpdateSubscription({
                          venueId: v.complex.id,
                          plan: v.complex.plan,
                          subscriptionStatus: e.target.value as SubscriptionStatus,
                          monthlyFeeCOP: v.complex.monthlyFeeCOP,
                        })
                      }
                      className="h-8 px-2.5 rounded bg-[#0b0d10] border border-white/12 text-white"
                    >
                      <option value="activa">Suscripción Activa</option>
                      <option value="mora">En Mora</option>
                      <option value="suspendida">Suspendida</option>
                    </select>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Clientes existentes y alta */}
            <div className="lg:col-span-6 rounded-xl bg-[#101318] border border-white/10 p-5 space-y-4">
              <h2 className="text-base font-semibold text-white">Clientes SaaS (SUP-02)</h2>
              <div className="space-y-2">
                {allClients.map((cli) => (
                  <div
                    key={cli.id}
                    className="rounded-lg bg-[#14181f] border border-white/8 p-3 flex items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-white">{cli.name}</span>
                        {cli.isDemo && (
                          <span className="px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-300 text-[10px]">
                            Demo
                          </span>
                        )}
                        {!cli.active && (
                          <span className="px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-300 text-[10px]">
                            Suspendido
                          </span>
                        )}
                      </div>
                      <span className="text-[#727883] block">
                        NIT: {cli.nit} · {cli.contactEmail}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => void superadminToggleClient(cli.id)}
                      className={`h-8 px-3 rounded border cursor-pointer ${
                        cli.active
                          ? "bg-rose-500/10 border-rose-500/30 text-rose-200"
                          : "bg-emerald-500/15 border-emerald-500/35 text-emerald-300"
                      }`}
                    >
                      {cli.active ? "Suspender" : "Reactivar"}
                    </button>
                  </div>
                ))}
              </div>

              <form onSubmit={(e) => void handleCreateClient(e)} className="pt-3 border-t border-white/8 space-y-2.5 text-xs">
                <span className="font-semibold text-white block">Registrar nuevo cliente y su primer Admin</span>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    required
                    value={cliName}
                    onChange={(e) => setCliName(e.target.value)}
                    placeholder="Empresa / Complejo"
                    className="h-9 px-3 rounded bg-[#14181f] border border-white/10 text-white"
                  />
                  <input
                    type="text"
                    required
                    value={cliNit}
                    onChange={(e) => setCliNit(e.target.value)}
                    placeholder="NIT"
                    className="h-9 px-3 rounded bg-[#14181f] border border-white/10 text-white"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={adminName}
                    onChange={(e) => setAdminName(e.target.value)}
                    placeholder="Nombre del Dueño/Admin"
                    className="h-9 px-3 rounded bg-[#14181f] border border-white/10 text-white"
                  />
                  <input
                    type="email"
                    required
                    value={cliEmail}
                    onChange={(e) => setCliEmail(e.target.value)}
                    placeholder="Correo Admin"
                    className="h-9 px-3 rounded bg-[#14181f] border border-white/10 text-white"
                  />
                </div>
                <div className="flex items-center justify-between gap-2">
                  <label className="inline-flex items-center gap-2 text-[#a1a6b0] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={cliIsDemo}
                      onChange={(e) => setCliIsDemo(e.target.checked)}
                      className="accent-emerald-500"
                    />
                    Cliente demo (habilita SUP-08)
                  </label>
                  <input
                    type="text"
                    value={adminPass}
                    onChange={(e) => setAdminPass(e.target.value)}
                    placeholder="Clave temporal"
                    className="h-8 px-2.5 rounded bg-[#14181f] border border-white/10 font-code text-white w-32"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full h-9 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#07110d] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <PlusCircle className="w-3.5 h-3.5" />
                  Crear cliente + Admin
                </button>
              </form>
            </div>

            {/* Crear sede */}
            <div className="lg:col-span-6 rounded-xl bg-[#101318] border border-white/10 p-5 space-y-4">
              <h2 className="text-base font-semibold text-white">Agregar nueva sede a un cliente</h2>
              <form onSubmit={(e) => void handleCreateVenue(e)} className="space-y-3 text-xs">
                <div>
                  <label className="block text-[#a1a6b0] mb-1">Cliente propietario</label>
                  <select
                    value={newVenueClientId}
                    onChange={(e) => setNewVenueClientId(e.target.value)}
                    className="w-full h-9 px-3 rounded bg-[#14181f] border border-white/10 text-white"
                  >
                    {allClients.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[#a1a6b0] mb-1">Nombre de la sede</label>
                    <input
                      type="text"
                      required
                      value={newVenueName}
                      onChange={(e) => setNewVenueName(e.target.value)}
                      placeholder="Ej. Sede Norte Cali"
                      className="w-full h-9 px-3 rounded bg-[#14181f] border border-white/10 text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[#a1a6b0] mb-1">Ciudad</label>
                    <input
                      type="text"
                      required
                      value={newVenueCity}
                      onChange={(e) => setNewVenueCity(e.target.value)}
                      placeholder="Ej. Cali"
                      className="w-full h-9 px-3 rounded bg-[#14181f] border border-white/10 text-white"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[#a1a6b0] mb-1">Plan inicial</label>
                  <select
                    value={newVenuePlan}
                    onChange={(e) => setNewVenuePlan(e.target.value as VenuePlan)}
                    className="w-full h-9 px-3 rounded bg-[#14181f] border border-white/10 text-white"
                  >
                    <option value="basico_2d">Plan Básico 2D ($149.000/mes)</option>
                    <option value="pro_3d">Plan Pro 3D ($249.000/mes)</option>
                  </select>
                </div>
                <button
                  type="submit"
                  className="w-full h-9 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#07110d] font-semibold cursor-pointer"
                >
                  Crear sede en :3000 y :3001
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {activeTab === "soporte" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Soporte auditado (SUP-05) */}
          <div className="lg:col-span-7 rounded-xl bg-[#101318] border border-white/10 p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Eye className="w-4 h-4 text-emerald-400" />
              <h2 className="text-base font-semibold text-white">
                Soporte en solo lectura con motivo auditado (SUP-05)
              </h2>
            </div>
            <p className="text-xs text-[#a1a6b0]">
              Exige motivo obligatorio; queda grabado en la auditoría visible para el Admin del cliente (Ley 1581).
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
              <select
                value={supportVenueId}
                onChange={(e) => setSupportVenueId(e.target.value)}
                className="h-9 px-2.5 rounded bg-[#14181f] border border-white/10 text-white"
              >
                {allVenues.map((v) => (
                  <option key={v.complex.id} value={v.complex.id}>
                    {v.complex.name}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={supportReason}
                onChange={(e) => setSupportReason(e.target.value)}
                placeholder="Motivo de soporte"
                className="h-9 px-3 rounded bg-[#14181f] border border-white/10 text-white"
              />
              <button
                type="button"
                disabled={!supportReason.trim()}
                onClick={async () => {
                  await superadminLogSupportAccess(supportVenueId, supportReason.trim());
                  setSupportInspectedVenueId(supportVenueId);
                }}
                className="h-9 px-3 rounded bg-emerald-500 hover:bg-emerald-400 text-[#07110d] font-semibold cursor-pointer"
              >
                Inspeccionar sede
              </button>
            </div>

            {inspectedVenue && (
              <div className="rounded-lg bg-[#14181f] border border-white/10 p-4 text-xs space-y-2">
                <div className="flex justify-between font-semibold text-white">
                  <span>
                    {inspectedVenue.complex.name} ({inspectedVenue.complex.city})
                  </span>
                  <span>Plan: {inspectedVenue.complex.plan}</span>
                </div>
                <p className="text-[#a1a6b0]">
                  Canchas: {inspectedVenue.courts.length} · Reservas de hoy (
                  {DEFAULT_TODAY_ID}):{" "}
                  {inspectedVenue.reservations.filter((r) => r.dateId === DEFAULT_TODAY_ID).length}
                </p>
              </div>
            )}
          </div>

          {/* Privacidad y clientes demo (SUP-07, SUP-08) */}
          <div className="lg:col-span-5 space-y-5">
            <div className="rounded-xl bg-[#101318] border border-white/10 p-5 space-y-3">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-sky-300" />
                <h2 className="text-base font-semibold text-white">
                  Privacidad global Ley 1581 (SUP-07)
                </h2>
              </div>
              <div className="flex gap-2 text-xs">
                <input
                  type="text"
                  value={privacyVerInput}
                  onChange={(e) => setPrivacyVerInput(e.target.value)}
                  className="flex-1 h-9 px-3 rounded bg-[#14181f] border border-white/10 font-code text-white"
                />
                <button
                  type="button"
                  onClick={() => void superadminUpdatePrivacy(privacyVerInput.trim() || "v2.0-2026")}
                  className="h-9 px-3 rounded bg-sky-500 hover:bg-sky-400 text-[#07111a] font-semibold cursor-pointer"
                >
                  Publicar versión
                </button>
              </div>
            </div>

            <div className="rounded-xl bg-[#101318] border border-white/10 p-5 space-y-3">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-amber-300" />
                <h2 className="text-base font-semibold text-white">
                  Restaurar clientes demo (SUP-08)
                </h2>
              </div>
              <p className="text-xs text-[#a1a6b0]">
                Solo disponible para clientes marcados como demo; nunca toca auditoría de clientes reales.
              </p>
              <div className="space-y-2">
                {allClients
                  .filter((c) => c.isDemo)
                  .map((c) => (
                    <div
                      key={c.id}
                      className="rounded-lg bg-[#14181f] border border-white/8 p-3 flex items-center justify-between text-xs"
                    >
                      <span className="text-white font-medium">{c.name}</span>
                      <button
                        type="button"
                        onClick={() => void superadminResetDemoClient(c.id)}
                        className="h-8 px-3 rounded bg-amber-500/15 border border-amber-500/35 text-amber-200 inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Restaurar demo
                      </button>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </PortalShell>
  );
}
