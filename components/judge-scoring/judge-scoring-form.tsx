"use client";

import * as React from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Check } from "lucide-react";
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

interface Participant {
  id: number;
  candidate_no: number;
  name: string;
  category: string;
}

interface JudgeScoringFormProps {
  judgeId: number;
  criteriaId: number;
  maxPoints: number;
  participants: Participant[];
  existingScores: Map<string, number>; // participant_id -> score value
}

export function JudgeScoringForm({
  judgeId,
  criteriaId,
  maxPoints,
  participants,
  existingScores,
}: JudgeScoringFormProps) {
  const [scores, setScores] = React.useState<Record<number, string>>({});
  const [savedScores, setSavedScores] = React.useState<Set<number>>(new Set());
  const [errors, setErrors] = React.useState<Record<number, string>>({});
  const [confirmDialogOpen, setConfirmDialogOpen] = React.useState(false);
  const [pendingScores, setPendingScores] = React.useState<
    Array<{
      participantId: number;
      score: number;
      candidateNo: number;
    }>
  >([]);
  const queryClient = useQueryClient();

  // Initialize scores from existing data if available
  React.useEffect(() => {
    const initialScores: Record<number, string> = {};
    const initialSaved = new Set<number>();
    participants.forEach((participant) => {
      const existingScore = existingScores.get(participant.id.toString());
      if (existingScore !== undefined) {
        initialScores[participant.id] = existingScore.toString();
        initialSaved.add(participant.id);
      }
    });
    setScores(initialScores);
    setSavedScores(initialSaved);
  }, [participants, existingScores]);

  const saveScoresMutation = useMutation({
    mutationFn: async (
      scoresToSave: Array<{
        participantId: number;
        score: number;
      }>
    ) => {
      // Submit all scores in parallel
      const promises = scoresToSave.map(({ participantId, score }) =>
        fetch("/api/judge-scores", {
          cache: "no-store",
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            judge_id: judgeId,
            participant_id: participantId,
            criteria_id: criteriaId,
            score: score,
          }),
        }).then(async (response) => {
          if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || "Failed to save score");
          }
          return response.json();
        })
      );

      return Promise.all(promises);
    },
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["judge-scores"] });
      // Mark all submitted participants as saved
      const newSavedScores = new Set(savedScores);
      variables.forEach(({ participantId }) => {
        newSavedScores.add(participantId);
      });
      setSavedScores(newSavedScores);
      toast.success(
        `Successfully submitted ${variables.length} score${
          variables.length > 1 ? "s" : ""
        }`
      );
    },
    onError: (error: Error) => {
      toast.error(error.message || "Failed to save scores");
    },
  });

  const validateScore = (participantId: number, value: string): string => {
    if (!value || value.trim() === "") {
      return ""; // Empty is valid (optional field)
    }

    const score = parseFloat(value);
    if (isNaN(score)) {
      return "Score must be a valid number";
    }

    if (score < 0) {
      return "Score cannot be negative";
    }

    if (score > maxPoints) {
      return `Score cannot exceed ${maxPoints} points`;
    }

    return ""; // Valid
  };

  const handleScoreChange = (participantId: number, value: string) => {
    // Prevent editing if already saved
    if (savedScores.has(participantId)) {
      return;
    }

    // Update score
    setScores((prev) => ({
      ...prev,
      [participantId]: value,
    }));

    // Validate and update errors
    const error = validateScore(participantId, value);
    setErrors((prev) => ({
      ...prev,
      [participantId]: error,
    }));
  };

  const handleSubmitClick = () => {
    // Validate all filled scores
    const validScores: Array<{
      participantId: number;
      score: number;
      candidateNo: number;
    }> = [];
    const newErrors: Record<number, string> = {};

    participants.forEach((participant) => {
      // Skip already saved scores
      if (savedScores.has(participant.id)) {
        return;
      }

      const scoreValue = scores[participant.id];
      if (!scoreValue || scoreValue.trim() === "") {
        // Empty is fine, just skip it
        return;
      }

      // Validate
      const error = validateScore(participant.id, scoreValue);
      if (error) {
        newErrors[participant.id] = error;
        return;
      }

      // Valid score
      const score = parseFloat(scoreValue);
      validScores.push({
        participantId: participant.id,
        score,
        candidateNo: participant.candidate_no,
      });
    });

    // Update errors
    setErrors(newErrors);

    // Check if there are any valid scores to submit
    if (validScores.length === 0) {
      const hasErrors = Object.keys(newErrors).length > 0;
      if (hasErrors) {
        toast.error("Please fix invalid scores before submitting");
      } else {
        toast.error("Please enter at least one score to submit");
      }
      return;
    }

    // Show confirmation dialog
    setPendingScores(validScores);
    setConfirmDialogOpen(true);
  };

  const handleConfirmSave = async () => {
    if (pendingScores.length === 0) return;

    await saveScoresMutation.mutateAsync(
      pendingScores.map(({ participantId, score }) => ({
        participantId,
        score,
      }))
    );

    setConfirmDialogOpen(false);
    setPendingScores([]);
  };

  const handleCancelSave = () => {
    setConfirmDialogOpen(false);
    setPendingScores([]);
  };

  // Get all submitted scores summary (saved + pending)
  const getScoresSummary = () => {
    const summary: Array<{ candidateNo: number; score: number }> = [];

    // Add already saved scores
    participants
      .filter((p) => savedScores.has(p.id))
      .forEach((p) => {
        const scoreValue = scores[p.id];
        if (scoreValue) {
          summary.push({
            candidateNo: p.candidate_no,
            score: parseFloat(scoreValue),
          });
        }
      });

    // Add pending scores
    pendingScores.forEach(({ candidateNo, score }) => {
      summary.push({ candidateNo, score });
    });

    return summary.sort((a, b) => a.candidateNo - b.candidateNo);
  };

  return (
    <div className="space-y-4">
      {/* Scoring Form - Inputs */}
      <div className="grid grid-cols-6 gap-3">
        {participants.map((participant) => {
          const isSaved = savedScores.has(participant.id);
          const hasError = errors[participant.id];
          return (
            <div key={participant.id} className="w-full space-y-1">
              <div className="rounded-lg border bg-card p-3 shadow-sm hover:shadow-md transition-shadow gap-2 space-y-2">
                <div className="flex items-center gap-2">
                  <Badge
                    variant="default"
                    className="text-lg w-8 h-8 flex items-center justify-center rounded-full"
                  >
                    {participant.candidate_no}
                  </Badge>
                  <span className="text-xs font-medium">
                    {participant.name}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="flex-1">
                    <Input
                      type="number"
                      placeholder={`0 - ${maxPoints}`}
                      min="0"
                      max={maxPoints}
                      step="0.1"
                      value={scores[participant.id] || ""}
                      onChange={(e) =>
                        handleScoreChange(participant.id, e.target.value)
                      }
                      disabled={isSaved}
                      className={`text-lg py-5 ${
                        isSaved
                          ? "bg-muted cursor-not-allowed"
                          : hasError
                          ? "border-destructive focus-visible:ring-destructive"
                          : ""
                      }`}
                    />
                  </div>
                  {isSaved && (
                    <div className="flex items-center justify-center w-8 h-8">
                      <Check className="h-5 w-5 text-green-600" />
                    </div>
                  )}
                </div>
              </div>
              {/* Error message */}
              {hasError && (
                <p className="text-sm text-destructive px-1">
                  {errors[participant.id]}
                </p>
              )}
            </div>
          );
        })}
      </div>

      {/* Submit Button */}
      <div className="flex justify-end pt-2">
        <Button
          size="lg"
          onClick={handleSubmitClick}
          disabled={saveScoresMutation.isPending}
          className="min-w-32"
        >
          {saveScoresMutation.isPending ? "Submitting..." : "Submit Scores"}
        </Button>
      </div>

      {/* Confirmation Dialog */}
      <AlertDialog open={confirmDialogOpen} onOpenChange={setConfirmDialogOpen}>
        <AlertDialogContent className="max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle>Confirm Score Submission</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to submit{" "}
              <strong>{pendingScores.length}</strong> score
              {pendingScores.length > 1 ? "s" : ""}?
            </AlertDialogDescription>
          </AlertDialogHeader>

          {/* Summary of all scores (saved + pending) */}
          {getScoresSummary().length > 0 && (
            <div className="mt-4 pt-4 border-t">
              <h4 className="text-sm font-semibold mb-3">Scores Summary:</h4>
              <div className="grid grid-cols-3 gap-2 max-h-48 overflow-y-auto">
                {getScoresSummary().map((item) => {
                  const isPending = pendingScores.some(
                    (p) => p.candidateNo === item.candidateNo
                  );
                  return (
                    <div
                      key={item.candidateNo}
                      className={`flex items-center gap-2 text-sm bg-background rounded-md p-2 border ${
                        isPending
                          ? "border-primary bg-primary/10"
                          : "border-green-200 bg-green-50"
                      }`}
                    >
                      <Badge variant="default" className="text-xs">
                        #{item.candidateNo}
                      </Badge>
                      <span className="font-medium">{item.score}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="pt-2">
            <span className="text-destructive font-semibold text-sm">
              Once submitted, these scores cannot be changed.
            </span>
          </div>

          <AlertDialogFooter>
            <AlertDialogCancel onClick={handleCancelSave}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmSave}
              disabled={saveScoresMutation.isPending}
              className="bg-primary hover:bg-primary/90"
            >
              {saveScoresMutation.isPending
                ? "Submitting..."
                : "Confirm & Submit"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
