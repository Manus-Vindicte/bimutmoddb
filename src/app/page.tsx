import type { Metadata } from "next";
import { homeReadModels, listProjectsByIds, playerChoiceReadModels } from "@/services/catalog";
import { LiveModCatalog } from "@/ui/domain/live-mod-catalog";
import { HowItWorksDialog } from "@/ui/domain/how-it-works-dialog";
import { WeightingPopover } from "@/ui/domain/weighting-popover";
import { PublicShell } from "@/ui/shell/shells";
import { PlayerChoicePreview } from "@/ui/domain/community/player-choice/player-choice-preview";

export const metadata: Metadata = { title: "ModDB-Katalog" };

export default async function HomePage({ searchParams }: { searchParams: Promise<{ q?: string; sort?: string; page?: string }> }) {
  const query = await searchParams;
  const { allProjects } = homeReadModels();
  const choiceData = playerChoiceReadModels();
  const choiceProjects = listProjectsByIds(choiceData.experiences.map((experience) => experience.projectId));

  return (
    <PublicShell wide>
      <header className="mb-gap-card flex flex-wrap items-end justify-between gap-row-md">
        <div>
          <p className="eyebrow">Bismut ModDB · Entdecken</p>
          <h1 className="display-title text-fluid-3xl font-bold">Finde die richtigen Mods</h1>
          <p className="mt-1 max-w-prose text-fluid-sm text-ink-secondary">
            Community-Empfehlungen, persönliche Gewichtung und der live Vintage-Story-Katalog — ohne Erklärseiten im Weg.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <HowItWorksDialog />
          <WeightingPopover projects={allProjects} />
        </div>
      </header>

      <PlayerChoicePreview data={choiceData} projects={choiceProjects} />

      <LiveModCatalog basePath="/" title="ModDB-Katalog" query={query} />
    </PublicShell>
  );
}
