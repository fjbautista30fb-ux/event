"use client";

import * as React from "react";
import { Switch } from "@/components/ui/switch";
import {
  TableRow,
  TableCell,
} from "@/components/ui/table";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import { useRouter } from "next/navigation";

interface ParticipantRowProps {
  participant: {
    id: number;
    name: string;
    candidate_no: number;
    is_active: boolean;
  };
  children: React.ReactNode;
}

export function ParticipantRow({ participant, children }: ParticipantRowProps) {
  const [isActive, setIsActive] = React.useState(participant.is_active);
  const [showConfirmDialog, setShowConfirmDialog] = React.useState(false);
  const [pendingStatus, setPendingStatus] = React.useState<boolean | null>(
    null
  );
  const [isUpdating, setIsUpdating] = React.useState(false);
  const router = useRouter();

  const handleToggleClick = (newStatus: boolean) => {
    setPendingStatus(newStatus);
    setShowConfirmDialog(true);
  };

  const handleConfirm = async () => {
    if (pendingStatus === null) return;

    setIsUpdating(true);
    try {
      const response = await fetch(`/api/participants/${participant.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ is_active: pendingStatus }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to update participant status");
      }

      setIsActive(pendingStatus);
      toast.success(
        `Participant ${pendingStatus ? "activated" : "deactivated"} successfully`
      );
      // Refetch data by refreshing the router
      // Use setTimeout to ensure state is updated before refresh
      setTimeout(() => {
        router.refresh();
      }, 100);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to update participant status"
      );
    } finally {
      setIsUpdating(false);
      setShowConfirmDialog(false);
      setPendingStatus(null);
    }
  };

  const handleCancel = () => {
    setShowConfirmDialog(false);
    setPendingStatus(null);
  };

  return (
    <>
      <TableRow className={!isActive ? "opacity-50" : ""}>
        {children}
        <TableCell className="text-center">
          <div className="flex items-center justify-center gap-2">
            <Switch
              checked={isActive}
              onCheckedChange={handleToggleClick}
              disabled={isUpdating}
            />
            <span className="text-xs text-muted-foreground">
              {isActive ? "Active" : "Inactive"}
            </span>
          </div>
        </TableCell>
      </TableRow>

      <AlertDialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {pendingStatus ? "Activate Participant?" : "Deactivate Participant?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to{" "}
              {pendingStatus ? "activate" : "deactivate"} participant "
              {participant.name}" (Candidate #{participant.candidate_no})?{" "}
              {pendingStatus
                ? "This will make them available for judges to score."
                : "This will hide them from judges."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={handleCancel}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirm}
              disabled={isUpdating}
              className={
                pendingStatus === false
                  ? "bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  : ""
              }
            >
              {isUpdating
                ? "Updating..."
                : pendingStatus
                ? "Activate"
                : "Deactivate"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

