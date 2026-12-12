import { Users, CheckCircle2, Utensils } from "lucide-react";

export function StatsCards({ stats }) {
  const checkInPct =
    stats.totalPersonas > 0
      ? Math.round((stats.ingresados / stats.totalPersonas) * 100)
      : 0;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <div className="bg-white rounded-xl border-2 border-slate-700 p-4 shadow-sm">
        <div className="flex items-center justify-between text-slate-600 text-xs font-bold uppercase tracking-wider">
          <span>Total Confirmados</span>
          <Users className="w-4 h-4 text-indigo-600" />
        </div>
        <p className="text-2xl font-extrabold text-slate-900 mt-1">{stats.totalPersonas}</p>
        <div className="flex flex-wrap items-center gap-1 mt-2 text-[11px] font-semibold">
          <span className="px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-800 border border-indigo-300">
            {stats.totalAdultos} adultos
          </span>
          <span className="px-1.5 py-0.5 rounded bg-violet-50 text-violet-800 border border-violet-300">
            {stats.totalJuveniles} juveniles
          </span>
          <span className="px-1.5 py-0.5 rounded bg-fuchsia-50 text-fuchsia-800 border border-fuchsia-300">
            {stats.totalNinos} niños
          </span>
        </div>
      </div>

      <div className="bg-white rounded-xl border-2 border-slate-700 p-4 shadow-sm">
        <div className="flex items-center justify-between text-slate-600 text-xs font-bold uppercase tracking-wider">
          <span>Respuestas y Mesas</span>
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
        </div>
        <p className="text-2xl font-extrabold text-slate-900 mt-1">{stats.gruposConfirmados}</p>
        <p className="text-xs text-slate-600 mt-1.5">
          confirmaron · <span className="text-rose-700 font-semibold">{stats.gruposAusentes} no asisten</span>
        </p>
        <p className="text-[11px] text-slate-600 mt-0.5">
          {stats.sinMesa > 0 ? `${stats.sinMesa} grupos sin mesa` : "Todas las mesas asignadas"}
        </p>
      </div>

      <div className="bg-white rounded-xl border-2 border-slate-700 p-4 shadow-sm">
        <div className="flex items-center justify-between text-slate-600 text-xs font-bold uppercase tracking-wider">
          <span>Menús / Catering</span>
          <Utensils className="w-4 h-4 text-amber-600" />
        </div>
        <p className="text-2xl font-extrabold text-slate-900 mt-1">
          {stats.menuCounts.totalConMenu}
          <span className="text-xs font-medium text-slate-500 ml-1.5">
            ({stats.conDieta} con dieta)
          </span>
        </p>
        <p className="text-[11px] text-slate-700 font-semibold mt-1.5">
          {stats.menuCounts.Adulto} Ad · {stats.menuCounts.Juvenil} Juv ·{" "}
          {stats.menuCounts.Infantil} Inf · {stats.menuCounts.Especial} Esp
        </p>
      </div>

      <div className="bg-white rounded-xl border-2 border-slate-700 p-4 shadow-sm">
        <div className="flex items-center justify-between text-slate-600 text-xs font-bold uppercase tracking-wider">
          <span>Ingresados (Check-in)</span>
          <span className="text-xs font-bold text-sky-700">{checkInPct}%</span>
        </div>
        <p className="text-2xl font-extrabold text-slate-900 mt-1">
          {stats.ingresados}{" "}
          <span className="text-sm font-medium text-slate-500">/ {stats.totalPersonas}</span>
        </p>
        <div className="w-full h-2.5 bg-slate-200 border border-slate-400 rounded-full overflow-hidden mt-2.5">
          <div
            className="h-full bg-sky-600 rounded-full transition-all duration-300"
            style={{ width: `${checkInPct}%` }}
          />
        </div>
      </div>
    </div>
  );
}