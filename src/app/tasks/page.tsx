import { TaskBoard } from "@/components/task-board";
import { requirePageUser } from "@/lib/require-page-user";

export default async function TasksPage() {
  const user = await requirePageUser();
  return <TaskBoard currentUserId={user.id} />;
}
