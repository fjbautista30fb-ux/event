"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { QuestionCard } from "./question-card";
import { useWebSocket } from "@/lib/useWebSocket";
import { useTabSwitchWarning } from "./use-tab-switch-warning";

interface Option {
  id: number;
  option: string;
  is_correct: boolean;
}

interface Question {
  id: number;
  question: string;
  type: string;
  points: number;
  is_active: boolean;
  options: Option[];
}

interface QuestionsListProps {
  initialQuestions: Question[];
  teamId: number;
  teamName: string;
}

export function QuestionsList({
  initialQuestions,
  teamId,
  teamName,
}: QuestionsListProps) {
  const [questions, setQuestions] = useState<Question[]>(initialQuestions);
  const router = useRouter();

  // Handle question status changes via WebSocket
  const handleQuestionStatusChange = useCallback(
    (data: { questionId: number; is_active: boolean }) => {
      // Refetch questions by refreshing the page data
      router.refresh();
    },
    [router]
  );

  // Set up WebSocket connection
  useWebSocket({
    onQuestionStatusChange: handleQuestionStatusChange,
  });

  // Update questions when initialQuestions changes (from router.refresh())
  useEffect(() => {
    setQuestions(initialQuestions);
  }, [initialQuestions]);

  // Filter to ensure only active questions with at least one option are displayed
  // Deduplicate by question id to prevent duplicates
  const activeQuestionsWithOptions = questions
    .filter((q) => q.is_active === true && q.options.length > 0)
    .filter((q, index, self) => index === self.findIndex((t) => t.id === q.id));

  // Only watch for tab switches while a question is on screen
  useTabSwitchWarning(teamId, teamName, activeQuestionsWithOptions.length > 0);

  return (
    <div className="space-y-6">
      {activeQuestionsWithOptions.length > 0 ? (
        activeQuestionsWithOptions.map((question) => (
          <QuestionCard key={question.id} question={question} teamId={teamId} />
        ))
      ) : (
        <div className="text-center py-12">
          <p className="text-muted-foreground">
            No questions available at the moment.
          </p>
        </div>
      )}
    </div>
  );
}
