import { useState, useMemo } from "react";
import {
  Search,
  ArrowLeft,
  Check,
  Armchair,
  Crown,
  UserCheck,
  X,
} from "lucide-react";
import {
  buildDefaultIntegrantes,
  formatMesaTitle,
  normalizeMesaValue,
} from "../hooks/useGuests";

export function CheckInView({
  eventName,
  accentColor = "#6366f1",
  guests,
  stats,
  onToggleMemberCheckIn,
  onBack,
}) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("todos"); // "todos" | "pendientes" | "ingresados"

  // Lista plana de cada invitado confirmado con su nombre y su mesa
  const peopleList = useMemo(() => {
    const items = [];
    const confirmados = guests.filter((g) => g.asistencia === "si");

    confirmados.forEach((g) => {
      const members =
        Array.isArray(g.integrantes) && g.integrantes.length > 0
          ? g.integrantes
          : buildDefaultIntegrantes(
              g.nombre,
              g.adultos,
              g.juveniles,
              g.ninos,
              g.mesa,
              g.checkIn,
              g.checkInHora
            );

      members.forEach((m, idx) => {
        const mesaKey = normalizeMesaValue(m.mesa || g.mesa);
        items.push({
          rowId: `${g.id}_${m.id || idx}`,
          guest: g,
          memberIndex: idx,
          nombre: m.nombre,
          mesaKey,
          mesaLabel: formatMesaTitle(mesaKey) || "Sin mesa",
          checkIn: Boolean(m.checkIn),
          checkInHora: m.checkInHora || null,
        });
      });
    });

    items.sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
    return items;
  }, [guests]);

  const filteredPeople = useMemo(() => {
    const q = search.trim().toLowerCase();
    return peopleList.filter((p) => {
      if (statusFilter === "pendientes" && p.checkIn) return false;
      if (statusFilter === "ingresados" && !p.checkIn) return false;
      if (!q) return true;
      return (
        p.nombre.toLowerCase().includes(q) ||
        p.mesaKey.toLowerCase().includes(q) ||
        p.mesaLabel.toLowerCase().includes(q)
      );
    });
  }, [peopleList, search, statusFilter]);

  const pct =
    stats.totalPersonas > 0
      ? Math.round((stats.ingresados / stats.totalPersonas) * 100)
      : 0;

  return (
    <div className="min-h-screen bg-slate-100 pb-12">
      {/* Encabezado limpio para recepción */}
      <header
        className="text-white border-b-2 border-slate-400/40"
        style={{
          background: `linear-gradient(135deg, ${accentColor} 0%, #0f172a 100%)`,
        }}
      >
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/30 text-white text-xs font-semibold transition cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              Volver a Invitados
            </button>

            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-400/20 border border-emerald-300/40 text-emerald-200 text-xs font-bold">
              <UserCheck className="w-3.5 h-3.5" />
              Recepción / Check-in
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
                {eventName}
              </h1>
              <p className="text-white/80 text-sm mt-0.5">
                Control de ingreso al salón
              </p>
            </div>

            <div className="bg-slate-950/40 border border-white/20 rounded-2xl px-4 py-2.5 text-right">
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
        <div className="bg-white rounded-2xl border-2 border-slate-400/80 p-4 shadow-sm space-y-3">
          <div className="relative">
            <Search className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar invitado por nombre o número de mesa..."
              className="w-full pl-11 pr-10 py-3 rounded-xl border-2 border-slate-300 bg-slate-50 focus:bg-white text-base focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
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
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition cursor-pointer ${
                statusFilter === "todos"
                  ? "bg-slate-900 text-white border-slate-900"
                  : "bg-slate-100 text-slate-700 border-slate-300 hover:bg-slate-200"
              }`}
            >
              Todos ({peopleList.length})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter("pendientes")}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition cursor-pointer ${
                statusFilter === "pendientes"
                  ? "bg-amber-500 text-slate-950 border-amber-600"
                  : "bg-slate-100 text-slate-700 border-slate-300 hover:bg-slate-200"
              }`}
            >
              Falta ingresar ({Math.max(0, peopleList.length - stats.ingresados)})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter("ingresados")}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition cursor-pointer ${
                statusFilter === "ingresados"
                  ? "bg-emerald-600 text-white border-emerald-700"
                  : "bg-slate-100 text-slate-700 border-slate-300 hover:bg-slate-200"
              }`}
            >
              Ya ingresaron ({stats.ingresados})
            </button>
          </div>
        </div>

        {/* Listado simple: Nombre + Mesa + Botón Check-in */}
        {filteredPeople.length === 0 ? (
          <div className="bg-white rounded-2xl border-2 border-slate-400/80 p-10 text-center text-slate-500">
            No se encontraron invitados con esa búsqueda.
          </div>
        ) : (
          <div className="space-y-2.5">
            {filteredPeople.map((person) => {
              const isPrincipal = person.mesaKey === "P";
              const noMesa = !person.mesaKey;

              return (
                <div
                  key={person.rowId}
                  className={`rounded-2xl border-2 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition shadow-xs ${
                    person.checkIn
                      ? "bg-emerald-50/90 border-emerald-400"
                      : "bg-white border-slate-300 hover:border-slate-400"
                  }`}
                >
                  <div className="flex items-center justify-between sm:justify-start gap-3 min-w-0">
                    <p
                      className={`text-base sm:text-lg font-bold truncate ${
                        person.checkIn ? "text-emerald-950" : "text-slate-900"
                      }`}
                    >
                      {person.nombre}
                    </p>

                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-extrabold border shrink-0 ${
                        isPrincipal
                          ? "bg-amber-400 text-slate-950 border-amber-500"
                          : noMesa
                          ? "bg-slate-100 text-slate-500 border-slate-300"
                          : "bg-indigo-100 text-indigo-900 border-indigo-300"
                      }`}
                    >
                      {isPrincipal ? (
                        <Crown className="w-3.5 h-3.5" />
                      ) : (
                        <Armchair className="w-3.5 h-3.5" />
                      )}
                      {person.mesaLabel}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      onToggleMemberCheckIn(person.guest, person.memberIndex)
                    }
                    className={`w-full sm:w-auto px-5 py-2.5 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition cursor-pointer shrink-0 ${
                      person.checkIn
                        ? "bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs"
                        : "bg-slate-900 hover:bg-slate-800 text-white"
                    }`}
                  >
                    <Check className="w-4 h-4" />
                    {person.checkIn
                      ? `Ingresó · ${person.checkInHora || "OK"}`
                      : "Marcar Check-in"}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}