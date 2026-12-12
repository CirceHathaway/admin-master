import { useEffect, useState } from "react";
import { onAuthStateChanged, signInAnonymously } from "firebase/auth";
import { getEventFirebase } from "../firebase/eventManager";
import { useGuests } from "../hooks/useGuests";
import { decodeEventPayload } from "../utils/checkInShare";
import { CheckInView } from "./CheckInView";
import { Lock, Eye, EyeOff, UserCheck, AlertCircle } from "lucide-react";

const PORTERO_PASSWORD = "portero";

export function PorteroPortal() {
  const [eventData] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return decodeEventPayload(params.get("e"));
  });

  const storageKey = eventData ? `portero_unlocked_${eventData.id}` : null;

  const [unlocked, setUnlocked] = useState(() => {
    if (!storageKey) return false;
    return sessionStorage.getItem(storageKey) === "1";
  });
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [eventUser, setEventUser] = useState(null);

  useEffect(() => {
    if (!eventData || !unlocked) return;

    try {
      const { auth } = getEventFirebase(eventData);
      const unsub = onAuthStateChanged(auth, (user) => {
        if (user) {
          setEventUser(user);
        } else {
          signInAnonymously(auth).catch(() => {});
        }
      });
      return () => unsub();
    } catch {
      // Continúa con acceso directo si la regla de Firestore lo permite
    }
  }, [eventData, unlocked]);

  const {
    guests,
    stats,
    loading: guestsLoading,
    error: guestsError,
    toggleGroupCheckIn,
    toggleMemberCheckIn,
  } = useGuests(eventData, eventUser, unlocked);

  if (!eventData) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-100 p-4">
        <div className="w-full max-w-md bg-white rounded-2xl border-2 border-slate-700 p-6 text-center space-y-3 shadow-md">
          <AlertCircle className="w-10 h-10 text-rose-500 mx-auto" />
          <h1 className="text-lg font-bold text-slate-900">Enlace de Check-in inválido</h1>
          <p className="text-sm text-slate-600">
            El link está incompleto o vencido. Pedile al organizador que te vuelva a compartir el enlace de recepción.
          </p>
        </div>
      </div>
    );
  }

  const accent = eventData.colorAcento || "#6366f1";

  const handleUnlock = (e) => {
    e.preventDefault();
    if (password.trim().toLowerCase() === PORTERO_PASSWORD) {
      setErrorMsg("");
      setUnlocked(true);
      if (storageKey) {
        sessionStorage.setItem(storageKey, "1");
      }
    } else {
      setErrorMsg("Contraseña incorrecta. Pedile la clave al organizador.");
    }
  };

  if (!unlocked) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-100 p-4">
        <div className="w-full max-w-md bg-white rounded-3xl shadow-lg border-2 border-slate-700 p-7 space-y-5">
          <div className="text-center space-y-2">
            <div
              className="w-12 h-12 rounded-2xl mx-auto flex items-center justify-center text-white shadow-sm"
              style={{ backgroundColor: accent }}
            >
              <Lock className="w-6 h-6" />
            </div>
            <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">
              <UserCheck className="w-3.5 h-3.5" />
              Acceso Recepción / Portero
            </div>
            <h1 className="text-xl font-bold text-slate-900">{eventData.nombre}</h1>
            <p className="text-sm text-slate-500">
              Ingresá la contraseña de recepción para habilitar el control de ingreso.
            </p>
          </div>

          <form onSubmit={handleUnlock} className="space-y-3">
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                required
                autoFocus
                placeholder="Contraseña"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-3.5 pr-10 py-3 rounded-xl border-2 border-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Ocultar contraseña" : "Ver contraseña"}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-md text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            {errorMsg && <p className="text-xs font-medium text-rose-600">{errorMsg}</p>}

            <button
              type="submit"
              className="w-full py-3 rounded-xl text-white font-bold text-sm cursor-pointer shadow-xs"
              style={{ backgroundColor: accent }}
            >
              Ingresar al Check-in
            </button>
          </form>
        </div>
      </div>
    );
  }

  if (guestsError) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-100 p-4">
        <div className="w-full max-w-md bg-white rounded-2xl border-2 border-rose-500 p-6 space-y-2 text-center">
          <AlertCircle className="w-8 h-8 text-rose-500 mx-auto" />
          <h2 className="font-bold text-slate-900">No se pudo cargar la lista</h2>
          <p className="text-xs text-slate-600">
            Verificá que la autenticación anónima esté habilitada en el Firebase de este evento ({guestsError}).
          </p>
        </div>
      </div>
    );
  }

  if (guestsLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-100 text-sm text-slate-500">
        Cargando listado de recepción...
      </div>
    );
  }

  return (
    <CheckInView
      eventName={eventData.nombre}
      accentColor={accent}
      guests={guests}
      stats={stats}
      onToggleGroupCheckIn={toggleGroupCheckIn}
      onToggleMemberCheckIn={toggleMemberCheckIn}
      showBackButton={false}
    />
  );
}