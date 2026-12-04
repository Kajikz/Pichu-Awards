import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getEditions } from "@/lib/server-fns";
import { getArchive } from "@/lib/archive-fns";
import PageLoading from "@/components/shared/PageLoading";
import EraHeading from "@/components/history/EraHeading";
import FoundationalEra from "@/components/history/FoundationalEra";
import EditionPlaque from "@/components/history/EditionPlaque";

export const Route = createFileRoute("/_authed/historico")({
  component: HistoryPage,
});

function HistoryPage() {
  const fetchEditions = useServerFn(getEditions);
  const fetchArchive = useServerFn(getArchive);
  const { data, isLoading } = useQuery({ queryKey: ["editions"], queryFn: () => fetchEditions({ data: {} }) });
  const { data: archive, isLoading: archiveLoading } = useQuery({
    queryKey: ["archive"],
    queryFn: () => fetchArchive({ data: {} }),
  });

  if (isLoading || archiveLoading) return <PageLoading label="Abrindo o acervo..." />;

  const editions = data?.editions || [];

  return (
    <div className="mx-auto max-w-5xl px-5 pb-16 pt-10 sm:px-8">
      <header className="mb-12 border-b border-white/[0.07] pb-8">
        <p className="mb-3 text-[10px] uppercase tracking-[0.44em] text-[#D9BE7C]/80">museu do bolão</p>
        <h1 className="font-display text-[clamp(2.2rem,5vw,3.6rem)] leading-[1] text-white">
          O Hall do <span className="gold-text italic">Pichu Awards</span>
        </h1>
        <p className="mt-4 max-w-2xl text-sm leading-relaxed text-white/45">
          Um acervo das cerimônias entre amigos. Cada edição guarda suas próprias categorias, palpites e o nome de quem
          acertou mais — nada é sobrescrito quando o ano vira.
        </p>
      </header>

      <EraHeading numeral="I" title="Era Fundacional" note="As sessões anteriores ao site" />
      <FoundationalEra sessions={archive?.sessions || []} />

      <div className="mt-14">
        <EraHeading
          numeral="II"
          title="Era Profissional"
          note="Daqui em diante, cada edição tem acompanhamento completo pelo site"
        />
        {editions.length ? (
          <ul className="space-y-3">
            {editions.map((edition) => (
              <li key={edition.id}>
                <EditionPlaque edition={edition} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="rounded-sm border border-white/[0.07] bg-[#0B0C10] p-6 text-sm text-white/35">
            A primeira edição profissional ainda está sendo preparada.
          </p>
        )}
      </div>
    </div>
  );
}