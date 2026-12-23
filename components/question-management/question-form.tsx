"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { Plus, Trash2, CheckCircle2 } from "lucide-react";

const questionFormSchema = z
  .object({
    contest_id: z.number().min(1, "Contest is required"),
    question: z.string().min(1, "Question is required"),
    type: z.enum(["OPTION", "TEXT", "FILE"]),
    points: z.number().min(1, "Points must be at least 1"),
    is_active: z.boolean(),
    options: z
      .array(
        z.object({
          option: z.string().min(1, "Option text is required"),
          is_correct: z.boolean(),
        })
      )
      .optional(),
  })
  .refine(
    (data) => {
      if (data.type === "OPTION") {
        return (
          data.options !== undefined &&
          data.options.length >= 2 &&
          data.options.some((opt) => opt.is_correct)
        );
      }
      return true;
    },
    {
      message:
        "OPTION type questions require at least 2 options and at least one correct option",
      path: ["options"],
    }
  );

type QuestionFormValues = z.infer<typeof questionFormSchema>;

export type Question = {
  id: number;
  contest_id: number;
  question: string;
  type: "OPTION" | "TEXT" | "FILE";
  points: number;
  is_active: boolean;
  contest?: {
    id: number;
    contest: string;
  };
  options?: Array<{
    id?: number;
    option: string;
    is_correct: boolean;
  }>;
};

export type Contest = {
  id: number;
  contest: string;
  is_active: boolean;
};

interface QuestionFormProps {
  question?: Question | null;
  contests: Contest[];
  onSubmit: (data: QuestionFormValues) => void | Promise<void>;
  onCancel: () => void;
  isLoading?: boolean;
}

export function QuestionForm({
  question,
  contests,
  onSubmit,
  onCancel,
  isLoading,
}: QuestionFormProps) {
  const isEditMode = !!question;

  const form = useForm<QuestionFormValues>({
    resolver: zodResolver(questionFormSchema),
    defaultValues: {
      contest_id: question?.contest_id || contests[0]?.id || 0,
      question: question?.question || "",
      type: question?.type || "TEXT",
      points: question?.points || 1,
      is_active: question?.is_active ?? true,
      options:
        question?.type === "OPTION"
          ? question.options?.map((opt) => ({
              option: opt.option,
              is_correct: opt.is_correct,
            })) || [
              { option: "", is_correct: false },
              { option: "", is_correct: false },
            ]
          : undefined,
    },
  });

  const questionType = form.watch("type");

  // Reset form when question changes or when creating new question
  React.useEffect(() => {
    if (isEditMode && question) {
      form.reset({
        contest_id: question.contest_id,
        question: question.question,
        type: question.type,
        points: question.points,
        is_active: question.is_active,
        options:
          question.type === "OPTION"
            ? question.options?.map((opt) => ({
                option: opt.option,
                is_correct: opt.is_correct,
              })) || [
                { option: "", is_correct: false },
                { option: "", is_correct: false },
              ]
            : undefined,
      });
    } else if (!isEditMode) {
      form.reset({
        contest_id: contests[0]?.id || 0,
        question: "",
        type: "TEXT",
        points: 1,
        is_active: true,
        options: undefined,
      });
    }
  }, [question, isEditMode, form, contests]);

  // Handle type change - reset options if changing away from OPTION
  React.useEffect(() => {
    if (questionType !== "OPTION") {
      form.setValue("options", undefined);
    } else {
      const currentOptions = form.getValues("options");
      if (!currentOptions || currentOptions.length < 2) {
        form.setValue("options", [
          { option: "", is_correct: false },
          { option: "", is_correct: false },
        ]);
      }
    }
  }, [questionType, form]);

  const addOption = () => {
    const currentOptions = form.getValues("options") || [];
    form.setValue("options", [
      ...currentOptions,
      { option: "", is_correct: false },
    ]);
  };

  const removeOption = (index: number) => {
    const currentOptions = form.getValues("options") || [];
    if (currentOptions.length > 2) {
      form.setValue(
        "options",
        currentOptions.filter((_, i) => i !== index)
      );
    }
  };

  const handleSubmit = async (data: QuestionFormValues) => {
    // Clean up options if type is not OPTION
    if (data.type !== "OPTION") {
      const { options, ...rest } = data;
      await onSubmit(rest);
    } else {
      await onSubmit(data);
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
        <FormField
          control={form.control}
          name="contest_id"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Contest</FormLabel>
              <FormControl>
                <Select
                  value={field.value.toString()}
                  onValueChange={(value) => field.onChange(parseInt(value))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select a contest" />
                  </SelectTrigger>
                  <SelectContent>
                    {contests.map((contest) => (
                      <SelectItem
                        key={contest.id}
                        value={contest.id.toString()}
                      >
                        {contest.contest}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="question"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Question</FormLabel>
              <FormControl>
                <Textarea
                  placeholder="Enter question text"
                  rows={4}
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="type"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Type</FormLabel>
              <FormControl>
                <Select
                  value={field.value}
                  onValueChange={(value) =>
                    field.onChange(value as "OPTION" | "TEXT" | "FILE")
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select question type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="TEXT">Text</SelectItem>
                    <SelectItem value="OPTION">Option</SelectItem>
                    <SelectItem value="FILE">File</SelectItem>
                  </SelectContent>
                </Select>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="points"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Points</FormLabel>
              <FormControl>
                <Input
                  type="number"
                  min="1"
                  placeholder="Enter points"
                  {...field}
                  onChange={(e) =>
                    field.onChange(parseInt(e.target.value) || 1)
                  }
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        {questionType === "OPTION" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <FormLabel>Options</FormLabel>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={addOption}
              >
                <Plus className="h-4 w-4 mr-2" />
                Add Option
              </Button>
            </div>
            {form.watch("options")?.map((option, index) => (
              <div
                key={index}
                className="flex items-start gap-2 p-3 border rounded-md"
              >
                <div className="flex-1 space-y-2">
                  <FormField
                    control={form.control}
                    name={`options.${index}.option`}
                    render={({ field }) => (
                      <FormItem>
                        <FormControl>
                          <Input
                            placeholder={`Option ${index + 1}`}
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name={`options.${index}.is_correct`}
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center space-x-2 space-y-0">
                        <FormControl>
                          <Checkbox
                            checked={field.value}
                            onCheckedChange={field.onChange}
                          />
                        </FormControl>
                        <FormLabel className="text-sm font-normal flex items-center gap-2">
                          Correct Answer
                          {field.value && (
                            <CheckCircle2 className="h-4 w-4 text-green-600" />
                          )}
                        </FormLabel>
                      </FormItem>
                    )}
                  />
                </div>
                {form.watch("options") && form.watch("options")!.length > 2 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => removeOption(index)}
                    className="mt-1"
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                )}
              </div>
            ))}
            {form.formState.errors.options && (
              <p className="text-sm text-destructive">
                {form.formState.errors.options.message}
              </p>
            )}
          </div>
        )}

        <FormField
          control={form.control}
          name="is_active"
          render={({ field }) => (
            <FormItem className="flex flex-row items-start space-x-3 space-y-0">
              <FormControl>
                <Checkbox
                  checked={field.value}
                  onCheckedChange={field.onChange}
                />
              </FormControl>
              <div className="space-y-1 leading-none">
                <FormLabel>Active</FormLabel>
              </div>
            </FormItem>
          )}
        />

        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit" disabled={isLoading}>
            {isLoading ? "Saving..." : isEditMode ? "Update" : "Create"}
          </Button>
        </div>
      </form>
    </Form>
  );
}
