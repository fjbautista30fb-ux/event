"use client";

import * as React from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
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
import { ChevronDown, ChevronUp } from "lucide-react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";

interface CriteriaCardProps {
  criterion: {
    id: number;
    citerion: string;
    points: number;
    is_active: boolean;
  };
  children: React.ReactNode;
}

export function CriteriaCard({ criterion, children }: CriteriaCardProps) {
  const [isOpen, setIsOpen] = React.useState(false);
  const [isActive, setIsActive] = React.useState(criterion.is_active);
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
      const response = await fetch(`/api/criteria/${criterion.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ is_active: pendingStatus }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to update criteria status");
      }

      setIsActive(pendingStatus);
      toast.success(
        `Criteria ${pendingStatus ? "activated" : "deactivated"} successfully`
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
          : "Failed to update criteria status"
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
      <Card className="hover:shadow-md transition-shadow">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex-1">
              <div className="flex items-center gap-3">
                <CardTitle className="text-lg">{criterion.citerion}</CardTitle>
                <Switch
                  checked={isActive}
                  onCheckedChange={handleToggleClick}
                  disabled={isUpdating}
                />
                <span className="text-sm text-muted-foreground">
                  {isActive ? "Active" : "Inactive"}
                </span>
              </div>
              <CardDescription>Max Points: {criterion.points}</CardDescription>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsOpen(!isOpen)}
              className="ml-4"
            >
              {isOpen ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </Button>
          </div>
        </CardHeader>
        {isOpen && <CardContent>{children}</CardContent>}
      </Card>

      <AlertDialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {pendingStatus ? "Activate Criteria?" : "Deactivate Criteria?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to{" "}
              {pendingStatus ? "activate" : "deactivate"} the criteria "
              {criterion.citerion}"?{" "}
              {pendingStatus
                ? "This will make it available for judges to score."
                : "This will hide it from judges."}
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
