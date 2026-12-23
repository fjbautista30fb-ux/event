"use client";

import * as React from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import { JudgeTable } from "./judge-table";
import { JudgeForm, type Judge } from "./judge-form";
import { Plus } from "lucide-react";

interface JudgeManagementProps {
  initialJudges: Judge[];
}

export function JudgeManagement({
  initialJudges,
}: JudgeManagementProps) {
  const [isDialogOpen, setIsDialogOpen] = React.useState(false);
  const [editingJudge, setEditingJudge] = React.useState<Judge | null>(null);
  const [deletingJudge, setDeletingJudge] = React.useState<Judge | null>(null);
  const queryClient = useQueryClient();

  // Query for judges
  const { data: judges = initialJudges, isLoading } = useQuery<Judge[]>({
    queryKey: ["judges"],
    queryFn: async () => {
      const response = await fetch("/api/judges");
      if (!response.ok) {
        throw new Error("Failed to fetch judges");
      }
      return response.json();
    },
    initialData: initialJudges,
  });

  // Create mutation
  const createMutation = useMutation({
    mutationFn: async (data: { name: string; access_code: string }) => {
      const response = await fetch("/api/judges", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to create judge");
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["judges"] });
      setIsDialogOpen(false);
      setEditingJudge(null);
      toast.success("Judge created successfully");
    },
    onError: (error: Error) => {
      toast.error(error.message || "Failed to create judge");
    },
  });

  // Update mutation
  const updateMutation = useMutation({
    mutationFn: async ({
      id,
      data,
    }: {
      id: number;
      data: { name: string; access_code: string };
    }) => {
      const response = await fetch(`/api/judges/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to update judge");
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["judges"] });
      setIsDialogOpen(false);
      setEditingJudge(null);
      toast.success("Judge updated successfully");
    },
    onError: (error: Error) => {
      toast.error(error.message || "Failed to update judge");
    },
  });

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      const response = await fetch(`/api/judges/${id}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to delete judge");
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["judges"] });
      setDeletingJudge(null);
      toast.success("Judge deleted successfully");
    },
    onError: (error: Error) => {
      toast.error(error.message || "Failed to delete judge");
      setDeletingJudge(null);
    },
  });

  const handleCreate = () => {
    setEditingJudge(null);
    setIsDialogOpen(true);
  };

  const handleEdit = (judge: Judge) => {
    setEditingJudge(judge);
    setIsDialogOpen(true);
  };

  const handleDelete = (judge: Judge) => {
    setDeletingJudge(judge);
  };

  const handleFormSubmit = async (data: { name: string; access_code: string }) => {
    if (editingJudge) {
      await updateMutation.mutateAsync({ id: editingJudge.id, data });
    } else {
      await createMutation.mutateAsync(data);
    }
  };

  const isLoadingMutation =
    createMutation.isPending ||
    updateMutation.isPending ||
    deleteMutation.isPending;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Judge Management</h1>
        <Button onClick={handleCreate}>
          <Plus className="h-4 w-4 mr-2" />
          Create Judge
        </Button>
      </div>

      <JudgeTable
        data={judges}
        onEdit={handleEdit}
        onDelete={handleDelete}
        isLoading={isLoadingMutation}
      />

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingJudge ? "Edit Judge" : "Create Judge"}
            </DialogTitle>
            <DialogDescription>
              {editingJudge
                ? "Update judge information below."
                : "Fill in the form below to create a new judge. Access code will be automatically generated."}
            </DialogDescription>
          </DialogHeader>
          <JudgeForm
            judge={editingJudge}
            onSubmit={handleFormSubmit}
            onCancel={() => {
              setIsDialogOpen(false);
              setEditingJudge(null);
            }}
            isLoading={isLoadingMutation}
          />
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={!!deletingJudge}
        onOpenChange={(open) => {
          if (!open) {
            setDeletingJudge(null);
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the
              judge <strong>{deletingJudge?.name}</strong>.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteMutation.isPending}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (deletingJudge) {
                  deleteMutation.mutate(deletingJudge.id);
                }
              }}
              disabled={deleteMutation.isPending}
              className="bg-destructive text-destructive-foreground text-white hover:bg-destructive/90"
            >
              {deleteMutation.isPending ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}



