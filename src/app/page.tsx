import type { Metadata } from "next";
import { homeReadModels, listProjectsByIds, playerChoiceReadModels } from "@/services/catalog";
import { LiveModCatalog } from "@/ui/domain/live-mod-catalog";
import { HomeDiscoverySections } from "@/ui/domain/home-discovery";
import { HomeTops } from "@/ui/domain/home-tops";
import { PublicShell } from "@/ui/shell/shells";
import { PlayerChoicePreview } from "@/ui/domain/community/player-choice/player-choice-preview";

export const metadata: Metadata = { title: "ModDB-Katalog" };

export default async function HomePage({ searchParams }: { searchParams: Promise<{ q?: string; sort?: string; page?: string; side?: string; view?: string }> }) {
  const query = await searchParams;
  const choiceData = playerChoiceReadModels();
  const choiceProjects = listProjectsByIds(choiceData.experiences.map((experience) => experience.projectId));

  return (
    <PublicShell wide>
      <h1 className="sr-only">Bismut ModDB — Mods entdecken</h1>

      <PlayerChoicePreview data={choiceData} projects={choiceProjects} />

      <HomeDiscoverySections />

      <HomeTops />

      <LiveModCatalog basePath="/" title="ModDB-Katalog" showHeading={false} query={query} />
    </PublicShell>
  );
}
