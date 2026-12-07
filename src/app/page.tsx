import type { Metadata } from "next";
import { listProjectsByIds, playerChoiceReadModels } from "@/services/catalog";
import { HomeDiscoverySections } from "@/ui/domain/home-discovery";
import { HomeTops } from "@/ui/domain/home-tops";
import { PublicShell } from "@/ui/shell/shells";
import { PlayerChoicePreview } from "@/ui/domain/community/player-choice/player-choice-preview";

export const metadata: Metadata = { title: "Mods entdecken" };

/**
 * Startseite (D-047): Kuratierte Einstiege statt des vollen Live-Katalogs.
 * Der Katalog mit Suche, Filtern und Ansichten lebt vollstaendig unter /mods.
 */
export default function HomePage() {
  const choiceData = playerChoiceReadModels();
  const choiceProjects = listProjectsByIds(choiceData.experiences.map((experience) => experience.projectId));

  return (
    <PublicShell wide>
      <h1 className="sr-only">Bismut ModDB — Mods entdecken</h1>

      <PlayerChoicePreview data={choiceData} projects={choiceProjects} />

      <HomeDiscoverySections />

      <HomeTops />
    </PublicShell>
  );
}
