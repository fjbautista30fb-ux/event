"use client";

import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

interface QuestionControlButtonsProps {
  activeQuestionId: number | null;
  nextQuestionId?: number | null;
  previousQuestionId?: number | null;
}

export function QuestionControlButtons({
  activeQuestionId,
  nextQuestionId,
  previousQuestionId,
}: QuestionControlButtonsProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingPrevious, setIsLoadingPrevious] = useState(false);
  const [open, setOpen] = useState(false);
  const [openPrevious, setOpenPrevious] = useState(false);
  const [timerSeconds, setTimerSeconds] = useState<string>("30");
  const router = useRouter();

  const handleNextQuestion = async () => {
    if (!nextQuestionId) {
      toast.error("No next question available");
      return;
    }

    // Validate timer input
    const timerValue = parseInt(timerSeconds, 10);
    if (isNaN(timerValue) || timerValue <= 0) {
      toast.error("Please enter a valid timer value (positive number)");
      return;
    }

    setIsLoading(true);
    try {
      // Only deactivate current question if there is one
      if (activeQuestionId !== null) {
        const deactivateResponse = await fetch(
          `/api/questions/${activeQuestionId}`,
          {
            method: "PUT",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ is_active: false }),
          }
        );

        if (!deactivateResponse.ok) {
          const error = await deactivateResponse.json();
          throw new Error(
            error.error || "Failed to deactivate current question"
          );
        }
      }

      // Activate next question with timer
      const activateResponse = await fetch(`/api/questions/${nextQuestionId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ is_active: true, timer: timerValue }),
      });

      if (!activateResponse.ok) {
        const error = await activateResponse.json();
        throw new Error(error.error || "Failed to activate next question");
      }

      const successMessage =
        activeQuestionId === null
          ? "Started the contest"
          : "Moved to next question";
      toast.success(successMessage);
      setOpen(false);
      // Reset timer input
      setTimerSeconds("30");
      // Use a small delay to ensure database transaction is committed
      setTimeout(() => {
        router.refresh();
      }, 100);
    } catch (error) {
      console.error("Error moving to next question:", error);
      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to move to next question"
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handlePreviousQuestion = async () => {
    if (!previousQuestionId) {
      toast.error("No previous question available");
      return;
    }

    setIsLoadingPrevious(true);
    try {
      // Deactivate current question
      const deactivateResponse = await fetch(
        `/api/questions/${activeQuestionId}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ is_active: false }),
        }
      );

      if (!deactivateResponse.ok) {
        const error = await deactivateResponse.json();
        throw new Error(error.error || "Failed to deactivate current question");
      }

      // Activate previous question
      const activateResponse = await fetch(
        `/api/questions/${previousQuestionId}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ is_active: true }),
        }
      );

      if (!activateResponse.ok) {
        const error = await activateResponse.json();
        throw new Error(error.error || "Failed to activate previous question");
      }

      toast.success("Moved to previous question");
      setOpenPrevious(false);
      // Use a small delay to ensure database transaction is committed
      setTimeout(() => {
        router.refresh();
      }, 100);
    } catch (error) {
      console.error("Error moving to previous question:", error);
      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to move to previous question"
      );
    } finally {
      setIsLoadingPrevious(false);
    }
  };

  return (
    <div className="flex gap-2">
      {/* Previous Question Button */}
      <AlertDialog open={openPrevious} onOpenChange={setOpenPrevious}>
        <AlertDialogTrigger asChild>
          <Button
            disabled={isLoadingPrevious || isLoading || !previousQuestionId}
            variant="outline"
            size="lg"
            className="flex-1"
          >
            Previous Question
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Confirm Move to Previous Question
            </AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to move back to the previous question? This
              will deactivate the current question and activate the previous
              one.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isLoadingPrevious}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handlePreviousQuestion}
              disabled={isLoadingPrevious}
            >
              {isLoadingPrevious ? "Moving..." : "Confirm"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Next Question / Start Button */}
      <AlertDialog open={open} onOpenChange={setOpen}>
        <AlertDialogTrigger asChild>
          <Button
            disabled={isLoading || isLoadingPrevious || !nextQuestionId}
            variant="outline"
            size="lg"
            className="flex-1"
          >
            {activeQuestionId === null ? "Start" : "Next Question"}
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {activeQuestionId === null
                ? "Confirm Start Contest"
                : "Confirm Move to Next Question"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {activeQuestionId === null
                ? "Are you sure you want to start the contest? This will activate the first question."
                : "Are you sure you want to move to the next question? This will deactivate the current question and activate the next one."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="py-4">
            <Label htmlFor="timer" className="text-sm font-medium">
              Timer (seconds)
            </Label>
            <Input
              id="timer"
              type="number"
              min="1"
              value={timerSeconds}
              onChange={(e) => setTimerSeconds(e.target.value)}
              placeholder="30"
              className="mt-2"
              disabled={isLoading}
            />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isLoading}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleNextQuestion}
              disabled={isLoading}
            >
              {isLoading
                ? activeQuestionId === null
                  ? "Starting..."
                  : "Moving..."
                : "Confirm"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

interface CollectButtonProps {
  activeQuestionId: number;
}

export function CollectButton({ activeQuestionId }: CollectButtonProps) {
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const handleCollect = async () => {
    setIsLoading(true);
    try {
      // Collect answers - this triggers evaluation of all answers for the active question
      // The answers are already stored, we just need to mark that collection is done

      // Dispatch event for same-tab communication
      const event = new CustomEvent("answers-collected", {
        detail: { questionId: activeQuestionId },
      });
      window.dispatchEvent(event);

      // Use localStorage to notify other tabs/windows and same-tab polling
      const timestamp = Date.now().toString();
      localStorage.setItem("answers-collected-timestamp", timestamp);

      console.log("Answers collected event dispatched");
      toast.success("Answers collected successfully");
      router.refresh();
    } catch (error) {
      console.error("Error collecting answers:", error);
      toast.error("Failed to collect answers");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Button
      onClick={handleCollect}
      disabled={isLoading}
      variant="default"
      size="sm"
    >
      Collect Answers
    </Button>
  );
}
