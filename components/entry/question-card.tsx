"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useTimer } from "@/lib/timer-context";
import { CheckCircle2, XCircle } from "lucide-react";

interface Option {
  id: number;
  option: string;
  is_correct: boolean;
}

interface QuestionCardProps {
  question: {
    id: number;
    question: string;
    points: number;
    options: Option[];
  };
  teamId: number;
}

// Fisher-Yates shuffle algorithm
function shuffleArray<T>(array: T[]): T[] {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

export function QuestionCard({ question, teamId }: QuestionCardProps) {
  const [selectedValue, setSelectedValue] = useState<string>("");
  const [shuffledOptions, setShuffledOptions] = useState<Option[]>(
    question.options
  );
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
  const { isTimerDone } = useTimer();

  // Find the correct answer option
  const correctOption = question.options.find((opt) => opt.is_correct);

  // Shuffle options only on client side after hydration
  useEffect(() => {
    setShuffledOptions(shuffleArray(question.options));
    setIsSubmitted(false);
    setIsCorrect(null);
    setSelectedValue("");
  }, [question.id]);

  // Fetch existing answer when component mounts or question changes
  useEffect(() => {
    const fetchExistingAnswer = async () => {
      try {
        const response = await fetch(
          `/api/answers?question_id=${question.id}&team_id=${teamId}`
        );

        if (response.ok) {
          const data = await response.json();
          if (data && data.answer) {
            setSelectedValue(data.answer);
            setIsSubmitted(true);
            setIsCorrect(data.is_correct);
          }
        }
      } catch (error) {
        console.error("Error fetching existing answer:", error);
      }
    };

    fetchExistingAnswer();
  }, [question.id, teamId]);

  // Manual submit handler
  const handleSubmit = async () => {
    if (isSubmitted) return;

    try {
      const response = await fetch("/api/answers", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          question_id: question.id,
          team_id: teamId,
          answer: selectedValue || "",
        }),
      });

      if (response.ok) {
        const data = await response.json();
        setIsSubmitted(true);
        setIsCorrect(data.is_correct);

        // Dispatch event to update score
        window.dispatchEvent(new Event("score-updated"));

        // Notify ranking page that an answer was submitted
        const event = new CustomEvent("answer-submitted", {
          detail: {
            questionId: question.id,
            teamId,
            isCorrect: data.is_correct,
          },
        });
        window.dispatchEvent(event);

        // Use localStorage to notify other tabs/windows
        const timestamp = Date.now().toString();
        localStorage.setItem("answer-submitted-timestamp", timestamp);
      } else {
        console.error("Failed to submit answer");
      }
    } catch (error) {
      console.error("Error submitting answer:", error);
    }
  };

  return (
    <Card className="w-full">
      <CardHeader>
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1">
            <div className="mb-2">
              <Badge variant="outline" className="text-xs">
                {question.points} {question.points === 1 ? "point" : "points"}
              </Badge>
            </div>
            <CardTitle className="text-base sm:text-lg">
              {question.question}
            </CardTitle>
          </div>
          {isSubmitted && isCorrect !== null && (
            <Badge
              variant={isCorrect ? "default" : "destructive"}
              className="gap-1.5 shrink-0"
            >
              {isCorrect ? (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Correct
                </>
              ) : (
                <>
                  <XCircle className="h-3.5 w-3.5" />
                  Incorrect
                </>
              )}
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent>
        <RadioGroup
          value={selectedValue}
          onValueChange={setSelectedValue}
          disabled={isTimerDone || isSubmitted}
          className="grid gap-2 sm:gap-3"
        >
          {shuffledOptions.map((option) => {
            const isSelected = selectedValue === option.option;
            const isCorrectOption = option.is_correct;
            const showResults = isSubmitted && isCorrect !== null;

            return (
              <label
                key={option.id}
                htmlFor={`option-${option.id}`}
                className={cn(
                  "flex items-center gap-3 rounded-lg p-3 sm:p-4 transition-all",
                  "border-2",
                  isTimerDone || isSubmitted
                    ? "cursor-not-allowed opacity-50"
                    : "cursor-pointer hover:bg-accent",
                  isSelected
                    ? "border-primary! border bg-primary/20 dark:bg-primary/30 shadow-lg"
                    : "border-border"
                )}
              >
                <div className="flex-1 min-w-0 flex items-center gap-2">
                  <span
                    className={cn(
                      "text-sm sm:text-base font-medium wrap-break-word",
                      isSelected && "text-primary font-semibold"
                    )}
                  >
                    {option.option}
                  </span>
                  {showResults && isCorrectOption && (
                    <CheckCircle2 className="h-4 w-4 text-green-600 dark:text-green-400 shrink-0" />
                  )}
                </div>
                <RadioGroupItem
                  value={option.option}
                  id={`option-${option.id}`}
                  disabled={isTimerDone || isSubmitted}
                  className={cn(
                    "shrink-0",
                    isSelected && "opacity-0 pointer-events-none w-0"
                  )}
                />
              </label>
            );
          })}
        </RadioGroup>
        <div className="mt-4 flex justify-end">
          <Button
            onClick={handleSubmit}
            disabled={!isTimerDone || isSubmitted}
            className="min-w-[120px]"
          >
            {isSubmitted
              ? "Submitted"
              : !isTimerDone
              ? "Wait for timer..."
              : "Submit Answer"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
