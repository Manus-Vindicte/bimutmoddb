import type { Metadata } from "next";
import { listProjectsByIds, playerChoiceReadModels } from "@/services/catalog";
import { HomeDiscoverySections } from "@/ui/domain/home-discovery";
import { HomeTops } from "@/ui/domain/home-tops";
import { PublicShell } from "@/ui/shell/shells";
import { PlayerChoicePreview } from "@/ui/domain/community/player-choice/player-choice-preview";

export const metadata: Metadata = { title: "Mods entdecken" };

/**
 * Startseite (D-047/D-048): Kuratierte Einstiege mit zwei Spalten. Links die
 * Discovery-Rails (Aufsteigend, Neue Releases, Updates), rechts die
 * Seitenleiste mit Player Choice, Top Mods und Top Autoren. Unter xl stapelt
 * alles; der Katalog mit Suche, Filtern und Ansichten lebt unter /mods.
 */
export default function HomePage() {
  const choiceData = playerChoiceReadModels();
  const choiceProjects = listProjectsByIds(choiceData.experiences.map((experience) => experience.projectId));

  return (
    <PublicShell wide>
      <h1 className="sr-only">Bismut ModDB — Mods entdecken</h1>

      <div className="grid items-start gap-gap-page xl:grid-cols-[minmax(0,1fr)_22rem] 2xl:grid-cols-[minmax(0,1fr)_26rem]">
        <HomeDiscoverySections />

        <aside aria-label="Kuratierte Panels" className="space-y-gap-page">
          <PlayerChoicePreview data={choiceData} projects={choiceProjects} variant="panel" />
          <HomeTops variant="panel" />
        </aside>
      </div>
    </PublicShell>
  );
}
