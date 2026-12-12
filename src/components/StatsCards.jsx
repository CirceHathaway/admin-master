import { Users, CheckCircle2, Utensils } from "lucide-react";

export function StatsCards({ stats }) {
  const checkInPct =
    stats.totalPersonas > 0
      ? Math.round((stats.ingresados / stats.totalPersonas) * 100)
      : 0;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
        <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase tracking-wider">
          <span>Total Confirmados</span>
          <Users className="w-4 h-4 text-indigo-600" />
        </div>
        <p className="text-2xl font-extrabold text-slate-900 mt-1">{stats.totalPersonas}</p>
        <div className="flex flex-wrap items-center gap-1 mt-2 text-[11px] font-medium">
          <span className="px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200">
            {stats.totalAdultos} adultos
          </span>
          <span className="px-1.5 py-0.5 rounded bg-violet-50 text-violet-700 border border-violet-200">
            {stats.totalJuveniles} juveniles
          </span>
          <span className="px-1.5 py-0.5 rounded bg-fuchsia-50 text-fuchsia-700 border border-fuchsia-200">
            {stats.totalNinos} niños
          </span>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
        <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase tracking-wider">
          <span>Respuestas y Mesas</span>
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
        </div>
        <p className="text-2xl font-extrabold text-slate-900 mt-1">{stats.gruposConfirmados}</p>
        <p className="text-xs text-slate-500 mt-1.5">
          confirmaron · <span className="text-rose-600 font-medium">{stats.gruposAusentes} no asisten</span>
        </p>
        <p className="text-[11px] text-slate-500 mt-0.5">
          {stats.sinMesa > 0 ? `${stats.sinMesa} grupos sin mesa` : "Todas las mesas asignadas"}
        </p>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
        <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase tracking-wider">
          <span>Menús / Catering</span>
          <Utensils className="w-4 h-4 text-amber-600" />
        </div>
        <p className="text-2xl font-extrabold text-slate-900 mt-1">
          {stats.menuCounts.totalConMenu}
          <span className="text-xs font-normal text-slate-400 ml-1.5">
            ({stats.conDieta} con dieta)
          </span>
        </p>
        <p className="text-[11px] text-slate-600 font-medium mt-1.5">
          {stats.menuCounts.Adulto} Ad · {stats.menuCounts.Juvenil} Juv ·{" "}
          {stats.menuCounts.Infantil} Inf · {stats.menuCounts.Especial} Esp
        </p>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
        <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase tracking-wider">
          <span>Ingresados (Check-in)</span>
          <span className="text-xs font-bold text-sky-600">{checkInPct}%</span>
        </div>
        <p className="text-2xl font-extrabold text-slate-900 mt-1">
          {stats.ingresados}{" "}
          <span className="text-sm font-normal text-slate-400">/ {stats.totalPersonas}</span>
        </p>
        <div className="w-full h-2 bg-slate-100 border border-slate-200 rounded-full overflow-hidden mt-2.5">
          <div
            className="h-full bg-sky-500 rounded-full transition-all duration-300"
            style={{ width: `${checkInPct}%` }}
          />
        </div>
      </div>
    </div>
  );
}