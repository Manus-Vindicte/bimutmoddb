import { UserProfileShell } from "@/ui/domain/profile-view";

export default async function UserPage({ params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params;
  return <UserProfileShell handle={handle} asCreator={false} />;
}
