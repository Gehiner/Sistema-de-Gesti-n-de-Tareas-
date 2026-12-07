import { ProfileForm } from "@/components/profile-form";
import { requirePageUser } from "@/lib/require-page-user";

export default async function ProfilePage() {
  const user = await requirePageUser();
  return <ProfileForm initialUser={user} />;
}
