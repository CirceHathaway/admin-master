import XLSX from "xlsx-js-style";
import { formatMesaTitle, normalizeMesaValue } from "../hooks/useGuests";

const THIN_BORDER = {
  top: { style: "thin", color: { rgb: "94A3B8" } },
  bottom: { style: "thin", color: { rgb: "94A3B8" } },
  left: { style: "thin", color: { rgb: "94A3B8" } },
  right: { style: "thin", color: { rgb: "94A3B8" } },
};

const HEADER_BORDER = {
  top: { style: "medium", color: { rgb: "1E293B" } },
  bottom: { style: "medium", color: { rgb: "1E293B" } },
  left: { style: "thin", color: { rgb: "475569" } },
  right: { style: "thin", color: { rgb: "475569" } },
};

const GROUP_BANNER_BORDER = {
  top: { style: "medium", color: { rgb: "334155" } },
  bottom: { style: "thin", color: { rgb: "334155" } },
  left: { style: "thin", color: { rgb: "64748B" } },
  right: { style: "thin", color: { rgb: "64748B" } },
};

const HEADER_STYLE = {
  font: { bold: true, color: { rgb: "FFFFFF" }, sz: 11 },
  fill: { fgColor: { rgb: "1E293B" } },
  border: HEADER_BORDER,
  alignment: { horizontal: "center", vertical: "center", wrapText: true },
};

const TOTAL_ROW_STYLE = {
  font: { bold: true, color: { rgb: "0F172A" }, sz: 11 },
  fill: { fgColor: { rgb: "E2E8F0" } },
  border: HEADER_BORDER,
  alignment: { horizontal: "center", vertical: "center", wrapText: true },
};

function makeCell(value, style = {}) {
  return {
    v: value ?? "",
    t: typeof value === "number" ? "n" : "s",
    s: style,
  };
}

function dataCellStyle(align = "left", zebra = false) {
  return {
    font: { color: { rgb: "0F172A" }, sz: 10 },
    fill: { fgColor: { rgb: zebra ? "F8FAFC" : "FFFFFF" } },
    border: THIN_BORDER,
    alignment: { horizontal: align, vertical: "center", wrapText: true },
  };
}

function compareMesaKeys(a, b) {
  if (a === b) return 0;
  if (!a) return 1;
  if (!b) return -1;
  if (a === "P") return -1;
  if (b === "P") return 1;
  return a.localeCompare(b, "es", { numeric: true });
}

function formatMenuWithRestriction(menu, dieta) {
  if (!menu) return "-";
  if (menu === "Especial") {
    return dieta && dieta !== "-" ? `Especial (${dieta})` : "Especial";
  }
  return menu;
}

function extractIndividualPeople(guest) {
  const defaultMesa = normalizeMesaValue(guest.mesa);
  const hasInvitationSpecial = Boolean(guest.dieta && guest.dieta.trim() !== "");

  if (Array.isArray(guest.integrantes) && guest.integrantes.length > 0) {
    return guest.integrantes.map((m, idx) => ({
      nombre: String(m.nombre || `Invitado ${idx + 1}`).trim(),
      mesaKey: normalizeMesaValue(m.mesa || defaultMesa),
      menu: m.menu || "",
    }));
  }

  const total = Math.max(
    1,
    Number(guest.totalPersonas || 0) ||
      Number(guest.adultos || 0) +
        Number(guest.juveniles || 0) +
        Number(guest.ninos || 0)
  );

  const rawName = String(guest.nombre || "").trim();
  const splitNames = rawName
    .split(/[,;\n]+|\s+(?:y|e|&)\s+/i)
    .map((s) => s.trim())
    .filter(Boolean);

  return Array.from({ length: total }, (_, idx) => {
    let personName = splitNames[idx];
    if (!personName) {
      if (splitNames.length >= 1 && total > 1) {
        personName = `${splitNames[0]} (Acompañante ${idx + 1})`;
      } else {
        personName = `Invitado ${idx + 1}`;
      }
    }

    return {
      nombre: personName,
      mesaKey: defaultMesa,
      menu: idx === 0 && hasInvitationSpecial ? "Especial" : "",
    };
  });
}

function buildGroupNamesCell(guest, people) {
  const dieta = guest.dieta || "";
  if (people.length <= 1) {
    const m = people[0]?.menu;
    const tag = m ? ` (${formatMenuWithRestriction(m, dieta)})` : "";
    return `${people[0]?.nombre || guest.nombre}${tag}`;
  }

  return people
    .map((p) => {
      if (!p.menu) return p.nombre;
      return `${p.nombre} (${formatMenuWithRestriction(p.menu, dieta)})`;
    })
    .join("\n");
}

function buildGroupMesasCell(guest, people) {
  if (guest.asistencia !== "si") return "-";

  const uniqueMesas = [
    ...new Set(people.map((p) => formatMesaTitle(p.mesaKey)).filter(Boolean)),
  ];

  if (people.length <= 1 || uniqueMesas.length <= 1) {
    return uniqueMesas[0] || "Sin asignar";
  }

  return people
    .map((p) => `${p.nombre}: ${formatMesaTitle(p.mesaKey) || "Sin asignar"}`)
    .join("\n");
}

function summarizeMenuCounts(items) {
  const counts = {};
  items.forEach((it) => {
    if (it.rawMenu) {
      counts[it.rawMenu] = (counts[it.rawMenu] || 0) + 1;
    }
  });
  const entries = Object.entries(counts);
  if (entries.length === 0) return "";
  return entries.map(([k, v]) => `${v} ${k}`).join(" · ");
}

export function exportGuestsToExcel(guests, eventName = "Invitados") {
  let grandTotalInvitados = 0;
  let grandTotalAdultos = 0;
  let grandTotalJuveniles = 0;
  let grandTotalNinos = 0;

  const preparedGroups = guests.map((g) => {
    const confirmed = g.asistencia === "si";
    const people = extractIndividualPeople(g);

    const totalGrupo = confirmed ? people.length : 0;
    const juvenilesGrupo = confirmed ? Number(g.juveniles || 0) : 0;
    const ninosGrupo = confirmed ? Number(g.ninos || 0) : 0;
    const adultosGrupo = confirmed
      ? Math.max(0, totalGrupo - juvenilesGrupo - ninosGrupo)
      : 0;

    if (confirmed) {
      grandTotalInvitados += totalGrupo;
      grandTotalAdultos += adultosGrupo;
      grandTotalJuveniles += juvenilesGrupo;
      grandTotalNinos += ninosGrupo;
    }

    return {
      guest: g,
      confirmed,
      people,
      totalGrupo,
      adultosGrupo,
      juvenilesGrupo,
      ninosGrupo,
    };
  });

  const workbook = XLSX.utils.book_new();

  // =========================================================
  // PESTAÑA 1: Resumen por Grupo
  // =========================================================
  const groupHeaders = [
    "Nombre/Grupo",
    "Asistencia",
    "Adultos",
    "Juveniles",
    "Niños",
    "Total personas por grupo",
    "Mesa del grupo e individual",
    "Restricción Alimenticia",
    "Comentarios",
    "Total de invitados",
    "Total de adultos",
    "Total Juveniles",
    "Total de Niños",
  ];

  const groupAoA = [groupHeaders.map((h) => makeCell(h, HEADER_STYLE))];
  const groupRowHeights = [{ hpt: 28 }];

  preparedGroups.forEach((item, idx) => {
    const zebra = idx % 2 === 1;
    groupAoA.push([
      makeCell(buildGroupNamesCell(item.guest, item.people), dataCellStyle("left", zebra)),
      makeCell(item.confirmed ? "Confirmado" : "No asiste", dataCellStyle("center", zebra)),
      makeCell(item.adultosGrupo, dataCellStyle("center", zebra)),
      makeCell(item.juvenilesGrupo, dataCellStyle("center", zebra)),
      makeCell(item.ninosGrupo, dataCellStyle("center", zebra)),
      makeCell(item.totalGrupo, dataCellStyle("center", zebra)),
      makeCell(buildGroupMesasCell(item.guest, item.people), dataCellStyle("left", zebra)),
      makeCell(item.guest.dieta || "-", dataCellStyle("left", zebra)),
      makeCell(item.guest.comentarios || "-", dataCellStyle("left", zebra)),
      makeCell(idx === 0 ? grandTotalInvitados : "", dataCellStyle("center", zebra)),
      makeCell(idx === 0 ? grandTotalAdultos : "", dataCellStyle("center", zebra)),
      makeCell(idx === 0 ? grandTotalJuveniles : "", dataCellStyle("center", zebra)),
      makeCell(idx === 0 ? grandTotalNinos : "", dataCellStyle("center", zebra)),
    ]);
    groupRowHeights.push({ hpt: Math.max(22, item.people.length * 17) });
  });

  if (preparedGroups.length > 0) {
    groupAoA.push([
      makeCell("TOTAL CONFIRMADOS", {
        ...TOTAL_ROW_STYLE,
        alignment: { horizontal: "left", vertical: "center" },
      }),
      makeCell("", TOTAL_ROW_STYLE),
      makeCell(grandTotalAdultos, TOTAL_ROW_STYLE),
      makeCell(grandTotalJuveniles, TOTAL_ROW_STYLE),
      makeCell(grandTotalNinos, TOTAL_ROW_STYLE),
      makeCell(grandTotalInvitados, TOTAL_ROW_STYLE),
      makeCell("", TOTAL_ROW_STYLE),
      makeCell("", TOTAL_ROW_STYLE),
      makeCell("", TOTAL_ROW_STYLE),
      makeCell(grandTotalInvitados, TOTAL_ROW_STYLE),
      makeCell(grandTotalAdultos, TOTAL_ROW_STYLE),
      makeCell(grandTotalJuveniles, TOTAL_ROW_STYLE),
      makeCell(grandTotalNinos, TOTAL_ROW_STYLE),
    ]);
    groupRowHeights.push({ hpt: 26 });
  }

  const wsGroups = XLSX.utils.aoa_to_sheet(groupAoA);
  wsGroups["!cols"] = [
    { wch: 38 },
    { wch: 15 },
    { wch: 11 },
    { wch: 12 },
    { wch: 11 },
    { wch: 24 },
    { wch: 32 },
    { wch: 24 },
    { wch: 28 },
    { wch: 18 },
    { wch: 17 },
    { wch: 17 },
    { wch: 16 },
  ];
  wsGroups["!rows"] = groupRowHeights;
  XLSX.utils.book_append_sheet(workbook, wsGroups, "Resumen por Grupo");

  // =========================================================
  // Prepara listado individual de confirmados (Pestañas 2 y 3)
  // =========================================================
  const individualItems = [];
  preparedGroups
    .filter((item) => item.confirmed)
    .forEach((item, groupOrder) => {
      const dieta = item.guest.dieta || "-";
      const comentarios = item.guest.comentarios || "-";

      item.people.forEach((person, memberOrder) => {
        individualItems.push({
          mesaSort: person.mesaKey,
          groupOrder,
          memberOrder,
          invitado: person.nombre,
          grupo: item.guest.nombre,
          mesa: formatMesaTitle(person.mesaKey) || "Sin asignar",
          rawMenu: person.menu || "",
          menuDisplay: formatMenuWithRestriction(person.menu, item.guest.dieta),
          dieta,
          comentarios,
        });
      });
    });

  individualItems.sort((a, b) => {
    const cmpMesa = compareMesaKeys(a.mesaSort, b.mesaSort);
    if (cmpMesa !== 0) return cmpMesa;
    if (a.groupOrder !== b.groupOrder) return a.groupOrder - b.groupOrder;
    return a.memberOrder - b.memberOrder;
  });

  // =========================================================
  // PESTAÑA 2: Detalle Individual
  // =========================================================
  const indHeaders = [
    "Invitado",
    "Mesa",
    "Tipo de Menú",
    "Restricción Alimenticia",
    "Comentarios",
  ];

  const indAoA = [indHeaders.map((h) => makeCell(h, HEADER_STYLE))];
  const indRowHeights = [{ hpt: 28 }];

  if (individualItems.length === 0) {
    indAoA.push([
      makeCell("Sin invitados confirmados", dataCellStyle("left", false)),
      makeCell("-", dataCellStyle("center", false)),
      makeCell("-", dataCellStyle("center", false)),
      makeCell("-", dataCellStyle("left", false)),
      makeCell("-", dataCellStyle("left", false)),
    ]);
    indRowHeights.push({ hpt: 22 });
  } else {
    individualItems.forEach((row, idx) => {
      const zebra = idx % 2 === 1;
      indAoA.push([
        makeCell(row.invitado, dataCellStyle("left", zebra)),
        makeCell(row.mesa, dataCellStyle("center", zebra)),
        makeCell(row.menuDisplay, dataCellStyle("center", zebra)),
        makeCell(row.dieta, dataCellStyle("left", zebra)),
        makeCell(row.comentarios, dataCellStyle("left", zebra)),
      ]);
      indRowHeights.push({ hpt: 22 });
    });
  }

  const wsIndividual = XLSX.utils.aoa_to_sheet(indAoA);
  wsIndividual["!cols"] = [
    { wch: 32 },
    { wch: 18 },
    { wch: 24 },
    { wch: 26 },
    { wch: 34 },
  ];
  wsIndividual["!rows"] = indRowHeights;
  XLSX.utils.book_append_sheet(workbook, wsIndividual, "Detalle Individual");

  // =========================================================
  // PESTAÑA 3: Grupo de Mesas
  // =========================================================
  const mesasMap = new Map();
  individualItems.forEach((item) => {
    const key = item.mesaSort || "";
    if (!mesasMap.has(key)) mesasMap.set(key, []);
    mesasMap.get(key).push(item);
  });

  const sortedMesaEntries = Array.from(mesasMap.entries()).sort(([a], [b]) =>
    compareMesaKeys(a, b)
  );

  const mesaGroupHeaders = [
    "Mesa",
    "Invitado",
    "Tipo de Menú",
    "Restricción Alimenticia",
    "Comentarios",
  ];

  const mesaGroupAoA = [mesaGroupHeaders.map((h) => makeCell(h, HEADER_STYLE))];
  const mesaGroupHeights = [{ hpt: 28 }];

  if (sortedMesaEntries.length === 0) {
    mesaGroupAoA.push([
      makeCell("Sin invitados confirmados", dataCellStyle("left", false)),
      makeCell("-", dataCellStyle("left", false)),
      makeCell("-", dataCellStyle("center", false)),
      makeCell("-", dataCellStyle("left", false)),
      makeCell("-", dataCellStyle("left", false)),
    ]);
    mesaGroupHeights.push({ hpt: 22 });
  } else {
    sortedMesaEntries.forEach(([mesaKey, members], blockIdx) => {
      if (blockIdx > 0) {
        mesaGroupAoA.push(["", "", "", "", ""]);
        mesaGroupHeights.push({ hpt: 12 });
      }

      const mesaTitle = formatMesaTitle(mesaKey) || "Sin asignar";
      const isPrincipal = mesaKey === "P";
      const isUnassigned = !mesaKey;
      const menuResume = summarizeMenuCounts(members);

      const bannerBg = isPrincipal
        ? "FEF3C7"
        : isUnassigned
        ? "F1F5F9"
        : "E0E7FF";
      const bannerColor = isPrincipal
        ? "78350F"
        : isUnassigned
        ? "334155"
        : "1E1B4B";

      const bannerStyleLeft = {
        font: { bold: true, color: { rgb: bannerColor }, sz: 11 },
        fill: { fgColor: { rgb: bannerBg } },
        border: GROUP_BANNER_BORDER,
        alignment: { horizontal: "left", vertical: "center" },
      };
      const bannerStyleCenter = {
        ...bannerStyleLeft,
        alignment: { horizontal: "center", vertical: "center" },
      };

      mesaGroupAoA.push([
        makeCell(mesaTitle.toUpperCase(), bannerStyleCenter),
        makeCell(
          `Total: ${members.length} ${members.length === 1 ? "persona" : "personas"}`,
          bannerStyleLeft
        ),
        makeCell(menuResume || "-", bannerStyleCenter),
        makeCell("", bannerStyleLeft),
        makeCell("", bannerStyleLeft),
      ]);
      mesaGroupHeights.push({ hpt: 25 });

      members.forEach((m, mIdx) => {
        const zebra = mIdx % 2 === 1;
        mesaGroupAoA.push([
          makeCell(mesaTitle, dataCellStyle("center", zebra)),
          makeCell(m.invitado, dataCellStyle("left", zebra)),
          makeCell(m.menuDisplay, dataCellStyle("center", zebra)),
          makeCell(m.dieta, dataCellStyle("left", zebra)),
          makeCell(m.comentarios, dataCellStyle("left", zebra)),
        ]);
        mesaGroupHeights.push({ hpt: 21 });
      });
    });
  }

  const wsMesaGroups = XLSX.utils.aoa_to_sheet(mesaGroupAoA);
  wsMesaGroups["!cols"] = [
    { wch: 20 },
    { wch: 32 },
    { wch: 24 },
    { wch: 26 },
    { wch: 32 },
  ];
  wsMesaGroups["!rows"] = mesaGroupHeights;
  XLSX.utils.book_append_sheet(workbook, wsMesaGroups, "Grupo de Mesas");

  const safeName = eventName.replace(/[^a-zA-Z0-9_-]/g, "_");
  const fecha = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(workbook, `${safeName}_${fecha}.xlsx`);
}