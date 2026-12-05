import { Check, ChevronDown, Clock3, Trophy, X } from "lucide-react";
import Avatar from "@/components/shared/Avatar";
import GameCover from "@/components/shared/GameCover";
import { cn } from "@/lib/utils";
import { formatTime } from "@/lib/format";

function VoterAvatars({ voters = [], size = "sm", emptyLabel = "—", max = 8 }) {
  if (!voters.length) {
    return <span className="text-[11px] text-white/30">{emptyLabel}</span>;
  }
  const shown = voters.slice(0, max);
  const rest = voters.length - shown.length;
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {shown.map((voter) => (
        <span key={voter.userId} className="relative">
          <Avatar
            name={voter.name}
            src={voter.avatar_url}
            size={size}
            title={voter.name}
            className={cn("ring-1 ring-[#0D0F13]", voter.isMe && "border-[#00E5FF]/60")}
          />
        </span>
      ))}
      {rest > 0 && <span className="text-[11px] text-white/40">+{rest}</span>}
    </div>
  );
}

function WinnerBlock({ result }) {
  if (!result.announced || !result.winner) {
    return (
      <div className="flex min-w-0 items-center gap-3">
        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-dashed border-white/15 bg-white/[0.03] text-white/25">
          <Clock3 className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-white/35">Vencedor</p>
          <p className="mt-1 text-sm font-medium text-white/45">Aguardando resultado</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-w-0 items-center gap-3">
      <GameCover
        name={result.winner.name}
        imageUrl={result.winner.image_url}
        className="h-14 w-20 shrink-0 rounded-xl border border-[#E6C97E]/25"
        overlay={false}
      />
      <div className="min-w-0">
        <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#E6C97E]/80">
          <Trophy className="h-3 w-3" /> Vencedor
        </p>
        <p className="mt-1 truncate font-display text-base font-bold text-white sm:text-lg">{result.winner.name}</p>
        {result.winner.subtitle && <p className="truncate text-[11px] text-white/40">{result.winner.subtitle}</p>}
      </div>
    </div>
  );
}

function NomineeCard({ nominee, announced, canSeeOthers }) {
  const winner = announced && nominee.isWinner;
  const loser = announced && !nominee.isWinner;

  return (
    <div
      className={cn(
        "overflow-hidden rounded-xl border bg-white/[0.02]",
        winner ? "border-[#10B981]/40 bg-[#10B981]/[0.05]" : "border-white/[0.08]",
      )}
    >
      <div className="flex gap-3 p-3">
        <GameCover
          name={nominee.name}
          imageUrl={nominee.image_url}
          className={cn(
            "h-20 w-20 shrink-0 rounded-lg border",
            winner ? "border-[#10B981]/35" : "border-white/10",
          )}
          overlay={false}
        />
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-white">{nominee.name}</p>
              {nominee.subtitle && <p className="truncate text-[11px] text-white/40">{nominee.subtitle}</p>}
            </div>
            {winner && (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#10B981]/30 bg-[#10B981]/10 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.14em] text-[#6EE7B7]">
                <Check className="h-3 w-3" /> Vencedor
              </span>
            )}
            {loser && (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-white/10 bg-white/[0.03] px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.14em] text-white/30">
                <X className="h-3 w-3" /> Não levou
              </span>
            )}
          </div>

          <div className="mt-3">
            <p className="mb-1.5 text-[9px] font-semibold uppercase tracking-[0.16em] text-white/35">
              Votaram ({nominee.votes.length})
            </p>
            <VoterAvatars
              voters={nominee.votes}
              emptyLabel={canSeeOthers ? "Ninguém votou" : "Envie seus palpites para ver"}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export default function OfficialResults({ results = [], canSeeOthers }) {
  if (!results.length) {
    return <p className="text-sm text-white/45">Nenhuma categoria cadastrada.</p>;
  }

  return (
    <div className="space-y-3">
      {results.map((result) => (
        <details
          key={result.id}
          className="group overflow-hidden rounded-2xl border border-white/10 bg-[#0D0F13]/75"
        >
          <summary className="flex cursor-pointer list-none flex-col gap-4 px-4 py-4 marker:content-none sm:flex-row sm:items-center sm:px-5">
            <div className="min-w-0 sm:w-[220px] sm:shrink-0">
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/35">
                {result.points} {result.points === 1 ? "ponto" : "pontos"}
              </p>
              <h3 className="mt-1 font-display text-base font-bold uppercase tracking-wide text-white sm:text-lg">
                {result.name}
              </h3>
              {result.announced_at && (
                <p className="mt-1 text-[11px] text-white/30">Anunciado às {formatTime(result.announced_at)}</p>
              )}
            </div>

            <div className="min-w-0 flex-1">
              <WinnerBlock result={result} />
            </div>

            <div className="flex items-center justify-between gap-4 sm:w-[220px] sm:shrink-0 sm:justify-end">
              <div className="min-w-0">
                <p className="mb-1.5 text-[9px] font-semibold uppercase tracking-[0.16em] text-white/35">
                  {result.announced ? "Acertaram" : "Palpites"}
                </p>
                {result.announced ? (
                  <VoterAvatars
                    voters={result.correctVoters}
                    emptyLabel={canSeeOthers ? "Ninguém acertou" : "Envie para ver"}
                    max={5}
                  />
                ) : (
                  <span className="text-[11px] text-white/30">
                    {canSeeOthers ? "Abra para ver os votos" : "Aguardando"}
                  </span>
                )}
              </div>
              <ChevronDown className="h-4 w-4 shrink-0 text-white/30 transition-transform group-open:rotate-180" />
            </div>
          </summary>

          <div className="border-t border-white/[0.06] px-4 py-4 sm:px-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-white/40">
                Indicados e votos
              </p>
              {!canSeeOthers && (
                <p className="text-[11px] text-white/40">
                  Mostrando apenas o seu palpite. Envie a cédula para ver os demais.
                </p>
              )}
            </div>

            {result.nominees.length === 0 ? (
              <p className="text-sm text-white/45">Nenhum indicado cadastrado.</p>
            ) : (
              <div className="grid gap-3 md:grid-cols-2">
                {result.nominees.map((nominee) => (
                  <NomineeCard
                    key={nominee.id}
                    nominee={nominee}
                    announced={result.announced}
                    canSeeOthers={canSeeOthers}
                  />
                ))}
              </div>
            )}
          </div>
        </details>
      ))}
    </div>
  );
}
