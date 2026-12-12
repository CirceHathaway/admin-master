import { useState, useMemo } from "react";
import {
  Search,
  ArrowLeft,
  Check,
  Armchair,
  Crown,
  UserCheck,
  Users,
  X,
  Share2,
} from "lucide-react";
import {
  getGuestMesaInfo,
  normalizeMesaValue,
} from "../hooks/useGuests";

export function CheckInView({
  eventName,
  accentColor = "#6366f1",
  guests,
  stats,
  onToggleGroupCheckIn,
  onToggleMemberCheckIn,
  onBack,
  onCopyShareLink,
  showBackButton = true,
}) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("todos"); // "todos" | "pendientes" | "ingresados"
  const [copied, setCopied] = useState(false);

  // Listado por grupos confirmados
  const groupList = useMemo(() => {
    const confirmados = guests.filter((g) => g.asistencia === "si");

    return confirmados
      .map((g) => {
        const mesaInfo = getGuestMesaInfo(g);
        const hasIntegrantes =
          Array.isArray(g.integrantes) && g.integrantes.length > 0;

        const checkedCount = hasIntegrantes
          ? g.integrantes.filter((m) => m.checkIn).length
          : g.checkIn
          ? g.totalPersonas
          : 0;

        const allCheckedIn = hasIntegrantes
          ? g.integrantes.every((m) => m.checkIn)
          : Boolean(g.checkIn);

        const partialCheckedIn = !allCheckedIn && checkedCount > 0;

        const horaIngreso =
          g.checkInHora ||
          (hasIntegrantes
            ? g.integrantes.find((m) => m.checkIn && m.checkInHora)?.checkInHora
            : null);

        return {
          guest: g,
          id: g.id,
          nombre: g.nombre,
          totalPersonas: g.totalPersonas,
          mesaKeys: mesaInfo.uniqueKeys,
          mesaTitles:
            mesaInfo.uniqueTitles.length > 0 ? mesaInfo.uniqueTitles : ["Sin mesa"],
          hasMesa: mesaInfo.hasAnyMesa,
          hasIntegrantes,
          integrantes: g.integrantes || [],
          checkedCount,
          allCheckedIn,
          partialCheckedIn,
          horaIngreso,
        };
      })
      .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
  }, [guests]);

  const pendingGroupsCount = useMemo(
    () => groupList.filter((item) => !item.allCheckedIn).length,
    [groupList]
  );

  const checkedInGroupsCount = useMemo(
    () => groupList.filter((item) => item.allCheckedIn).length,
    [groupList]
  );

  const filteredGroups = useMemo(() => {
    const q = search.trim().toLowerCase();
    return groupList.filter((item) => {
      if (statusFilter === "pendientes" && item.allCheckedIn) return false;
      if (statusFilter === "ingresados" && !item.allCheckedIn) return false;
      if (!q) return true;

      const memberMatch = item.integrantes.some((m) =>
        m.nombre.toLowerCase().includes(q)
      );
      const mesaMatch =
        item.mesaKeys.some((k) => k.toLowerCase().includes(q)) ||
        item.mesaTitles.some((t) => t.toLowerCase().includes(q));

      return item.nombre.toLowerCase().includes(q) || memberMatch || mesaMatch;
    });
  }, [groupList, search, statusFilter]);

  const pct =
    stats.totalPersonas > 0
      ? Math.round((stats.ingresados / stats.totalPersonas) * 100)
      : 0;

  const handleCopyClick = async () => {
    if (!onCopyShareLink) return;
    await onCopyShareLink();
    setCopied(true);
    setTimeout(() => setCopied(false), 3000);
  };

  return (
    <div className="min-h-screen bg-slate-100 pb-12">
      {/* Encabezado */}
      <header
        className="text-white border-b-2 border-slate-700"
        style={{
          background: `linear-gradient(135deg, ${accentColor} 0%, #0f172a 100%)`,
        }}
      >
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            {showBackButton && onBack ? (
              <button
                type="button"
                onClick={onBack}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/30 text-white text-xs font-semibold transition cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                Volver a Invitados
              </button>
            ) : (
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-400/20 border border-emerald-300/40 text-emerald-200 text-xs font-bold">
                <UserCheck className="w-3.5 h-3.5" />
                Recepción / Check-in
              </div>
            )}

            <div className="flex items-center gap-2">
              {showBackButton && onCopyShareLink && (
                <button
                  type="button"
                  onClick={handleCopyClick}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 border border-emerald-600 text-xs font-bold transition cursor-pointer"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      ¡Link copiado! (Clave: portero)
                    </>
                  ) : (
                    <>
                      <Share2 className="w-3.5 h-3.5" />
                      Compartir link Portero
                    </>
                  )}
                </button>
              )}

              {showBackButton && (
                <div className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-400/20 border border-emerald-300/40 text-emerald-200 text-xs font-bold">
                  <UserCheck className="w-3.5 h-3.5" />
                  Recepción / Check-in
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
                {eventName}
              </h1>
              <p className="text-white/80 text-sm mt-0.5">
                Control de ingreso al salón por grupos
              </p>
            </div>

            <div className="bg-slate-950/50 border border-white/25 rounded-2xl px-4 py-2.5 text-right">
              <span className="text-xs text-white/75 block">Ingresaron al salón</span>
              <span className="text-2xl font-extrabold text-white">
                {stats.ingresados}{" "}
                <span className="text-sm font-medium text-white/70">
                  / {stats.totalPersonas} ({pct}%)
                </span>
              </span>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 pt-6 space-y-4">
        {/* Buscador rápido */}
        <div className="bg-white rounded-2xl border-2 border-slate-700 p-4 shadow-sm space-y-3">
          <div className="relative">
            <Search className="w-5 h-5 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar grupo, invitado o número de mesa..."
              className="w-full pl-11 pr-10 py-3 rounded-xl border-2 border-slate-400 bg-slate-50 focus:bg-white text-base focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-slate-800"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setStatusFilter("todos")}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition cursor-pointer ${
                statusFilter === "todos"
                  ? "bg-slate-900 text-white border-slate-900"
                  : "bg-slate-100 text-slate-700 border-slate-400 hover:bg-slate-200"
              }`}
            >
              Todos los grupos ({groupList.length})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter("pendientes")}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition cursor-pointer ${
                statusFilter === "pendientes"
                  ? "bg-amber-500 text-slate-950 border-amber-700"
                  : "bg-slate-100 text-slate-700 border-slate-400 hover:bg-slate-200"
              }`}
            >
              Falta ingresar ({pendingGroupsCount})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter("ingresados")}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition cursor-pointer ${
                statusFilter === "ingresados"
                  ? "bg-emerald-600 text-white border-emerald-800"
                  : "bg-slate-100 text-slate-700 border-slate-400 hover:bg-slate-200"
              }`}
            >
              Ya ingresaron ({checkedInGroupsCount})
            </button>
          </div>
        </div>

        {/* Listado por Grupos: Nombre de Grupo + Cantidad + Mesa + Botón Check-in */}
        {filteredGroups.length === 0 ? (
          <div className="bg-white rounded-2xl border-2 border-slate-700 p-10 text-center text-slate-500 font-medium">
            No se encontraron grupos con esa búsqueda.
          </div>
        ) : (
          <div className="space-y-3">
            {filteredGroups.map((item) => {
              return (
                <div
                  key={item.id}
                  className={`rounded-2xl border-2 p-4 flex flex-col gap-3 transition shadow-xs ${
                    item.allCheckedIn
                      ? "bg-emerald-50 border-emerald-600"
                      : item.partialCheckedIn
                      ? "bg-amber-50/70 border-amber-500"
                      : "bg-white border-slate-700 hover:border-slate-900"
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1.5 min-w-0">
                      <p
                        className={`text-base sm:text-lg font-extrabold leading-snug break-words ${
                          item.allCheckedIn ? "text-emerald-950" : "text-slate-900"
                        }`}
                      >
                        {item.nombre}
                      </p>

                      <div className="flex flex-wrap items-center gap-2">
                        {/* Cantidad de personas en el grupo */}
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-xs font-bold bg-slate-100 text-slate-800 border border-slate-400">
                          <Users className="w-3.5 h-3.5 text-slate-600" />
                          {item.totalPersonas}{" "}
                          {item.totalPersonas === 1 ? "persona" : "personas"}
                        </span>

                        {/* Mesa(s) asignada(s) al grupo */}
                        {item.mesaTitles.map((title) => {
                          const isPrincipal = title === "Mesa Principal";
                          const noMesa = title === "Sin mesa";
                          return (
                            <span
                              key={title}
                              className={`inline-flex items-center gap-1.5 px-3 py-0.5 rounded-lg text-xs font-extrabold border ${
                                isPrincipal
                                  ? "bg-amber-400 text-slate-950 border-amber-600"
                                  : noMesa
                                  ? "bg-slate-100 text-slate-500 border-slate-400"
                                  : "bg-indigo-100 text-indigo-950 border-indigo-400"
                              }`}
                            >
                              {isPrincipal ? (
                                <Crown className="w-3.5 h-3.5" />
                              ) : (
                                <Armchair className="w-3.5 h-3.5" />
                              )}
                              {title}
                            </span>
                          );
                        })}
                      </div>
                    </div>

                    {/* Botón Check-in del Grupo */}
                    <button
                      type="button"
                      onClick={() => onToggleGroupCheckIn(item.guest)}
                      className={`w-full sm:w-auto px-5 py-2.5 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition cursor-pointer shrink-0 ${
                        item.allCheckedIn
                          ? "bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs"
                          : item.partialCheckedIn
                          ? "bg-amber-500 hover:bg-amber-600 text-slate-950"
                          : "bg-slate-900 hover:bg-slate-800 text-white"
                      }`}
                    >
                      <Check className="w-4 h-4" />
                      {item.allCheckedIn
                        ? `Ingresó · ${item.horaIngreso || "OK"}`
                        : item.partialCheckedIn
                        ? `Completar grupo (${item.checkedCount}/${item.totalPersonas})`
                        : "Marcar Check-in"}
                    </button>
                  </div>

                  {/* Si el grupo tiene integrantes detallados (2 o más), permite marcar individualmente si llegan por separado */}
                  {item.hasIntegrantes && item.integrantes.length > 1 && onToggleMemberCheckIn && (
                    <div className="pt-2.5 border-t border-slate-300 flex flex-wrap gap-1.5">
                      {item.integrantes.map((m, idx) => {
                        const effMesa = normalizeMesaValue(m.mesa || item.guest.mesa);
                        return (
                          <button
                            key={m.id || idx}
                            type="button"
                            onClick={() => onToggleMemberCheckIn(item.guest, idx)}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                              m.checkIn
                                ? "bg-emerald-600 text-white border-emerald-700"
                                : "bg-white text-slate-700 border-slate-400 hover:bg-slate-100"
                            }`}
                          >
                            <Check
                              className={`w-3 h-3 ${
                                m.checkIn ? "opacity-100" : "opacity-30"
                              }`}
                            />
                            <span>{m.nombre}</span>
                            {effMesa && (
                              <span
                                className={`text-[10px] px-1.5 rounded ${
                                  m.checkIn
                                    ? "bg-emerald-800 text-emerald-100"
                                    : "bg-slate-200 text-slate-700"
                                }`}
                              >
                                {effMesa === "P" ? "Principal" : `M${effMesa}`}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}