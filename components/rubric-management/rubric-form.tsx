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
import { Select } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { Plus, Trash2 } from "lucide-react";

const rubricFormSchema = z.object({
  rubric: z.string().min(1, "Rubric name is required"),
  criteria: z
    .array(
      z.object({
        id: z.number().optional(),
        citerion: z.string().min(1, "Criterion text is required"),
        points: z.number().min(1, "Points must be at least 1"),
        is_active: z.boolean(),
      })
    )
    .optional(),
});

type RubricFormValues = z.infer<typeof rubricFormSchema>;

export type Rubric = {
  id: number;
  rubric: string;
  criteria?: Array<{
    id?: number;
    citerion: string;
    points: number;
    is_active: boolean;
  }>;
};

interface RubricFormProps {
  rubric?: Rubric | null;
  onSubmit: (data: RubricFormValues) => void | Promise<void>;
  onCancel: () => void;
  isLoading?: boolean;
}

export function RubricForm({
  rubric,
  onSubmit,
  onCancel,
  isLoading,
}: RubricFormProps) {
  const isEditMode = !!rubric;

  const form = useForm<RubricFormValues>({
    resolver: zodResolver(rubricFormSchema),
    defaultValues: {
      rubric: rubric?.rubric || "",
      criteria:
        rubric?.criteria?.map((c) => ({
          id: c.id,
          citerion: c.citerion,
          points: c.points,
          is_active: c.is_active,
        })) || [],
    },
  });

  // Reset form when rubric changes
  React.useEffect(() => {
    if (isEditMode && rubric) {
      form.reset({
        rubric: rubric.rubric,
        criteria:
          rubric.criteria?.map((c) => ({
            id: c.id,
            citerion: c.citerion,
            points: c.points,
            is_active: c.is_active,
          })) || [],
      });
    } else if (!isEditMode) {
      form.reset({
        rubric: "",
        criteria: [],
      });
    }
  }, [rubric, isEditMode, form]);

  const addCriteria = () => {
    const currentCriteria = form.getValues("criteria") || [];
    form.setValue("criteria", [
      ...currentCriteria,
      { id: undefined, citerion: "", points: 1, is_active: false },
    ]);
  };

  const removeCriteria = (index: number) => {
    const currentCriteria = form.getValues("criteria") || [];
    form.setValue(
      "criteria",
      currentCriteria.filter((_, i) => i !== index)
    );
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField
          control={form.control}
          name="rubric"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Rubric Name</FormLabel>
              <FormControl>
                <Input placeholder="Enter rubric name" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <FormLabel>Criteria</FormLabel>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={addCriteria}
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Criteria
            </Button>
          </div>
          {form.watch("criteria")?.map((criterion, index) => (
            <div
              key={index}
              className="flex items-start gap-2 p-3 border rounded-md"
            >
              <div className="flex-1 space-y-2">
                <FormField
                  control={form.control}
                  name={`criteria.${index}.citerion`}
                  render={({ field }) => (
                    <FormItem>
                      <FormControl>
                        <Input placeholder="Criterion description" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="flex items-center gap-4">
                  <FormField
                    control={form.control}
                    name={`criteria.${index}.points`}
                    render={({ field }) => (
                      <FormItem className="flex-1">
                        <FormLabel>Points</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            min="1"
                            placeholder="Points"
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
                  <FormField
                    control={form.control}
                    name={`criteria.${index}.is_active`}
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center space-x-3 space-y-0 pt-8">
                        <FormControl>
                          <Checkbox
                            checked={field.value}
                            onCheckedChange={(checked) => {
                              field.onChange(checked === true);
                            }}
                          />
                        </FormControl>
                        <div className="space-y-1 leading-none">
                          <FormLabel>Active</FormLabel>
                        </div>
                      </FormItem>
                    )}
                  />
                </div>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={() => removeCriteria(index)}
                className="mt-1"
              >
                <Trash2 className="h-4 w-4 text-destructive" />
              </Button>
            </div>
          ))}
          {form.watch("criteria")?.length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-4">
              No criteria added. Click "Add Criteria" to add one.
            </p>
          )}
        </div>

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
