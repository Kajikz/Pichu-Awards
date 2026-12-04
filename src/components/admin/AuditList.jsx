import { History } from "lucide-react";
import { formatDateTime } from "@/lib/format";

const TONES = {
  resultado: "text-[#10B981] border-[#10B981]/40 bg-[#10B981]/10",
  correção: "text-[#F59E0B] border-[#F59E0B]/40 bg-[#F59E0B]/10",
  remoção: "text-[#EF4444] border-[#EF4444]/40 bg-[#EF4444]/10",
  edição: "text-[#00E5FF] border-[#00E5FF]/40 bg-[#00E5FF]/10",
};

export default function AuditList({ logs = [] }) {
  if (!logs.length) {
    return (
      <p className="flex items-center gap-2 rounded-2xl border border-dashed border-white/12 px-5 py-10 text-sm text-white/40">
        <History className="h-4 w-4" /> Nenhuma alteração registrada ainda.
      </p>
    );
  }

  return (
    <ul className="divide-y divide-white/5 overflow-hidden rounded-2xl border border-white/10 bg-[#0D0F13]/80">
      {logs.map((log) => (
        <li key={log.id} className="px-4 py-3">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`rounded-full border px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.16em] ${TONES[log.action] || "text-white/50 border-white/15"}`}
            >
              {log.action}
            </span>
            <span className="text-sm font-semibold text-white">{log.categoryName}</span>
            <span className="ml-auto text-[10px] tabular-nums text-white/30">{formatDateTime(log.at)}</span>
          </div>
          <p className="mt-1 text-xs text-white/50">
            {log.previous ? (
              <>
                <span className="text-white/35 line-through">{log.previous}</span> →{" "}
                <span className="text-[#E6C97E]">{log.next || "removido"}</span>
              </>
            ) : (
              <span className="text-[#E6C97E]">{log.next || "—"}</span>
            )}
            <span className="ml-2 text-white/25">por {log.actor}</span>
          </p>
        </li>
      ))}
    </ul>
  );
}