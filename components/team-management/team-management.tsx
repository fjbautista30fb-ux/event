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
import { TeamTable } from "./team-table";
import { TeamForm, type Team } from "./team-form";
import { Plus } from "lucide-react";

interface TeamManagementProps {
  initialTeams: Team[];
}

export function TeamManagement({ initialTeams }: TeamManagementProps) {
  const [isDialogOpen, setIsDialogOpen] = React.useState(false);
  const [editingTeam, setEditingTeam] = React.useState<Team | null>(null);
  const [deletingTeam, setDeletingTeam] = React.useState<Team | null>(null);
  const queryClient = useQueryClient();

  // Query for teams
  const { data: teams = initialTeams, isLoading } = useQuery<Team[]>({
    queryKey: ["teams"],
    queryFn: async () => {
      const response = await fetch("/api/teams");
      if (!response.ok) {
        throw new Error("Failed to fetch teams");
      }
      return response.json();
    },
    initialData: initialTeams,
  });

  // Create mutation
  const createMutation = useMutation({
    mutationFn: async (data: {
      team_name: string;
      access_code: string;
      is_active: boolean;
    }) => {
      const response = await fetch("/api/teams", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to create team");
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["teams"] });
      setIsDialogOpen(false);
      setEditingTeam(null);
      toast.success("Team created successfully");
    },
    onError: (error: Error) => {
      toast.error(error.message || "Failed to create team");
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
        team_name: string;
        access_code: string;
        is_active: boolean;
      };
    }) => {
      const response = await fetch(`/api/teams/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to update team");
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["teams"] });
      setIsDialogOpen(false);
      setEditingTeam(null);
      toast.success("Team updated successfully");
    },
    onError: (error: Error) => {
      toast.error(error.message || "Failed to update team");
    },
  });

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      const response = await fetch(`/api/teams/${id}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to delete team");
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["teams"] });
      setDeletingTeam(null);
      toast.success("Team deleted successfully");
    },
    onError: (error: Error) => {
      toast.error(error.message || "Failed to delete team");
      setDeletingTeam(null);
    },
  });

  const handleCreate = () => {
    setEditingTeam(null);
    setIsDialogOpen(true);
  };

  const handleEdit = (team: Team) => {
    setEditingTeam(team);
    setIsDialogOpen(true);
  };

  const handleDelete = (team: Team) => {
    setDeletingTeam(team);
  };

  const handleFormSubmit = async (data: {
    team_name: string;
    access_code: string;
    is_active: boolean;
  }) => {
    if (editingTeam) {
      await updateMutation.mutateAsync({ id: editingTeam.id, data });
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
        <h1 className="text-2xl font-bold">Team Management</h1>
        <Button onClick={handleCreate}>
          <Plus className="h-4 w-4 mr-2" />
          Create Team
        </Button>
      </div>

      <TeamTable
        data={teams}
        onEdit={handleEdit}
        onDelete={handleDelete}
        isLoading={isLoadingMutation}
      />

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingTeam ? "Edit Team" : "Create Team"}
            </DialogTitle>
            <DialogDescription>
              {editingTeam
                ? "Update team information below."
                : "Fill in the form below to create a new team."}
            </DialogDescription>
          </DialogHeader>
          <TeamForm
            team={editingTeam}
            onSubmit={handleFormSubmit}
            onCancel={() => {
              setIsDialogOpen(false);
              setEditingTeam(null);
            }}
            isLoading={isLoadingMutation}
          />
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={!!deletingTeam}
        onOpenChange={(open) => {
          if (!open) {
            setDeletingTeam(null);
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the
              team <strong>{deletingTeam?.team_name}</strong>.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteMutation.isPending}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (deletingTeam) {
                  deleteMutation.mutate(deletingTeam.id);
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

