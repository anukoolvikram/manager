"use client";

import { useRouter } from "next/navigation";
import { Archive, ArchiveRestore, CheckCircle2, MoreHorizontal, Pencil, RotateCcw, Trash2 } from "lucide-react";
import { useStore } from "@/lib/store";
import { useDialogs } from "@/components/dialogs/dialog-provider";
import * as repo from "@/lib/repo";
import type { MainGoal } from "@/lib/types";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function MainGoalMenu({ goal, redirectOnDelete }: { goal: MainGoal; redirectOnDelete?: boolean }) {
  const { mutate, tasks, monthlyGoals, weeklyGoals } = useStore();
  const dialogs = useDialogs();
  const router = useRouter();

  const counts = {
    tasks: tasks.filter((t) => t.main_goal_id === goal.id).length,
    monthly: monthlyGoals.filter((m) => m.main_goal_id === goal.id).length,
    weekly: weeklyGoals.filter((w) => w.main_goal_id === goal.id).length,
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={<Button variant="ghost" size="icon-sm" aria-label={`Actions for ${goal.title}`} className="text-muted-foreground" />}
      >
        <MoreHorizontal />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuItem onClick={() => dialogs.openMainGoal(goal)}>
          <Pencil /> Edit
        </DropdownMenuItem>
        {goal.status === "completed" ? (
          <DropdownMenuItem onClick={() => mutate(() => repo.setMainGoalStatus(goal.id, "active"), "Goal reactivated")}>
            <RotateCcw /> Mark active
          </DropdownMenuItem>
        ) : (
          <DropdownMenuItem onClick={() => mutate(() => repo.setMainGoalStatus(goal.id, "completed"), "Goal completed")}>
            <CheckCircle2 /> Mark completed
          </DropdownMenuItem>
        )}
        {goal.status === "archived" ? (
          <DropdownMenuItem onClick={() => mutate(() => repo.setMainGoalStatus(goal.id, "active"), "Goal restored")}>
            <ArchiveRestore /> Unarchive
          </DropdownMenuItem>
        ) : (
          <DropdownMenuItem onClick={() => mutate(() => repo.setMainGoalStatus(goal.id, "archived"), "Goal archived")}>
            <Archive /> Archive
          </DropdownMenuItem>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem
          variant="destructive"
          onClick={() =>
            dialogs.confirm({
              title: `Delete “${goal.title}”?`,
              description: `This also deletes ${counts.monthly} monthly, ${counts.weekly} weekly and ${counts.tasks} tasks. Can't be undone.`,
              confirmLabel: "Delete",
              onConfirm: async () => {
                const ok = await mutate(() => repo.deleteMainGoal(goal.id), "Goal deleted");
                if (ok && redirectOnDelete) router.push("/goals");
              },
            })
          }
        >
          <Trash2 /> Delete
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
