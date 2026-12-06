interface LogsPanelProps {
  logs: Array<{ t: number; msg: string }>;
}

export function LogsPanel({ logs }: LogsPanelProps) {
  if (logs.length === 0) {
    return (
      <div className="rounded-2xl bg-slate-950/90 border border-slate-800 p-4 max-h-80 overflow-y-auto font-mono text-xs">
        <div className="text-slate-500">Chưa có nhật ký.</div>
      </div>
    );
  }

  return (
    <div className="rounded-2xl bg-slate-950/90 border border-slate-800 p-4 max-h-80 overflow-y-auto font-mono text-xs space-y-1.5">
      {logs
        .slice()
        .reverse()
        .map((l, i) => (
          <div key={i} className="text-slate-300">
            <span className="text-slate-500 mr-2">
              [{new Date(l.t).toLocaleTimeString('vi-VN')}]
            </span>
            {l.msg}
          </div>
        ))}
    </div>
  );
}
