import { useState, useMemo, useEffect } from "react";
import {
  Search,
  Download,
  UserPlus,
  Pencil,
  Trash2,
  Utensils,
  MessageSquare,
  Crown,
  Armchair,
  Table,
  AlertTriangle,
  X,
} from "lucide-react";
import { exportGuestsToExcel } from "../utils/exportExcel";
import {
  getGuestMesaInfo,
  getGuestMenuInfo,
  normalizeMesaValue,
  formatMesaTitle,
} from "../hooks/useGuests";

function MesaInput({ initialValue, onSave }) {
  const normalizedProp = normalizeMesaValue(initialValue);
  const [value, setValue] = useState(normalizedProp);

  useEffect(() => {
    setValue(normalizeMesaValue(initialValue));
  }, [initialValue]);

  const commit = () => {
    const next = normalizeMesaValue(value);
    setValue(next);
    if (next !== normalizedProp) {
      onSave(next);
    }
  };

  const togglePrincipal = () => {
    const next = normalizedProp === "P" ? "" : "P";
    setValue(next);
    onSave(next);
  };

  const isPrincipal = normalizedProp === "P";

  return (
    <div className="inline-flex items-center justify-center gap-1">
      <input
        type="text"
        value={value}
        placeholder="N° / P"
        onChange={(e) => setValue(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.currentTarget.blur();
          }
        }}
        className={`w-16 px-2 py-1 text-xs font-bold rounded-md border-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-center ${
          isPrincipal
            ? "border-amber-600 bg-amber-100 text-amber-950"
            : "border-slate-500 bg-white text-slate-900"
        }`}
      />
      <button
        type="button"
        onClick={togglePrincipal}
        title={isPrincipal ? "Quitar de Mesa Principal" : "Asignar a Mesa Principal (P)"}
        className={`px-2 py-1 rounded-md text-[11px] font-extrabold border-2 transition cursor-pointer ${
          isPrincipal
            ? "bg-amber-400 text-slate-950 border-amber-700"
            : "bg-slate-100 text-slate-700 border-slate-500 hover:border-amber-600 hover:bg-amber-50"
        }`}
      >
        P
      </button>
    </div>
  );
}

export function GuestTable({
  guests,
  stats,
  eventName,
  onUpdateMesa,
  onUpdateMemberMesa,
  onEditGuest,
  onDeleteGuest,
  onNewGuest,
}) {
  const [viewMode, setViewMode] = useState("table");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("todos");
  const [guestToDelete, setGuestToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return guests.filter((g) => {
      if (filter === "confirmados" && g.asistencia !== "si") return false;
      if (filter === "ausentes" && g.asistencia !== "no") return false;
      if (filter === "dieta" && (!g.dieta || g.dieta.trim() === "")) return false;
      if (
        filter === "sin_mesa" &&
        (g.asistencia !== "si" || getGuestMesaInfo(g).allHaveMesa)
      ) {
        return false;
      }

      if (!q) return true;
      const groupMesaTitle = g.mesa ? formatMesaTitle(g.mesa).toLowerCase() : "";
      const memberMatch = g.integrantes?.some(
        (m) =>
          m.nombre.toLowerCase().includes(q) ||
          m.mesa.toLowerCase().includes(q) ||
          formatMesaTitle(m.mesa).toLowerCase().includes(q) ||
          (m.menu || "").toLowerCase().includes(q)
      );
      return (
        memberMatch ||
        g.nombre.toLowerCase().includes(q) ||
        g.mesa.toLowerCase().includes(q) ||
        groupMesaTitle.includes(q) ||
        g.dieta.toLowerCase().includes(q) ||
        g.comentarios.toLowerCase().includes(q)
      );
    });
  }, [guests, search, filter]);

  const { assignedTables, unassignedEntries } = useMemo(() => {
    const map = new Map();
    const unassigned = [];
    const confirmados = filtered.filter((g) => g.asistencia === "si");

    confirmados.forEach((g) => {
      if (g.integrantes && g.integrantes.length > 0) {
        g.integrantes.forEach((m) => {
          const mesaKey = normalizeMesaValue(m.mesa || g.mesa);
          const entry = {
            entryId: `${g.id}_${m.id}`,
            isIndividual: true,
            guest: g,
            member: m,
            displayName: m.nombre,
            groupName: g.integrantes.length > 1 ? g.nombre : null,
            personas: 1,
            adultos: null,
            juveniles: null,
            ninos: null,
            mesa: mesaKey,
            menu: m.menu || "",
            dieta: g.dieta,
          };
          if (!mesaKey) {
            unassigned.push(entry);
          } else {
            if (!map.has(mesaKey)) map.set(mesaKey, []);
            map.get(mesaKey).push(entry);
          }
        });
      } else {
        const mesaKey = normalizeMesaValue(g.mesa);
        const entry = {
          entryId: g.id,
          isIndividual: false,
          guest: g,
          member: null,
          displayName: g.nombre,
          groupName: null,
          personas: g.totalPersonas,
          adultos: g.adultos,
          juveniles: g.juveniles,
          ninos: g.ninos,
          mesa: mesaKey,
          menu: g.dieta ? "Especial" : "",
          dieta: g.dieta,
        };
        if (!mesaKey) {
          unassigned.push(entry);
        } else {
          if (!map.has(mesaKey)) map.set(mesaKey, []);
          map.get(mesaKey).push(entry);
        }
      }
    });

    const sortedTables = Array.from(map.entries()).sort(([a], [b]) => {
      if (a === "P") return -1;
      if (b === "P") return 1;
      return a.localeCompare(b, "es", { numeric: true });
    });

    return { assignedTables: sortedTables, unassignedEntries: unassigned };
  }, [filtered]);

  const handleConfirmDelete = async () => {
    if (!guestToDelete) return;
    setDeleting(true);
    try {
      await onDeleteGuest(guestToDelete.id);
      setGuestToDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  const filterButtons = [
    { id: "todos", label: `Todos (${stats?.totalRegistros ?? guests.length})` },
    { id: "confirmados", label: `Confirmados (${stats?.gruposConfirmados ?? 0})` },
    { id: "ausentes", label: `No asisten (${stats?.gruposAusentes ?? 0})` },
    { id: "dieta", label: `Menú especial / Dieta (${stats?.conDieta ?? 0})` },
    { id: "sin_mesa", label: `Sin mesa (${stats?.sinMesa ?? 0})` },
  ];

  return (
    <div className="space-y-4">
      {/* Barra de búsqueda, selector de vista y filtros con recuadro oscuro */}
      <div className="bg-white rounded-2xl border-2 border-slate-800 shadow-sm overflow-hidden">
        <div className="p-4 flex flex-col lg:flex-row gap-3 justify-between border-b-2 border-slate-500">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por nombre, mesa (P o N°), menú o dieta..."
              className="w-full pl-9 pr-3 py-2 rounded-lg border-2 border-slate-500 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-slate-800"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex bg-slate-200 border-2 border-slate-700 p-0.5 rounded-lg">
              <button
                type="button"
                onClick={() => setViewMode("table")}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold transition cursor-pointer ${
                  viewMode === "table"
                    ? "bg-slate-900 text-white"
                    : "text-slate-700 hover:text-slate-950"
                }`}
              >
                <Table className="w-3.5 h-3.5" />
                Tabla
              </button>
              <button
                type="button"
                onClick={() => setViewMode("mesas")}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold transition cursor-pointer ${
                  viewMode === "mesas"
                    ? "bg-slate-900 text-white"
                    : "text-slate-700 hover:text-slate-950"
                }`}
              >
                <Armchair className="w-3.5 h-3.5" />
                Por Mesas
              </button>
            </div>

            <button
              onClick={onNewGuest}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 border-2 border-indigo-800 text-white text-sm font-semibold transition cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              <span>Agregar</span>
            </button>
            <button
              onClick={() => exportGuestsToExcel(filtered, eventName)}
              disabled={filtered.length === 0}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border-2 border-emerald-700 bg-emerald-100 hover:bg-emerald-200 text-emerald-950 text-sm font-semibold transition disabled:opacity-40 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Excel</span>
            </button>
          </div>
        </div>

        <div className="px-4 py-3 bg-slate-50 flex flex-wrap gap-1.5">
          {filterButtons.map((btn) => (
            <button
              key={btn.id}
              onClick={() => setFilter(btn.id)}
              className={`px-3 py-1 rounded-full text-xs font-bold border transition cursor-pointer ${
                filter === btn.id
                  ? "bg-slate-900 text-white border-slate-900"
                  : "bg-white text-slate-700 border-slate-400 hover:bg-slate-200"
              }`}
            >
              {btn.label}
            </button>
          ))}
        </div>
      </div>

      {viewMode === "table" ? (
        /* TABLA CON DIVISIONES VERTICALES Y HORIZONTALES OSCURAS Y RECUADRO MARCADO */
        <div className="bg-white rounded-2xl border-2 border-slate-800 shadow-md overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-800 text-white border-b-2 border-slate-950 text-xs uppercase tracking-wider">
                  <th className="py-3.5 px-4 font-bold border-r-2 border-slate-600">
                    Invitado / Grupo
                  </th>
                  <th className="py-3.5 px-4 font-bold border-r-2 border-slate-600">
                    Estado
                  </th>
                  <th className="py-3.5 px-4 font-bold text-center border-r-2 border-slate-600">
                    Personas
                  </th>
                  <th className="py-3.5 px-4 font-bold text-center border-r-2 border-slate-600">
                    Mesa
                  </th>
                  <th className="py-3.5 px-4 font-bold border-r-2 border-slate-600">
                    Menú / Dieta / Notas
                  </th>
                  <th className="py-3.5 px-4 font-bold text-right">
                    Acciones
                  </th>
                </tr>
              </thead>
              <tbody className="text-sm">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-500 font-medium">
                      No hay invitados que coincidan con este filtro.
                    </td>
                  </tr>
                ) : (
                  filtered.map((g) => {
                    const confirmed = g.asistencia === "si";
                    const hasMultipleMembers = g.integrantes && g.integrantes.length > 1;
                    const mesaInfo = getGuestMesaInfo(g);
                    const menuInfo = getGuestMenuInfo(g);

                    return (
                      <tr
                        key={g.id}
                        className="odd:bg-white even:bg-slate-50/90 hover:bg-indigo-50/40 transition align-top border-b-2 border-slate-600 last:border-b-0"
                      >
                        <td className="py-3.5 px-4 border-r-2 border-slate-600">
                          <span className="font-bold text-slate-900 block">{g.nombre}</span>
                          {confirmed && hasMultipleMembers && (
                            <div className="mt-2 pt-1.5 border-t border-slate-300 space-y-1">
                              {g.integrantes.map((m) => {
                                const effMesa = normalizeMesaValue(m.mesa || g.mesa);
                                return (
                                  <div
                                    key={m.id}
                                    className="text-xs text-slate-700 flex flex-wrap items-center gap-1.5"
                                  >
                                    <span className="text-slate-500 font-bold">•</span>
                                    <span className="font-medium">{m.nombre}</span>
                                    {m.menu && (
                                      <span className="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-400 text-[10px] font-bold text-slate-800">
                                        {m.menu}
                                      </span>
                                    )}
                                    {effMesa && (
                                      <span className="px-1.5 py-0.5 rounded bg-indigo-50 border border-indigo-400 text-[10px] font-bold text-indigo-800">
                                        {formatMesaTitle(effMesa)}
                                      </span>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </td>

                        <td className="py-3.5 px-4 border-r-2 border-slate-600">
                          {confirmed ? (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-900 border border-emerald-500">
                              Confirmado
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-100 text-rose-900 border border-rose-500">
                              No asiste
                            </span>
                          )}
                        </td>

                        <td className="py-3.5 px-4 text-center whitespace-nowrap border-r-2 border-slate-600">
                          {confirmed ? (
                            <>
                              <span className="font-extrabold text-slate-900">{g.totalPersonas}</span>
                              <span className="block text-[11px] font-medium text-slate-600">
                                {g.adultos}A · {g.juveniles}J · {g.ninos}N
                              </span>
                            </>
                          ) : (
                            <span className="text-xs text-slate-400">—</span>
                          )}
                        </td>

                        <td className="py-3.5 px-4 text-center border-r-2 border-slate-600">
                          {!confirmed ? (
                            <span className="text-xs text-slate-400">—</span>
                          ) : hasMultipleMembers && mesaInfo.isSplit ? (
                            <button
                              type="button"
                              onClick={() => onEditGuest(g, true)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-indigo-50 border-2 border-indigo-500 text-xs font-bold text-indigo-900 hover:bg-indigo-100 cursor-pointer"
                            >
                              {mesaInfo.uniqueTitles.join(", ")}
                            </button>
                          ) : (
                            <MesaInput
                              initialValue={g.mesa}
                              onSave={(nuevaMesa) => onUpdateMesa(g.id, nuevaMesa)}
                            />
                          )}
                        </td>

                        <td className="py-3.5 px-4 max-w-xs space-y-1.5 border-r-2 border-slate-600">
                          {!confirmed ? (
                            <span className="text-xs text-slate-400">—</span>
                          ) : (
                            <>
                              {menuInfo.hasAnyMenu && (
                                <p
                                  className={`text-xs rounded px-2 py-0.5 inline-block mr-1 font-bold border ${
                                    menuInfo.hasEspecial
                                      ? "text-amber-950 bg-amber-100 border-amber-500"
                                      : "text-fuchsia-900 bg-fuchsia-50 border-fuchsia-400"
                                  }`}
                                >
                                  Menú: {menuInfo.summaryText}
                                </p>
                              )}
                              {(menuInfo.hasEspecial || g.dieta) && (
                                <p className="text-xs text-amber-950 bg-amber-50 border border-amber-500 rounded px-2 py-0.5 flex items-center gap-1">
                                  <Utensils className="w-3 h-3 shrink-0 text-amber-700" />
                                  <span>
                                    <strong>Restricción:</strong>{" "}
                                    {g.dieta || "Sin detalle especificado"}
                                  </span>
                                </p>
                              )}
                              {g.comentarios && (
                                <p className="text-xs text-slate-700 flex items-start gap-1">
                                  <MessageSquare className="w-3 h-3 shrink-0 mt-0.5 text-slate-500" />
                                  <span>{g.comentarios}</span>
                                </p>
                              )}
                              {!menuInfo.hasAnyMenu && !g.dieta && !g.comentarios && (
                                <span className="text-xs text-slate-400">—</span>
                              )}
                            </>
                          )}
                        </td>

                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <button
                            onClick={() => onEditGuest(g, false)}
                            title="Editar"
                            className="p-1.5 rounded-lg border border-slate-400 bg-white text-slate-700 hover:text-indigo-700 hover:border-indigo-600 hover:bg-indigo-50 cursor-pointer mr-1.5"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setGuestToDelete(g)}
                            title="Eliminar"
                            className="p-1.5 rounded-lg border border-slate-400 bg-white text-slate-700 hover:text-red-700 hover:border-red-600 hover:bg-red-50 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* VISTA POR MESAS EN ADMIN MASTER CON RECUADROS Y DIVISIONES OSCURAS */
        <div className="space-y-6">
          {assignedTables.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {assignedTables.map(([mesaKey, entries]) => {
                const totalEnMesa = entries.reduce((acc, e) => acc + e.personas, 0);
                const isPrincipal = mesaKey === "P";

                return (
                  <div
                    key={mesaKey}
                    className={`bg-white rounded-2xl border-2 shadow-md overflow-hidden flex flex-col ${
                      isPrincipal ? "border-amber-600" : "border-slate-800"
                    }`}
                  >
                    <div
                      className={`px-4 py-3 border-b-2 flex items-center justify-between ${
                        isPrincipal
                          ? "bg-amber-100 border-amber-600"
                          : "bg-slate-800 text-white border-slate-950"
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        {isPrincipal ? (
                          <Crown className="w-4 h-4 text-amber-600" />
                        ) : (
                          <Armchair className="w-4 h-4 text-slate-200" />
                        )}
                        <h3
                          className={`font-extrabold text-sm ${
                            isPrincipal ? "text-slate-950" : "text-white"
                          }`}
                        >
                          {formatMesaTitle(mesaKey)}
                        </h3>
                      </div>
                      <span
                        className={`px-2.5 py-0.5 rounded-full border-2 text-xs font-extrabold ${
                          isPrincipal
                            ? "bg-amber-400 border-amber-700 text-slate-950"
                            : "bg-white border-slate-600 text-slate-900"
                        }`}
                      >
                        {totalEnMesa} pers.
                      </span>
                    </div>

                    <div className="p-3 space-y-2.5 flex-1 bg-slate-100">
                      {entries.map((entry) => (
                        <div
                          key={entry.entryId}
                          className="bg-white rounded-xl border-2 border-slate-600 p-3 space-y-2 shadow-xs"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-sm font-bold text-slate-900 break-words">
                                {entry.displayName}
                              </p>
                              {entry.groupName && (
                                <p className="text-[11px] font-semibold text-indigo-700 truncate">
                                  Grupo: {entry.groupName}
                                </p>
                              )}
                              <p className="text-xs text-slate-600 mt-0.5 font-medium">
                                {entry.personas} {entry.personas === 1 ? "persona" : "personas"}
                                {!entry.isIndividual &&
                                  ` (${entry.adultos}A · ${entry.juveniles}J · ${entry.ninos}N)`}
                                {entry.menu && ` · Menú ${entry.menu}`}
                              </p>
                            </div>
                            <button
                              onClick={() => onEditGuest(entry.guest, entry.isIndividual)}
                              title="Editar"
                              className="p-1.5 rounded-lg border border-slate-400 text-slate-600 hover:text-indigo-700 hover:border-indigo-600 cursor-pointer shrink-0"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          {entry.dieta && (
                            <p className="text-[11px] font-semibold text-amber-950 bg-amber-50 border border-amber-500 rounded px-2 py-0.5">
                              Restricción: {entry.dieta}
                            </p>
                          )}

                          <div className="pt-2 border-t-2 border-slate-400 flex items-center justify-between">
                            <span className="text-[11px] font-bold text-slate-600">
                              Mover mesa:
                            </span>
                            <MesaInput
                              initialValue={entry.mesa}
                              onSave={(nuevaMesa) =>
                                entry.isIndividual && onUpdateMemberMesa
                                  ? onUpdateMemberMesa(entry.guest, entry.member.id, nuevaMesa)
                                  : onUpdateMesa(entry.guest.id, nuevaMesa)
                              }
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {unassignedEntries.length > 0 && (
            <div className="bg-white rounded-2xl border-2 border-slate-800 p-5 shadow-md space-y-4">
              <div className="pb-3 border-b-2 border-slate-600 flex items-center justify-between">
                <h3 className="font-extrabold text-slate-900 text-sm flex items-center gap-2">
                  <Armchair className="w-4 h-4 text-amber-600" />
                  Pendientes de asignar mesa ({unassignedEntries.length})
                </h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {unassignedEntries.map((entry) => (
                  <div
                    key={entry.entryId}
                    className="rounded-xl border-2 border-slate-600 bg-slate-50 p-3.5 flex items-center justify-between gap-2 shadow-xs"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900 truncate">
                        {entry.displayName}
                      </p>
                      <p className="text-xs font-medium text-slate-600">
                        {entry.personas} pers. {entry.menu ? `· ${entry.menu}` : ""}
                      </p>
                    </div>
                    <MesaInput
                      initialValue={entry.mesa}
                      onSave={(nuevaMesa) =>
                        entry.isIndividual && onUpdateMemberMesa
                          ? onUpdateMemberMesa(entry.guest, entry.member.id, nuevaMesa)
                          : onUpdateMesa(entry.guest.id, nuevaMesa)
                      }
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {assignedTables.length === 0 && unassignedEntries.length === 0 && (
            <div className="bg-white rounded-2xl border-2 border-slate-700 p-10 text-center text-slate-500 font-medium text-sm">
              No hay invitados confirmados para organizar en mesas con este filtro.
            </div>
          )}
        </div>
      )}

      {/* Modal de confirmación para eliminar */}
      {guestToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-md bg-white rounded-2xl border-2 border-slate-800 shadow-2xl overflow-hidden">
            <div className="px-5 py-4 border-b-2 border-slate-400 flex items-center justify-between bg-rose-50">
              <div className="flex items-center gap-2.5 text-rose-700">
                <AlertTriangle className="w-5 h-5" />
                <h3 className="font-bold text-slate-900">Eliminar invitado</h3>
              </div>
              <button
                type="button"
                onClick={() => !deleting && setGuestToDelete(null)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-white hover:text-slate-900 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-2">
              <p className="text-sm text-slate-800">
                ¿Seguro que querés eliminar de la lista a{" "}
                <strong className="text-slate-950">{guestToDelete.nombre}</strong>?
              </p>
              <p className="text-xs text-slate-600">
                Esta acción borra el registro de la base de datos y no se puede deshacer.
              </p>
            </div>

            <div className="px-6 py-4 bg-slate-100 border-t-2 border-slate-400 flex justify-end gap-3">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setGuestToDelete(null)}
                className="px-4 py-2 rounded-lg border-2 border-slate-500 bg-white hover:bg-slate-200 text-slate-800 text-sm font-semibold cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 border-2 border-rose-800 text-white text-sm font-semibold cursor-pointer"
              >
                {deleting ? "Eliminando..." : "Sí, eliminar"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}