import { UserProfileShell } from "@/ui/domain/profile-view";

export default async function CreatorPage({ params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params;
  return <UserProfileShell handle={handle} asCreator />;
}
