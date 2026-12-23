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
import { RubricTable } from "./rubric-table";
import { RubricForm, type Rubric } from "./rubric-form";
import { Plus } from "lucide-react";

interface RubricManagementProps {
  initialRubrics: Rubric[];
}

export function RubricManagement({ initialRubrics }: RubricManagementProps) {
  const [isDialogOpen, setIsDialogOpen] = React.useState(false);
  const [editingRubric, setEditingRubric] = React.useState<Rubric | null>(null);
  const [deletingRubric, setDeletingRubric] = React.useState<Rubric | null>(
    null
  );
  const queryClient = useQueryClient();

  // Query for rubrics
  const { data: rubrics = initialRubrics, isLoading } = useQuery<Rubric[]>({
    queryKey: ["rubrics"],
    queryFn: async () => {
      const response = await fetch("/api/rubrics");
      if (!response.ok) {
        throw new Error("Failed to fetch rubrics");
      }
      return response.json();
    },
    initialData: initialRubrics,
  });

  // Create mutation
  const createMutation = useMutation({
    mutationFn: async (data: {
      rubric: string;
      criteria?: Array<{
        citerion: string;
        points: number;
        is_active: boolean;
      }>;
    }) => {
      const response = await fetch("/api/rubrics", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to create rubric");
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["rubrics"] });
      setIsDialogOpen(false);
      setEditingRubric(null);
      toast.success("Rubric created successfully");
    },
    onError: (error: Error) => {
      toast.error(error.message || "Failed to create rubric");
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
        rubric: string;
      };
    }) => {
      const response = await fetch(`/api/rubrics/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to update rubric");
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["rubrics"] });
      setIsDialogOpen(false);
      setEditingRubric(null);
      toast.success("Rubric updated successfully");
    },
    onError: (error: Error) => {
      toast.error(error.message || "Failed to update rubric");
    },
  });

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      const response = await fetch(`/api/rubrics/${id}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to delete rubric");
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["rubrics"] });
      setDeletingRubric(null);
      toast.success("Rubric deleted successfully");
    },
    onError: (error: Error) => {
      toast.error(error.message || "Failed to delete rubric");
      setDeletingRubric(null);
    },
  });

  // Toggle criteria mutation
  const toggleCriteriaMutation = useMutation({
    mutationFn: async ({
      id,
      is_active,
    }: {
      id: number;
      is_active: boolean;
    }) => {
      const response = await fetch(`/api/criteria/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ is_active }),
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to update criteria");
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["rubrics"] });
      toast.success("Criteria updated successfully");
    },
    onError: (error: Error) => {
      toast.error(error.message || "Failed to update criteria");
    },
  });

  // Update criteria mutation
  const updateCriteriaMutation = useMutation({
    mutationFn: async ({
      id,
      citerion,
      points,
      is_active,
    }: {
      id: number;
      citerion: string;
      points: number;
      is_active: boolean;
    }) => {
      const response = await fetch(`/api/criteria/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ citerion, points, is_active }),
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to update criteria");
      }
      return response.json();
    },
  });

  // Create criteria mutation
  const createCriteriaMutation = useMutation({
    mutationFn: async ({
      rubric_id,
      citerion,
      points,
      is_active,
    }: {
      rubric_id: number;
      citerion: string;
      points: number;
      is_active: boolean;
    }) => {
      const response = await fetch("/api/criteria", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ rubric_id, citerion, points, is_active }),
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to create criteria");
      }
      return response.json();
    },
  });

  // Delete criteria mutation
  const deleteCriteriaMutation = useMutation({
    mutationFn: async (id: number) => {
      const response = await fetch(`/api/criteria/${id}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to delete criteria");
      }
      return response.json();
    },
  });

  const handleCreate = () => {
    setEditingRubric(null);
    setIsDialogOpen(true);
  };

  const handleEdit = (rubric: Rubric) => {
    setEditingRubric(rubric);
    setIsDialogOpen(true);
  };

  const handleDelete = (rubric: Rubric) => {
    setDeletingRubric(rubric);
  };

  const handleToggleCriteria = (criteriaId: number, isActive: boolean) => {
    toggleCriteriaMutation.mutate({
      id: criteriaId,
      is_active: isActive,
    });
  };

  const handleFormSubmit = async (data: {
    rubric: string;
    criteria?: Array<{
      id?: number;
      citerion: string;
      points: number;
      is_active: boolean;
    }>;
  }) => {
    try {
      if (editingRubric) {
        const existingCriteriaIds = new Set(
          editingRubric.criteria
            ?.map((c) => c.id)
            .filter((id): id is number => id !== undefined) || []
        );
        const submittedCriteriaIds = new Set(
          data.criteria
            ?.map((c) => c.id)
            .filter((id): id is number => id !== undefined) || []
        );
        const hasCriteriaToDelete = Array.from(existingCriteriaIds).some(
          (id) => !submittedCriteriaIds.has(id)
        );
        const hasCriteriaChanges = data.criteria && data.criteria.length > 0;

        // If we have criteria changes or deletions, handle everything manually to avoid premature dialog close
        if (hasCriteriaChanges || hasCriteriaToDelete) {
          // Update the rubric name directly
          const rubricResponse = await fetch(
            `/api/rubrics/${editingRubric.id}`,
            {
              method: "PUT",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify({ rubric: data.rubric }),
            }
          );
          if (!rubricResponse.ok) {
            const error = await rubricResponse.json();
            throw new Error(error.error || "Failed to update rubric");
          }

          // Handle criteria updates
          if (data.criteria) {
            // Delete criteria that were removed
            const criteriaToDelete = Array.from(existingCriteriaIds).filter(
              (id) => !submittedCriteriaIds.has(id)
            );
            await Promise.all(
              criteriaToDelete.map(async (id) => {
                const response = await fetch(`/api/criteria/${id}`, {
                  method: "DELETE",
                });
                if (!response.ok) {
                  const error = await response.json();
                  throw new Error(error.error || "Failed to delete criteria");
                }
              })
            );

            // Update or create criteria
            await Promise.all(
              data.criteria.map(async (criterion) => {
                if (criterion.id) {
                  // Update existing criteria
                  const response = await fetch(
                    `/api/criteria/${criterion.id}`,
                    {
                      method: "PUT",
                      headers: {
                        "Content-Type": "application/json",
                      },
                      body: JSON.stringify({
                        citerion: criterion.citerion,
                        points: criterion.points,
                        is_active: criterion.is_active,
                      }),
                    }
                  );
                  if (!response.ok) {
                    const error = await response.json();
                    throw new Error(error.error || "Failed to update criteria");
                  }
                } else {
                  // Create new criteria
                  const response = await fetch("/api/criteria", {
                    method: "POST",
                    headers: {
                      "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                      rubric_id: editingRubric.id,
                      citerion: criterion.citerion,
                      points: criterion.points,
                      is_active: criterion.is_active,
                    }),
                  });
                  if (!response.ok) {
                    const error = await response.json();
                    throw new Error(error.error || "Failed to create criteria");
                  }
                }
              })
            );
          }

          // Invalidate queries and show success message after all operations
          queryClient.invalidateQueries({ queryKey: ["rubrics"] });
          setIsDialogOpen(false);
          setEditingRubric(null);
          toast.success("Rubric and criteria updated successfully");
        } else {
          // No criteria changes, use the mutation normally
          await updateMutation.mutateAsync({
            id: editingRubric.id,
            data: {
              rubric: data.rubric,
            },
          });
        }
      } else {
        await createMutation.mutateAsync(data);
      }
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to update rubric"
      );
    }
  };

  const isLoadingMutation =
    createMutation.isPending ||
    updateMutation.isPending ||
    deleteMutation.isPending ||
    toggleCriteriaMutation.isPending ||
    updateCriteriaMutation.isPending ||
    createCriteriaMutation.isPending ||
    deleteCriteriaMutation.isPending;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Rubric Management</h1>
        <Button onClick={handleCreate}>
          <Plus className="h-4 w-4 mr-2" />
          Create Rubric
        </Button>
      </div>

      <RubricTable
        data={rubrics}
        onEdit={handleEdit}
        onDelete={handleDelete}
        onToggleCriteria={handleToggleCriteria}
        isLoading={isLoadingMutation}
      />

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingRubric ? "Edit Rubric" : "Create Rubric"}
            </DialogTitle>
            <DialogDescription>
              {editingRubric
                ? "Update rubric information below."
                : "Fill in the form below to create a new rubric with criteria."}
            </DialogDescription>
          </DialogHeader>
          <RubricForm
            rubric={editingRubric}
            onSubmit={handleFormSubmit}
            onCancel={() => {
              setIsDialogOpen(false);
              setEditingRubric(null);
            }}
            isLoading={isLoadingMutation}
          />
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={!!deletingRubric}
        onOpenChange={(open) => {
          if (!open) {
            setDeletingRubric(null);
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the
              rubric <strong>{deletingRubric?.rubric}</strong> and all its
              criteria.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteMutation.isPending}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (deletingRubric) {
                  deleteMutation.mutate(deletingRubric.id);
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
