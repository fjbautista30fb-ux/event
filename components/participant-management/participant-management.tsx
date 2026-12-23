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
import { ParticipantTable } from "./participant-table";
import {
  ParticipantForm,
  type Participant,
  type PageantCategory,
} from "./participant-form";
import { Plus } from "lucide-react";

interface ParticipantManagementProps {
  initialParticipants: Participant[];
  initialCategories: PageantCategory[];
}

export function ParticipantManagement({
  initialParticipants,
  initialCategories,
}: ParticipantManagementProps) {
  const [isDialogOpen, setIsDialogOpen] = React.useState(false);
  const [editingParticipant, setEditingParticipant] =
    React.useState<Participant | null>(null);
  const [deletingParticipant, setDeletingParticipant] =
    React.useState<Participant | null>(null);
  const queryClient = useQueryClient();

  // Query for participants
  const { data: participants = initialParticipants, isLoading } = useQuery<
    Participant[]
  >({
    queryKey: ["participants"],
    queryFn: async () => {
      const response = await fetch("/api/participants");
      if (!response.ok) {
        throw new Error("Failed to fetch participants");
      }
      return response.json();
    },
    initialData: initialParticipants,
  });

  // Query for categories
  const { data: categories = initialCategories } = useQuery<PageantCategory[]>({
    queryKey: ["pageant-categories"],
    queryFn: async () => {
      const response = await fetch("/api/pageant-categories");
      if (!response.ok) {
        throw new Error("Failed to fetch categories");
      }
      return response.json();
    },
    initialData: initialCategories,
  });

  // Create mutation
  const createMutation = useMutation({
    mutationFn: async (data: {
      name: string;
      candidate_no: number;
      pc_id: number;
      is_active: boolean;
    }) => {
      const response = await fetch("/api/participants", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to create participant");
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["participants"] });
      setIsDialogOpen(false);
      setEditingParticipant(null);
      toast.success("Participant created successfully");
    },
    onError: (error: Error) => {
      toast.error(error.message || "Failed to create participant");
    },
  });

  // Update mutation
  const updateMutation = useMutation({
    mutationFn: async ({
      id,
      data,
    }: {
      id: number;
      data: {
        name: string;
        candidate_no: number;
        pc_id: number;
        is_active: boolean;
      };
    }) => {
      const response = await fetch(`/api/participants/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to update participant");
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["participants"] });
      setIsDialogOpen(false);
      setEditingParticipant(null);
      toast.success("Participant updated successfully");
    },
    onError: (error: Error) => {
      toast.error(error.message || "Failed to update participant");
    },
  });

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      const response = await fetch(`/api/participants/${id}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to delete participant");
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["participants"] });
      setDeletingParticipant(null);
      toast.success("Participant deleted successfully");
    },
    onError: (error: Error) => {
      toast.error(error.message || "Failed to delete participant");
      setDeletingParticipant(null);
    },
  });

  const handleCreate = () => {
    setEditingParticipant(null);
    setIsDialogOpen(true);
  };

  const handleEdit = (participant: Participant) => {
    setEditingParticipant(participant);
    setIsDialogOpen(true);
  };

  const handleDelete = (participant: Participant) => {
    setDeletingParticipant(participant);
  };

  const handleFormSubmit = async (data: {
    name: string;
    candidate_no: number;
    pc_id: number;
    is_active: boolean;
  }) => {
    if (editingParticipant) {
      await updateMutation.mutateAsync({ id: editingParticipant.id, data });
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
        <h1 className="text-2xl font-bold">Participant Management</h1>
        <Button onClick={handleCreate}>
          <Plus className="h-4 w-4 mr-2" />
          Create Participant
        </Button>
      </div>

      <ParticipantTable
        data={participants}
        onEdit={handleEdit}
        onDelete={handleDelete}
        isLoading={isLoadingMutation}
      />

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingParticipant ? "Edit Participant" : "Create Participant"}
            </DialogTitle>
            <DialogDescription>
              {editingParticipant
                ? "Update participant information below."
                : "Fill in the form below to create a new participant."}
            </DialogDescription>
          </DialogHeader>
          <ParticipantForm
            participant={editingParticipant}
            categories={categories}
            onSubmit={handleFormSubmit}
            onCancel={() => {
              setIsDialogOpen(false);
              setEditingParticipant(null);
            }}
            isLoading={isLoadingMutation}
          />
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={!!deletingParticipant}
        onOpenChange={(open) => {
          if (!open) {
            setDeletingParticipant(null);
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the
              participant <strong>{deletingParticipant?.name}</strong>.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteMutation.isPending}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (deletingParticipant) {
                  deleteMutation.mutate(deletingParticipant.id);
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



