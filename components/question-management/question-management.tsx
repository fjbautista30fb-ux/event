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
import { QuestionTable } from "./question-table";
import { QuestionForm, type Question, type Contest } from "./question-form";
import { Plus } from "lucide-react";

interface QuestionManagementProps {
  initialQuestions: Question[];
  initialContests: Contest[];
}

export function QuestionManagement({
  initialQuestions,
  initialContests,
}: QuestionManagementProps) {
  const [isDialogOpen, setIsDialogOpen] = React.useState(false);
  const [editingQuestion, setEditingQuestion] = React.useState<Question | null>(
    null
  );
  const [deletingQuestion, setDeletingQuestion] =
    React.useState<Question | null>(null);
  const [enablingQuestion, setEnablingQuestion] =
    React.useState<Question | null>(null);
  const queryClient = useQueryClient();

  // Query for questions
  const { data: questions = initialQuestions, isLoading } = useQuery<
    Question[]
  >({
    queryKey: ["questions"],
    queryFn: async () => {
      const response = await fetch("/api/questions");
      if (!response.ok) {
        throw new Error("Failed to fetch questions");
      }
      return response.json();
    },
    initialData: initialQuestions,
  });

  // Query for contests
  const { data: contests = initialContests } = useQuery<Contest[]>({
    queryKey: ["contests"],
    queryFn: async () => {
      const response = await fetch("/api/contests");
      if (!response.ok) {
        throw new Error("Failed to fetch contests");
      }
      return response.json();
    },
    initialData: initialContests,
  });

  // Create mutation
  const createMutation = useMutation({
    mutationFn: async (data: {
      contest_id: number;
      question: string;
      type: "OPTION" | "TEXT" | "FILE";
      points: number;
      is_active: boolean;
      options?: Array<{ option: string; is_correct: boolean }>;
    }) => {
      const response = await fetch("/api/questions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to create question");
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["questions"] });
      setIsDialogOpen(false);
      setEditingQuestion(null);
      toast.success("Question created successfully");
    },
    onError: (error: Error) => {
      toast.error(error.message || "Failed to create question");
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
        contest_id: number;
        question: string;
        type: "OPTION" | "TEXT" | "FILE";
        points: number;
        is_active: boolean;
        options?: Array<{ option: string; is_correct: boolean }>;
      };
    }) => {
      const response = await fetch(`/api/questions/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to update question");
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["questions"] });
      setIsDialogOpen(false);
      setEditingQuestion(null);
      toast.success("Question updated successfully");
    },
    onError: (error: Error) => {
      toast.error(error.message || "Failed to update question");
    },
  });

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      const response = await fetch(`/api/questions/${id}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to delete question");
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["questions"] });
      setDeletingQuestion(null);
      toast.success("Question deleted successfully");
    },
    onError: (error: Error) => {
      toast.error(error.message || "Failed to delete question");
      setDeletingQuestion(null);
    },
  });

  // Toggle status mutation
  const toggleStatusMutation = useMutation({
    mutationFn: async ({
      id,
      is_active,
    }: {
      id: number;
      is_active: boolean;
    }) => {
      const response = await fetch(`/api/questions/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ is_active }),
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to update question status");
      }
      return response.json();
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["questions"] });
      setEnablingQuestion(null);
      toast.success(
        variables.is_active
          ? "Question enabled successfully"
          : "Question disabled successfully"
      );
    },
    onError: (error: Error) => {
      toast.error(error.message || "Failed to update question status");
      setEnablingQuestion(null);
    },
  });

  const handleCreate = () => {
    setEditingQuestion(null);
    setIsDialogOpen(true);
  };

  const handleEdit = (question: Question) => {
    setEditingQuestion(question);
    setIsDialogOpen(true);
  };

  const handleDelete = (question: Question) => {
    setDeletingQuestion(question);
  };

  const handleToggleStatus = (question: Question) => {
    if (question.is_active) {
      // Disable directly without dialog
      toggleStatusMutation.mutate({
        id: question.id,
        is_active: false,
      });
    } else {
      // Enable with dialog
      setEnablingQuestion(question);
    }
  };

  const handleFormSubmit = async (data: {
    contest_id: number;
    question: string;
    type: "OPTION" | "TEXT" | "FILE";
    points: number;
    is_active: boolean;
    options?: Array<{ option: string; is_correct: boolean }>;
  }) => {
    if (editingQuestion) {
      await updateMutation.mutateAsync({ id: editingQuestion.id, data });
    } else {
      await createMutation.mutateAsync(data);
    }
  };

  const isLoadingMutation =
    createMutation.isPending ||
    updateMutation.isPending ||
    deleteMutation.isPending ||
    toggleStatusMutation.isPending;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Question Management</h1>
        <Button onClick={handleCreate}>
          <Plus className="h-4 w-4 mr-2" />
          Create Question
        </Button>
      </div>

      <QuestionTable
        data={questions}
        onEdit={handleEdit}
        onDelete={handleDelete}
        onToggleStatus={handleToggleStatus}
        isLoading={isLoadingMutation}
      />

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingQuestion ? "Edit Question" : "Create Question"}
            </DialogTitle>
            <DialogDescription>
              {editingQuestion
                ? "Update question information below."
                : "Fill in the form below to create a new question."}
            </DialogDescription>
          </DialogHeader>
          <QuestionForm
            question={editingQuestion}
            contests={contests}
            onSubmit={handleFormSubmit}
            onCancel={() => {
              setIsDialogOpen(false);
              setEditingQuestion(null);
            }}
            isLoading={isLoadingMutation}
          />
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={!!deletingQuestion}
        onOpenChange={(open) => {
          if (!open) {
            setDeletingQuestion(null);
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the
              question <strong>{deletingQuestion?.question}</strong>.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteMutation.isPending}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (deletingQuestion) {
                  deleteMutation.mutate(deletingQuestion.id);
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

      <Dialog
        open={!!enablingQuestion}
        onOpenChange={(open) => {
          if (!open) {
            setEnablingQuestion(null);
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Enable Question</DialogTitle>
            <DialogDescription>
              Are you sure you want to enable the question{" "}
              <strong>{enablingQuestion?.question}</strong>? This will make it
              available for use in contests.
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2 mt-4">
            <Button
              variant="outline"
              onClick={() => setEnablingQuestion(null)}
              disabled={toggleStatusMutation.isPending}
            >
              Cancel
            </Button>
            <Button
              onClick={() => {
                if (enablingQuestion) {
                  toggleStatusMutation.mutate({
                    id: enablingQuestion.id,
                    is_active: true,
                  });
                }
              }}
              disabled={toggleStatusMutation.isPending}
            >
              {toggleStatusMutation.isPending ? "Enabling..." : "Enable"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
