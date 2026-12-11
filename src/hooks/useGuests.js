import { useEffect, useState, useMemo } from "react";
import {
  collection,
  onSnapshot,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  serverTimestamp,
} from "firebase/firestore";
import { getEventFirebase } from "../firebase/eventManager";

export const MENU_OPTIONS = ["Adulto", "Juvenil", "Infantil"];

export function normalizeMesaValue(raw) {
  const clean = String(raw || "").trim();
  if (!clean) return "";
  if (/^(p|principal|mesa\s*p|mesa\s*principal)$/i.test(clean)) return "P";
  const mesaNumMatch = clean.match(/^mesa\s+(\d+)$/i);
  if (mesaNumMatch) return mesaNumMatch[1];
  return clean;
}

export function formatMesaTitle(mesaKey) {
  const clean = normalizeMesaValue(mesaKey);
  if (!clean) return "";
  if (clean === "P") return "Mesa Principal";
  if (/^\d+$/.test(clean)) return `Mesa ${clean}`;
  return clean;
}

function parseAsistencia(val) {
  if (typeof val === "boolean") return val ? "si" : "no";
  const str = String(val ?? "").trim().toLowerCase();
  if (["si", "sí", "true", "confirmado", "confirma", "asiste", "asistiré", "1"].includes(str)) {
    return "si";
  }
  return "no";
}

function normalizeDieta(val) {
  const clean = String(val ?? "").trim();
  const emptyValues = [
    "ninguna",
    "ninguno",
    "no",
    "nada",
    "normal",
    "sin restricciones",
    "sin restriccion",
    "sin restricción",
    "-",
    "n/a",
    "na",
  ];
  return emptyValues.includes(clean.toLowerCase()) ? "" : clean;
}

function pickFirstValue(data, candidates) {
  for (const key of candidates) {
    if (key && data[key] !== undefined && data[key] !== null && String(data[key]).trim() !== "") {
      return { key, value: data[key] };
    }
  }
  return { key: candidates[0], value: "" };
}

function extractNombre(data, configuredKey) {
  const candidates = [
    configuredKey,
    "nombreCompleto",
    "nombre_completo",
    "nombreApellido",
    "nombre_apellido",
    "nombreYApellido",
    "invitado",
    "fullName",
    "name",
    "nombre",
  ];

  const found = pickFirstValue(data, candidates);

  const apellido = data.apellido || data.apellidos || data.lastName || "";
  if (found.value) {
    const base = String(found.value).trim();
    const ap = String(apellido).trim();
    if (ap && !base.toLowerCase().includes(ap.toLowerCase())) {
      return { key: found.key, value: `${base} ${ap}` };
    }
    return { key: found.key, value: base };
  }

  const fuzzyKey = Object.keys(data).find((k) => /nom|name|invit/i.test(k));
  if (fuzzyKey && data[fuzzyKey]) {
    return { key: fuzzyKey, value: String(data[fuzzyKey]).trim() };
  }

  return { key: configuredKey || "nombre", value: "Sin nombre" };
}

export function buildDefaultIntegrantes(
  nombreGrupo,
  adultos,
  ninos,
  defaultMesa = "",
  defaultCheckIn = false,
  defaultCheckInHora = null
) {
  const total = Math.max(1, Number(adultos || 0) + Number(ninos || 0));
  const splitNames = String(nombreGrupo || "")
    .split(/[,;]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const cleanMesa = normalizeMesaValue(defaultMesa);

  return Array.from({ length: total }, (_, idx) => {
    let personName = splitNames[idx];
    if (!personName) {
      if (splitNames.length === 1 && total > 1) {
        personName = `${splitNames[0]} (Acompañante ${idx + 1})`;
      } else {
        personName = `Invitado ${idx + 1}`;
      }
    }

    return {
      id: `m_${Date.now()}_${idx}`,
      nombre: personName,
      mesa: cleanMesa,
      menu: "",
      checkIn: Boolean(defaultCheckIn),
      checkInHora: defaultCheckIn ? defaultCheckInHora || null : null,
    };
  });
}

export function useGuests(activeEvent, eventUser) {
  const [guests, setGuests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!activeEvent || !eventUser) {
      setGuests([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    const { db } = getEventFirebase(activeEvent);
    const colRef = collection(db, activeEvent.coleccion);
    const c = activeEvent.campos || {};

    const unsubscribe = onSnapshot(
      colRef,
      (snapshot) => {
        const list = snapshot.docs.map((d) => {
          const data = d.data();

          const nombreInfo = extractNombre(data, c.nombre);
          const asistenciaInfo = pickFirstValue(data, [
            c.asistencia,
            "asistencia",
            "confirma",
            "confirmacion",
            "asiste",
            "estado",
          ]);
          const dietaInfo = pickFirstValue(data, [
            c.dieta,
            "dieta",
            "menuEspecial",
            "menu_especial",
            "menu",
            "restricciones",
            "restriccionAlimenticia",
            "alergias",
          ]);
          const comentariosInfo = pickFirstValue(data, [
            c.comentarios,
            "comentarios",
            "comentario",
            "mensaje",
            "notas",
            "observaciones",
          ]);

          const asistencia = parseAsistencia(asistenciaInfo.value);

          const adultosKey = [c.adultos, "adultos", "cantidadAdultos", "mayores"].find(
            (k) => k && data[k] !== undefined
          );
          const ninosKey = [c.ninos, "niños", "ninos", "cantidadNinos", "menores"].find(
            (k) => k && data[k] !== undefined
          );

          const hasFamilyCounts = adultosKey !== undefined || ninosKey !== undefined;
          const adultos = hasFamilyCounts
            ? Number(data[adultosKey] || 0)
            : asistencia === "si"
            ? 1
            : 0;
          const ninos = hasFamilyCounts ? Number(data[ninosKey] || 0) : 0;

          const integrantes = Array.isArray(data.integrantes)
            ? data.integrantes.map((m, idx) => ({
                id: m.id || `m_${d.id}_${idx}`,
                nombre: String(m.nombre || `Invitado ${idx + 1}`).trim(),
                mesa: normalizeMesaValue(m.mesa),
                menu: MENU_OPTIONS.includes(m.menu) ? m.menu : "",
                checkIn: Boolean(m.checkIn),
                checkInHora: m.checkInHora ?? null,
              }))
            : [];

          const totalPersonas =
            integrantes.length > 0 ? integrantes.length : adultos + ninos;

          const groupCheckIn =
            integrantes.length > 0
              ? integrantes.every((m) => m.checkIn)
              : Boolean(data.checkIn);

          return {
            id: d.id,
            nombre: nombreInfo.value,
            asistencia,
            adultos,
            ninos,
            totalPersonas,
            dieta: normalizeDieta(dietaInfo.value),
            comentarios: String(comentariosInfo.value || ""),
            mesa: normalizeMesaValue(data.mesa),
            checkIn: groupCheckIn,
            checkInHora: data.checkInHora ?? null,
            integrantes,
            _keys: {
              nombre: nombreInfo.key || c.nombre || "nombre",
              asistencia: asistenciaInfo.key || c.asistencia || "asistencia",
              adultos: adultosKey || c.adultos || "adultos",
              ninos: ninosKey || c.ninos || "niños",
              dieta: dietaInfo.key || c.dieta || "dieta",
              comentarios: comentariosInfo.key || c.comentarios || "comentarios",
            },
          };
        });

        list.sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
        setGuests(list);
        setLoading(false);
      },
      (err) => {
        setError(err.message);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [activeEvent, eventUser]);

  const stats = useMemo(() => {
    const confirmados = guests.filter((g) => g.asistencia === "si");
    const ausentes = guests.filter((g) => g.asistencia === "no");
    const totalAdultos = confirmados.reduce((acc, g) => acc + g.adultos, 0);
    const totalNinos = confirmados.reduce((acc, g) => acc + g.ninos, 0);
    const totalPersonas = confirmados.reduce((acc, g) => acc + g.totalPersonas, 0);
    const conDieta = confirmados.filter((g) => g.dieta && g.dieta.trim() !== "").length;

    const sinMesa = confirmados.filter((g) => {
      if (g.integrantes.length > 0) {
        return g.integrantes.some((m) => !m.mesa);
      }
      return !g.mesa;
    }).length;

    const ingresados = confirmados.reduce((acc, g) => {
      if (g.integrantes.length > 0) {
        return acc + g.integrantes.filter((m) => m.checkIn).length;
      }
      return acc + (g.checkIn ? g.totalPersonas : 0);
    }, 0);

    const menuCounts = { Adulto: 0, Juvenil: 0, Infantil: 0, totalConMenu: 0 };
    confirmados.forEach((g) => {
      g.integrantes.forEach((m) => {
        if (m.menu && menuCounts[m.menu] !== undefined) {
          menuCounts[m.menu] += 1;
          menuCounts.totalConMenu += 1;
        }
      });
    });

    return {
      totalRegistros: guests.length,
      gruposConfirmados: confirmados.length,
      gruposAusentes: ausentes.length,
      totalPersonas,
      totalAdultos,
      totalNinos,
      conDieta,
      sinMesa,
      ingresados,
      menuCounts,
    };
  }, [guests]);

  // Check-in grupal (marca/desmarca a todo el grupo junto)
  const toggleCheckIn = async (guest) => {
    const { db } = getEventFirebase(activeEvent);
    const now = new Date().toLocaleTimeString("es-AR", {
      hour: "2-digit",
      minute: "2-digit",
    });

    if (guest.integrantes && guest.integrantes.length > 0) {
      const allIn = guest.integrantes.every((m) => m.checkIn);
      const nextState = !allIn;
      const updatedIntegrantes = guest.integrantes.map((m) => ({
        ...m,
        checkIn: nextState,
        checkInHora: nextState ? m.checkInHora || now : null,
      }));

      await updateDoc(doc(db, activeEvent.coleccion, guest.id), {
        checkIn: nextState,
        checkInHora: nextState ? guest.checkInHora || now : null,
        integrantes: updatedIntegrantes,
      });
    } else {
      const nextState = !guest.checkIn;
      await updateDoc(doc(db, activeEvent.coleccion, guest.id), {
        checkIn: nextState,
        checkInHora: nextState ? now : null,
      });
    }
  };

  // Check-in individual (marca/desmarca a una sola persona dentro del grupo)
  const toggleMemberCheckIn = async (guest, memberId) => {
    const { db } = getEventFirebase(activeEvent);
    const now = new Date().toLocaleTimeString("es-AR", {
      hour: "2-digit",
      minute: "2-digit",
    });

    const updatedIntegrantes = (guest.integrantes || []).map((m) => {
      if (m.id !== memberId) return m;
      const next = !m.checkIn;
      return {
        ...m,
        checkIn: next,
        checkInHora: next ? now : null,
      };
    });

    const allIn =
      updatedIntegrantes.length > 0 && updatedIntegrantes.every((m) => m.checkIn);
    const anyIn = updatedIntegrantes.some((m) => m.checkIn);

    await updateDoc(doc(db, activeEvent.coleccion, guest.id), {
      integrantes: updatedIntegrantes,
      checkIn: allIn,
      checkInHora: allIn ? guest.checkInHora || now : anyIn ? guest.checkInHora : null,
    });
  };

  // Asignar mesa a todo el grupo
  const updateMesa = async (guestId, mesa) => {
    const { db } = getEventFirebase(activeEvent);
    const cleanMesa = normalizeMesaValue(mesa);
    await updateDoc(doc(db, activeEvent.coleccion, guestId), { mesa: cleanMesa });
  };

  // Asignar mesa a un integrante individual del grupo
  const updateMemberMesa = async (guest, memberId, mesa) => {
    const { db } = getEventFirebase(activeEvent);
    const cleanMesa = normalizeMesaValue(mesa);
    const updatedIntegrantes = (guest.integrantes || []).map((m) =>
      m.id === memberId ? { ...m, mesa: cleanMesa } : m
    );
    await updateDoc(doc(db, activeEvent.coleccion, guest.id), {
      integrantes: updatedIntegrantes,
    });
  };

  const saveGuest = async (guestData, guestId = null) => {
    const { db } = getEventFirebase(activeEvent);
    const existing = guestId ? guests.find((g) => g.id === guestId) : null;
    const k = existing?._keys || activeEvent.campos || {};

    const cleanIntegrantes = Array.isArray(guestData.integrantes)
      ? guestData.integrantes.map((m, idx) => ({
          id: m.id || `m_${Date.now()}_${idx}`,
          nombre: String(m.nombre || `Invitado ${idx + 1}`).trim(),
          mesa: normalizeMesaValue(m.mesa),
          menu: MENU_OPTIONS.includes(m.menu) ? m.menu : "",
          checkIn: Boolean(m.checkIn),
          checkInHora: m.checkIn ? m.checkInHora || null : null,
        }))
      : [];

    const payload = {
      [k.nombre || "nombre"]: guestData.nombre,
      [k.asistencia || "asistencia"]: guestData.asistencia,
      [k.adultos || "adultos"]: Number(guestData.adultos || 0),
      [k.ninos || "niños"]: Number(guestData.ninos || 0),
      [k.dieta || "dieta"]: normalizeDieta(guestData.dieta),
      [k.comentarios || "comentarios"]: guestData.comentarios || "",
      mesa: normalizeMesaValue(guestData.mesa),
      integrantes: cleanIntegrantes,
    };

    if (cleanIntegrantes.length > 0) {
      payload.checkIn = cleanIntegrantes.every((m) => m.checkIn);
    }

    if (guestId) {
      await updateDoc(doc(db, activeEvent.coleccion, guestId), payload);
    } else {
      await addDoc(collection(db, activeEvent.coleccion), {
        ...payload,
        checkIn: false,
        checkInHora: null,
        createdAt: serverTimestamp(),
      });
    }
  };

  const deleteGuest = async (guestId) => {
    const { db } = getEventFirebase(activeEvent);
    await deleteDoc(doc(db, activeEvent.coleccion, guestId));
  };

  return {
    guests,
    stats,
    loading,
    error,
    toggleCheckIn,
    toggleMemberCheckIn,
    updateMesa,
    updateMemberMesa,
    saveGuest,
    deleteGuest,
  };
}