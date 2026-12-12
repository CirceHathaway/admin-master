import { useState, useEffect } from "react";
import {
  X,
  Users,
  UserPlus,
  Trash2,
  Crown,
  CopyCheck,
  UtensilsCrossed,
  AlertCircle,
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
  juveniles: 0,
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
  const [bulkMenu, setBulkMenu] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setBulkMenu("");

    if (guest) {
      const hasMembers = Array.isArray(guest.integrantes) && guest.integrantes.length > 0;
      const isSingleWithMenu =
        hasMembers &&
        guest.integrantes.length === 1 &&
        guest.integrantes[0].nombre === guest.nombre &&
        normalizeMesaValue(guest.integrantes[0].mesa) === normalizeMesaValue(guest.mesa);

      const defaultMenuFromInvitation =
        !hasMembers && guest.dieta && guest.dieta.trim() !== "" ? "Especial" : "";

      if (autoExpandMembers && !hasMembers) {
        const generated = buildDefaultIntegrantes(
          guest.nombre,
          guest.adultos,
          guest.juveniles,
          guest.ninos,
          guest.mesa,
          guest.checkIn,
          guest.checkInHora,
          guest.dieta
        );
        setForm({
          nombre: guest.nombre || "",
          asistencia: guest.asistencia || "si",
          adultos: guest.adultos ?? 1,
          juveniles: guest.juveniles ?? 0,
          ninos: guest.ninos ?? 0,
          mesa: normalizeMesaValue(guest.mesa),
          menuSingle: defaultMenuFromInvitation,
          dieta: guest.dieta || "",
          comentarios: guest.comentarios || "",
          integrantes: generated,
        });
        setDetailedMode(generated.length > 1);
      } else {
        setForm({
          nombre: guest.nombre || "",
          asistencia: guest.asistencia || "si",
          adultos: guest.adultos ?? 1,
          juveniles: guest.juveniles ?? 0,
          ninos: guest.ninos ?? 0,
          mesa: normalizeMesaValue(guest.mesa),
          menuSingle: isSingleWithMenu
            ? guest.integrantes[0].menu || defaultMenuFromInvitation
            : defaultMenuFromInvitation,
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

  const isConfirmed = form.asistencia === "si";
  const totalCount =
    Number(form.adultos || 0) + Number(form.juveniles || 0) + Number(form.ninos || 0);

  const hasEspecialSelected = detailedMode
    ? form.integrantes.some((m) => m.menu === "Especial")
    : form.menuSingle === "Especial";

  const handleAsistenciaChange = (nextVal) => {
    setForm((prev) => {
      const currentTotal =
        Number(prev.adultos || 0) + Number(prev.juveniles || 0) + Number(prev.ninos || 0);
      return {
        ...prev,
        asistencia: nextVal,
        adultos: nextVal === "si" && currentTotal === 0 ? 1 : prev.adultos,
      };
    });
  };

  const handleCountChange = (field, rawVal) => {
    const val = Math.max(0, Number(rawVal || 0));
    setForm((prev) => {
      const nextCounts = {
        adultos: field === "adultos" ? val : Number(prev.adultos || 0),
        juveniles: field === "juveniles" ? val : Number(prev.juveniles || 0),
        ninos: field === "ninos" ? val : Number(prev.ninos || 0),
      };
      const newTotal = Math.max(
        1,
        nextCounts.adultos + nextCounts.juveniles + nextCounts.ninos
      );

      let nextIntegrantes = prev.integrantes;
      if (detailedMode) {
        if (newTotal > prev.integrantes.length) {
          const extra = Array.from({ length: newTotal - prev.integrantes.length }, (_, i) => ({
            id: `m_${Date.now()}_${prev.integrantes.length + i}`,
            nombre: `Invitado ${prev.integrantes.length + i + 1}`,
            mesa: normalizeMesaValue(prev.mesa),
            menu: "",
            checkIn: false,
            checkInHora: null,
          }));
          nextIntegrantes = [...prev.integrantes, ...extra];
        } else if (newTotal < prev.integrantes.length) {
          nextIntegrantes = prev.integrantes.slice(0, newTotal);
        }
      }

      return {
        ...prev,
        ...nextCounts,
        integrantes: nextIntegrantes,
      };
    });
  };

  const enableDetailedMode = () => {
    const current =
      form.integrantes.length > 0
        ? form.integrantes
        : buildDefaultIntegrantes(
            form.nombre,
            form.adultos,
            form.juveniles,
            form.ninos,
            form.mesa,
            guest?.checkIn || false,
            guest?.checkInHora || null,
            form.dieta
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
      const nextAdultos = Math.max(
        0,
        nextMembers.length - Number(prev.juveniles || 0) - Number(prev.ninos || 0)
      );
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

  const applyBulkMenuToAll = (menuValue) => {
    setBulkMenu(menuValue);
    if (!menuValue) return;
    setForm((prev) => ({
      ...prev,
      integrantes: prev.integrantes.map((m) => ({ ...m, menu: menuValue })),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (!isConfirmed) {
        await onSave(
          {
            nombre: form.nombre,
            asistencia: "no",
            adultos: 0,
            juveniles: 0,
            ninos: 0,
            mesa: "",
            dieta: "",
            comentarios: "",
            integrantes: [],
          },
          guest?.id || null
        );
        onClose();
        return;
      }

      const cleanGroupMesa = normalizeMesaValue(form.mesa);
      let finalIntegrantes = [];

      if (detailedMode && form.integrantes.length > 0) {
        finalIntegrantes = form.integrantes.map((m) => ({
          ...m,
          mesa: normalizeMesaValue(m.mesa),
        }));
      } else if (totalCount === 1 && form.menuSingle) {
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

      await onSave(
        {
          nombre: form.nombre,
          asistencia: "si",
          adultos: form.adultos,
          juveniles: form.juveniles,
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

          {/* Selector de asistencia: si es "No asiste", se oculta todo lo demás */}
          <div className={isConfirmed ? "grid grid-cols-2 sm:grid-cols-4 gap-3" : ""}>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Asistencia
              </label>
              <select
                value={form.asistencia}
                onChange={(e) => handleAsistenciaChange(e.target.value)}
                className={`w-full px-3 py-2 rounded-lg border text-sm font-medium ${
                  isConfirmed
                    ? "border-slate-300 bg-white text-slate-900"
                    : "border-rose-300 bg-rose-50 text-rose-800"
                }`}
              >
                <option value="si">Confirma</option>
                <option value="no">No asiste</option>
              </select>
            </div>

            {isConfirmed && (
              <>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Adultos
                    <span className="block text-[10px] font-normal text-slate-400">
                      +18 años
                    </span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={form.adultos}
                    onChange={(e) => handleCountChange("adultos", e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Juveniles
                    <span className="block text-[10px] font-semibold text-indigo-600">
                      8 a 17 años
                    </span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={form.juveniles}
                    onChange={(e) => handleCountChange("juveniles", e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Niños
                    <span className="block text-[10px] font-normal text-slate-400">
                      0 a 7 años
                    </span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={form.ninos}
                    onChange={(e) => handleCountChange("ninos", e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
              </>
            )}
          </div>

          {isConfirmed && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    {detailedMode ? "Mesa del grupo (opcional)" : "Mesa asignada (N° o P)"}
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

                {!detailedMode && totalCount === 1 && (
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
                )}
              </div>

              <div className="rounded-xl border-2 border-indigo-200 bg-indigo-50/50 p-4 space-y-3">
                {!detailedMode ? (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-indigo-950 flex items-center gap-1.5">
                        <Users className="w-4 h-4 text-indigo-600" />
                        {totalCount > 1
                          ? "Asignar mesa o menú por integrante"
                          : "Detallar integrante individual"}
                      </p>
                      <p className="text-xs text-slate-600 mt-0.5">
                        Elegí mesa individual y menú (Adulto, Juvenil, Infantil o Especial) para cada persona.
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

                      <div className="flex flex-wrap items-center gap-2">
                        {form.mesa && (
                          <button
                            type="button"
                            onClick={applyGroupMesaToAll}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white border border-indigo-300 text-indigo-700 hover:bg-indigo-100 text-xs font-medium cursor-pointer"
                          >
                            <CopyCheck className="w-3.5 h-3.5" />
                            Mesa "{normalizeMesaValue(form.mesa)}" a todos
                          </button>
                        )}

                        <select
                          value={bulkMenu}
                          onChange={(e) => applyBulkMenuToAll(e.target.value)}
                          className="px-2 py-1 rounded-md bg-white border border-indigo-300 text-indigo-700 text-xs font-medium cursor-pointer"
                        >
                          <option value="">Aplicar menú a todos...</option>
                          {MENU_OPTIONS.map((opt) => (
                            <option key={opt} value={opt}>
                              Todos: {opt}
                            </option>
                          ))}
                        </select>

                        <button
                          type="button"
                          onClick={disableDetailedMode}
                          className="text-xs text-slate-500 hover:text-rose-600 underline cursor-pointer"
                        >
                          Modo simple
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
                                onClick={() => updateMember(idx, { mesa: isP ? "" : "P" })}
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

                            <div className="sm:col-span-3">
                              <select
                                value={member.menu || ""}
                                onChange={(e) => updateMember(idx, { menu: e.target.value })}
                                className={`w-full px-2 py-1.5 rounded-lg border text-xs bg-white ${
                                  member.menu === "Especial"
                                    ? "border-amber-400 bg-amber-50 font-semibold text-amber-900"
                                    : "border-slate-300 text-slate-700"
                                }`}
                              >
                                <option value="">Menú (opcional)</option>
                                {MENU_OPTIONS.map((opt) => (
                                  <option key={opt} value={opt}>
                                    {opt}
                                  </option>
                                ))}
                              </select>
                            </div>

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

              <div
                className={
                  hasEspecialSelected
                    ? "p-3.5 rounded-xl bg-amber-50 border-2 border-amber-400 space-y-1.5"
                    : ""
                }
              >
                <label className="block text-sm font-medium text-slate-700 mb-1 flex items-center gap-1.5">
                  {hasEspecialSelected && (
                    <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                  )}
                  <span>
                    {hasEspecialSelected
                      ? "Restricción alimenticia para Menú Especial"
                      : "Restricción alimenticia / Dieta (opcional)"}
                  </span>
                </label>
                <input
                  type="text"
                  required={hasEspecialSelected}
                  placeholder="Ej: Celíaco, Vegetariano, Vegano, Diabético, Otro..."
                  value={form.dieta}
                  onChange={(e) => setForm({ ...form, dieta: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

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
            </>
          )}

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