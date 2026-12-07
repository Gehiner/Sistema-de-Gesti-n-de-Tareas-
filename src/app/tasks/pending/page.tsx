import { TaskBoard } from "@/components/task-board";
import { requirePageUser } from "@/lib/require-page-user";

export default async function PendingTasksPage() {
  const user = await requirePageUser();
  return <TaskBoard currentUserId={user.id} view="pending" />;
}
