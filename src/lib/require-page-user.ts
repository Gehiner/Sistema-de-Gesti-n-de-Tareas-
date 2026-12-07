import { redirect } from "next/navigation";
import { getSessionUserId } from "@/lib/auth";
import { authService } from "@/services/auth";

export async function requirePageUser() {
  const userId = await getSessionUserId();
  if (!userId) {
    redirect("/login");
  }

  const user = await authService.getPublicUserById(userId);
  if (!user) {
    redirect("/login");
  }
  return user;
}
