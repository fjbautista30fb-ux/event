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
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";

const participantFormSchema = z.object({
  name: z.string().min(1, "Name is required"),
  candidate_no: z
    .number()
    .int("Candidate number must be an integer")
    .positive("Candidate number must be positive"),
  pc_id: z
    .number()
    .int("Category must be valid")
    .positive("Category is required"),
  is_active: z.boolean(),
});

type ParticipantFormValues = z.infer<typeof participantFormSchema>;

export type Participant = {
  id: number;
  name: string;
  candidate_no: number;
  pc_id: number;
  category_name?: string;
  is_active: boolean;
};

export type PageantCategory = {
  id: number;
  category: string;
  is_active: boolean;
};

interface ParticipantFormProps {
  participant?: Participant | null;
  categories: PageantCategory[];
  onSubmit: (data: ParticipantFormValues) => void | Promise<void>;
  onCancel: () => void;
  isLoading?: boolean;
}

export function ParticipantForm({
  participant,
  categories,
  onSubmit,
  onCancel,
  isLoading,
}: ParticipantFormProps) {
  const isEditMode = !!participant;

  const form = useForm<ParticipantFormValues>({
    resolver: zodResolver(participantFormSchema),
    defaultValues: {
      name: participant?.name || "",
      candidate_no: participant?.candidate_no ?? undefined,
      pc_id: participant?.pc_id ?? categories[0]?.id ?? undefined,
      is_active: participant?.is_active ?? true,
    },
  });

  // Reset form when participant changes or when creating new participant
  React.useEffect(() => {
    if (isEditMode && participant) {
      form.reset({
        name: participant.name,
        candidate_no: participant.candidate_no,
        pc_id: participant.pc_id,
        is_active: participant.is_active,
      });
    } else if (!isEditMode) {
      form.reset({
        name: "",
        candidate_no: undefined,
        pc_id: categories[0]?.id ?? undefined,
        is_active: true,
      });
    }
  }, [participant, isEditMode, form, categories]);

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Name</FormLabel>
              <FormControl>
                <Input placeholder="Enter participant name" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="candidate_no"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Candidate Number</FormLabel>
              <FormControl>
                <Input
                  type="number"
                  placeholder="Enter candidate number"
                  min="1"
                  value={field.value ?? ""}
                  onChange={(e) => {
                    const value = e.target.value;
                    if (value === "" || value === null || value === undefined) {
                      // Set to undefined to trigger validation
                      field.onChange(undefined as any);
                    } else {
                      const numValue = Number(value);
                      if (!isNaN(numValue) && numValue > 0) {
                        field.onChange(numValue);
                      }
                    }
                  }}
                  onBlur={field.onBlur}
                  name={field.name}
                  ref={field.ref}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="pc_id"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Category</FormLabel>
              <Select
                onValueChange={(value) => {
                  const numValue = parseInt(value, 10);
                  if (!isNaN(numValue)) {
                    field.onChange(numValue);
                  }
                }}
                value={field.value ? field.value.toString() : ""}
              >
                <FormControl>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select a category" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {categories.map((category) => (
                    <SelectItem
                      key={category.id}
                      value={category.id.toString()}
                    >
                      {category.category}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="is_active"
          render={({ field }) => (
            <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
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
                <p className="text-sm text-muted-foreground">
                  Participant is active and can receive scores
                </p>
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
