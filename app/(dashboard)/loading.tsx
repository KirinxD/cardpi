export default function DashboardLoading() {
  return (
    <div className="flex flex-col items-center justify-center py-24 gap-4">
      <div className="text-cyan-400 text-lg animate-pulse">
        CARGANDO...
      </div>
      <div className="w-32 h-4 border border-cyan-400/40 relative overflow-hidden">
        <div className="bg-cyan-400 h-full w-1/3 animate-ping" />
      </div>
    </div>
  );
}
