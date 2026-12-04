import type { Metadata } from "next";
import { homeReadModels, listProjectsByIds, playerChoiceReadModels } from "@/services/catalog";
import { PublicShell } from "@/ui/shell/shells";
import { PlayerChoiceView } from "@/ui/domain/community/player-choice/player-choice-view";

export const metadata: Metadata = {
  title: "Player Choice",
  description:
    "Community-Entdeckung mit strukturierten Empfehlungsaspekten, geteilten Spielerfahrungen und Community-Rankings - sichtbar getrennt von der redaktionellen Auswahl.",
};

export default function PlayerChoicePage() {
  const data = playerChoiceReadModels();
  const projects = listProjectsByIds(data.experiences.map((experience) => experience.projectId));
  const discoveryProjects = homeReadModels().allProjects;

  return (
    <PublicShell>
      <PlayerChoiceView data={data} projects={projects} discoveryProjects={discoveryProjects} />
    </PublicShell>
  );
}
