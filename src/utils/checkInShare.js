export function encodeEventPayload(activeEvent) {
  const minimal = {
    id: activeEvent.id || "checkin_event",
    nombre: activeEvent.nombre || "Evento",
    fecha: activeEvent.fecha || "",
    colorAcento: activeEvent.colorAcento || "#6366f1",
    coleccion: activeEvent.coleccion || "invitados",
    firebaseConfig: activeEvent.firebaseConfig,
    campos: activeEvent.campos || {},
  };

  const json = JSON.stringify(minimal);
  const bytes = new TextEncoder().encode(json);
  let binary = "";
  bytes.forEach((b) => {
    binary += String.fromCharCode(b);
  });

  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

export function decodeEventPayload(encoded) {
  try {
    if (!encoded) return null;
    let base64 = encoded.replace(/-/g, "+").replace(/_/g, "/");
    while (base64.length % 4) base64 += "=";

    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }

    const json = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(json);
    if (!parsed || !parsed.firebaseConfig || !parsed.coleccion) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function buildCheckInShareUrl(activeEvent) {
  const token = encodeEventPayload(activeEvent);
  const url = new URL(window.location.origin + window.location.pathname);
  url.searchParams.set("modo", "checkin");
  url.searchParams.set("e", token);
  return url.toString();
}