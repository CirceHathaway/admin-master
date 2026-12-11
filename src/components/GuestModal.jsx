import { useState, useEffect } from "react";
import {
  X,
  Users,
  UserPlus,
  Trash2,
  Crown,
  CopyCheck,
  UtensilsCrossed,
} from "lucide-react";
import {
  MENU_OPTIONS,
  buildDefaultIntegrantes,
  normalizeMesaValue,
} from "../hooks/useGuests";

const INITIAL = {
  nombre: "",
  asistencia: "si",
  adultos: 1,
  ninos: 0,
  mesa: "",
  menuSingle: "",
  dieta: "",
  comentarios: "",
  integrantes: [],
};

export function GuestModal({ isOpen, guest, autoExpandMembers = false, onClose, onSave }) {
  const [form, setForm] = useState(INITIAL);
  const [detailedMode, setDetailedMode] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    if (guest) {
      const hasMembers = Array.isArray(guest.integrantes) && guest.integrantes.length > 0;
      const isSingleWithMenu =
        hasMembers &&
        guest.integrantes.length === 1 &&
        guest.integrantes[0].nombre === guest.nombre &&
        normalizeMesaValue(guest.integrantes[0].mesa) === normalizeMesaValue(guest.mesa);

      if (autoExpandMembers && !hasMembers) {
        const generated = buildDefaultIntegrantes(
          guest.nombre,
          guest.adultos,
          guest.ninos,
          guest.mesa,
          guest.checkIn,
          guest.checkInHora
        );
        setForm({
          nombre: guest.nombre || "",
          asistencia: guest.asistencia || "si",
          adultos: guest.adultos ?? 1,
          ninos: guest.ninos ?? 0,
          mesa: normalizeMesaValue(guest.mesa),
          menuSingle: "",
          dieta: guest.dieta || "",
          comentarios: guest.comentarios || "",
          integrantes: generated,
        });
        setDetailedMode(true);
      } else {
        setForm({
          nombre: guest.nombre || "",
          asistencia: guest.asistencia || "si",
          adultos: guest.adultos ?? 1,
          ninos: guest.ninos ?? 0,
          mesa: normalizeMesaValue(guest.mesa),
          menuSingle: isSingleWithMenu ? guest.integrantes[0].menu || "" : "",
          dieta: guest.dieta || "",
          comentarios: guest.comentarios || "",
          integrantes: hasMembers ? guest.integrantes.map((m) => ({ ...m })) : [],
        });
        setDetailedMode(hasMembers && !isSingleWithMenu);
      }
    } else {
      setForm(INITIAL);
      setDetailedMode(false);
    }
  }, [guest, autoExpandMembers, isOpen]);

  if (!isOpen) return null;

  const totalCount = Number(form.adultos || 0) + Number(form.ninos || 0);

  const enableDetailedMode = () => {
    const current =
      form.integrantes.length > 0
        ? form.integrantes
        : buildDefaultIntegrantes(
            form.nombre,
            form.adultos,
            form.ninos,
            form.mesa,
            guest?.checkIn || false,
            guest?.checkInHora || null
          );
    setForm((prev) => ({ ...prev, integrantes: current }));
    setDetailedMode(true);
  };

  const disableDetailedMode = () => {
    setForm((prev) => ({ ...prev, integrantes: [] }));
    setDetailedMode(false);
  };

  const updateMember = (idx, patch) => {
    setForm((prev) => {
      const next = prev.integrantes.map((m, i) => (i === idx ? { ...m, ...patch } : m));
      return { ...prev, integrantes: next };
    });
  };

  const addMemberRow = () => {
    setForm((prev) => {
      const nextIdx = prev.integrantes.length + 1;
      const nextMembers = [
        ...prev.integrantes,
        {
          id: `m_${Date.now()}_${nextIdx}`,
          nombre: `Invitado ${nextIdx}`,
          mesa: normalizeMesaValue(prev.mesa),
          menu: "",
          checkIn: false,
          checkInHora: null,
        },
      ];
      return {
        ...prev,
        adultos: Number(prev.adultos || 0) + 1,
        integrantes: nextMembers,
      };
    });
  };

  const removeMemberRow = (idx) => {
    setForm((prev) => {
      if (prev.integrantes.length <= 1) return prev;
      const nextMembers = prev.integrantes.filter((_, i) => i !== idx);
      const nextAdultos = Math.max(0, nextMembers.length - Number(prev.ninos || 0));
      return {
        ...prev,
        adultos: nextAdultos,
        integrantes: nextMembers,
      };
    });
  };

  const applyGroupMesaToAll = () => {
    const clean = normalizeMesaValue(form.mesa);
    setForm((prev) => ({
      ...prev,
      mesa: clean,
      integrantes: prev.integrantes.map((m) => ({ ...m, mesa: clean })),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const cleanGroupMesa = normalizeMesaValue(form.mesa);
      let finalIntegrantes = [];

      if (form.asistencia === "si") {
        if (detailedMode && form.integrantes.length > 0) {
          finalIntegrantes = form.integrantes.map((m) => ({
            ...m,
            mesa: normalizeMesaValue(m.mesa),
          }));
        } else if (totalCount === 1 && form.menuSingle) {
          // Caso 1 sola persona con menú opcional seleccionado
          const prevMember = guest?.integrantes?.[0];
          finalIntegrantes = [
            {
              id: prevMember?.id || `m_${Date.now()}_0`,
              nombre: form.nombre.trim(),
              mesa: cleanGroupMesa,
              menu: form.menuSingle,
              checkIn: prevMember ? Boolean(prevMember.checkIn) : Boolean(guest?.checkIn),
              checkInHora: prevMember
                ? prevMember.checkInHora
                : guest?.checkInHora || null,
            },
          ];
        }
      }

      await onSave(
        {
          nombre: form.nombre,
          asistencia: form.asistencia,
          adultos: form.adultos,
          ninos: form.ninos,
          mesa: cleanGroupMesa,
          dieta: form.dieta,
          comentarios: form.comentarios,
          integrantes: finalIntegrantes,
        },
        guest?.id || null
      );
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="w-full max-w-2xl bg-white rounded-2xl shadow-xl border-2 border-slate-300 my-8 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <h3 className="text-lg font-bold text-slate-900">
            {guest ? "Editar invitado / grupo" : "Agregar invitado manualmente"}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[82vh] overflow-y-auto">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Nombre completo / Familia
            </label>
            <input
              type="text"
              required
              value={form.nombre}
              onChange={(e) => setForm({ ...form, nombre: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Asistencia
              </label>
              <select
                value={form.asistencia}
                onChange={(e) => setForm({ ...form, asistencia: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
              >
                <option value="si">Confirma</option>
                <option value="no">No asiste</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Adultos
              </label>
              <input
                type="number"
                min="0"
                disabled={detailedMode}
                value={form.adultos}
                onChange={(e) => setForm({ ...form, adultos: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm disabled:bg-slate-100 disabled:text-slate-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Niños
              </label>
              <input
                type="number"
                min="0"
                disabled={detailedMode}
                value={form.ninos}
                onChange={(e) => setForm({ ...form, ninos: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm disabled:bg-slate-100 disabled:text-slate-500"
              />
            </div>
          </div>

          {/* Mesa grupal y Menú opcional */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                {detailedMode ? "Mesa base del grupo (opcional)" : "Mesa asignada (N° o P)"}
              </label>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  placeholder="Ej: 4 o P"
                  value={form.mesa}
                  onChange={(e) => setForm({ ...form, mesa: e.target.value })}
                  className="flex-1 px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
                <button
                  type="button"
                  onClick={() =>
                    setForm((prev) => ({
                      ...prev,
                      mesa: normalizeMesaValue(prev.mesa) === "P" ? "" : "P",
                    }))
                  }
                  title="Mesa Principal (P)"
                  className={`px-3 py-2 rounded-lg text-xs font-bold border transition cursor-pointer flex items-center gap-1 ${
                    normalizeMesaValue(form.mesa) === "P"
                      ? "bg-amber-400 text-slate-950 border-amber-500"
                      : "bg-slate-100 text-slate-700 border-slate-300 hover:bg-amber-50"
                  }`}
                >
                  <Crown className="w-3.5 h-3.5" />P
                </button>
              </div>
            </div>

            {!detailedMode && totalCount === 1 ? (
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Tipo de menú (opcional)
                </label>
                <select
                  value={form.menuSingle}
                  onChange={(e) => setForm({ ...form, menuSingle: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                >
                  <option value="">Sin especificar</option>
                  {MENU_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      Menú {opt}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Restricción alimenticia / Dieta
                </label>
                <input
                  type="text"
                  placeholder="Ej: Celíaco, Vegetariano..."
                  value={form.dieta}
                  onChange={(e) => setForm({ ...form, dieta: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
            )}
          </div>

          {!detailedMode && totalCount === 1 && (
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Restricción alimenticia / Dieta
              </label>
              <input
                type="text"
                placeholder="Ej: Celíaco, Vegetariano..."
                value={form.dieta}
                onChange={(e) => setForm({ ...form, dieta: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
          )}

          {/* Bloque para dividir mesas y menús por integrante */}
          {form.asistencia === "si" && (
            <div className="rounded-xl border-2 border-indigo-200 bg-indigo-50/50 p-4 space-y-3">
              {!detailedMode ? (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-indigo-950 flex items-center gap-1.5">
                      <Users className="w-4 h-4 text-indigo-600" />
                      ¿Van en mesas distintas o querés elegir menú por persona?
                    </p>
                    <p className="text-xs text-slate-600 mt-0.5">
                      Podés separar a cada integrante para darle su propia mesa y elegir menú Adulto, Juvenil o Infantil.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={enableDetailedMode}
                    className="shrink-0 px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer"
                  >
                    Detallar integrantes ({Math.max(1, totalCount)})
                  </button>
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-indigo-200">
                    <span className="text-xs font-bold uppercase tracking-wider text-indigo-900 flex items-center gap-1.5">
                      <UtensilsCrossed className="w-3.5 h-3.5 text-indigo-600" />
                      Detalle por integrante ({form.integrantes.length})
                    </span>

                    <div className="flex items-center gap-2">
                      {form.mesa && (
                        <button
                          type="button"
                          onClick={applyGroupMesaToAll}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white border border-indigo-300 text-indigo-700 hover:bg-indigo-100 text-xs font-medium cursor-pointer"
                        >
                          <CopyCheck className="w-3.5 h-3.5" />
                          Poner mesa "{normalizeMesaValue(form.mesa)}" a todos
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={disableDetailedMode}
                        className="text-xs text-slate-500 hover:text-rose-600 underline cursor-pointer"
                      >
                        Volver a modo grupo
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2">
                    {form.integrantes.map((member, idx) => {
                      const isP = normalizeMesaValue(member.mesa) === "P";
                      return (
                        <div
                          key={member.id || idx}
                          className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center bg-white p-2.5 rounded-xl border border-indigo-200/80"
                        >
                          {/* Nombre individual */}
                          <div className="sm:col-span-5">
                            <input
                              type="text"
                              required
                              value={member.nombre}
                              onChange={(e) => updateMember(idx, { nombre: e.target.value })}
                              placeholder={`Invitado ${idx + 1}`}
                              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                            />
                          </div>

                          {/* Mesa individual + botón P */}
                          <div className="sm:col-span-3 flex items-center gap-1">
                            <input
                              type="text"
                              value={member.mesa}
                              onChange={(e) => updateMember(idx, { mesa: e.target.value })}
                              placeholder="Mesa / P"
                              className={`w-full px-2 py-1.5 rounded-lg border text-xs font-semibold ${
                                isP
                                  ? "border-amber-400 bg-amber-50 text-amber-900"
                                  : "border-slate-300 text-slate-800"
                              }`}
                            />
                            <button
                              type="button"
                              onClick={() =>
                                updateMember(idx, { mesa: isP ? "" : "P" })
                              }
                              title="Mesa Principal (P)"
                              className={`px-2 py-1.5 rounded-lg text-[11px] font-bold border cursor-pointer shrink-0 ${
                                isP
                                  ? "bg-amber-400 text-slate-950 border-amber-500"
                                  : "bg-slate-100 text-slate-600 border-slate-300 hover:bg-amber-50"
                              }`}
                            >
                              P
                            </button>
                          </div>

                          {/* Menú opcional */}
                          <div className="sm:col-span-3">
                            <select
                              value={member.menu || ""}
                              onChange={(e) => updateMember(idx, { menu: e.target.value })}
                              className="w-full px-2 py-1.5 rounded-lg border border-slate-300 text-xs bg-white text-slate-700"
                            >
                              <option value="">Menú (opcional)</option>
                              {MENU_OPTIONS.map((opt) => (
                                <option key={opt} value={opt}>
                                  {opt}
                                </option>
                              ))}
                            </select>
                          </div>

                          {/* Quitar fila */}
                          <div className="sm:col-span-1 flex justify-end">
                            {form.integrantes.length > 1 && (
                              <button
                                type="button"
                                onClick={() => removeMemberRow(idx)}
                                title="Quitar integrante"
                                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={addMemberRow}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-700 hover:text-indigo-900 cursor-pointer"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    Agregar otro integrante
                  </button>
                </>
              )}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Comentarios
            </label>
            <textarea
              rows={2}
              value={form.comentarios}
              onChange={(e) => setForm({ ...form, comentarios: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 text-sm font-medium hover:bg-slate-50 cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium disabled:opacity-60 cursor-pointer"
            >
              {saving ? "Guardando..." : "Guardar"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}