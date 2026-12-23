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

const judgeFormSchema = z.object({
  name: z.string().min(1, "Name is required"),
  access_code: z
    .string()
    .length(6, "Access code must be exactly 6 characters")
    .regex(/^[A-Za-z0-9]+$/, "Access code must be alphanumeric only"),
});

type JudgeFormValues = z.infer<typeof judgeFormSchema>;

export type Judge = {
  id: number;
  name: string;
  access_code: string;
};

interface JudgeFormProps {
  judge?: Judge | null;
  onSubmit: (data: JudgeFormValues) => void | Promise<void>;
  onCancel: () => void;
  isLoading?: boolean;
}

// Helper function to generate a random 6-character alphanumeric code
function generateAccessCode(): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

export function JudgeForm({
  judge,
  onSubmit,
  onCancel,
  isLoading,
}: JudgeFormProps) {
  const isEditMode = !!judge;

  const form = useForm<JudgeFormValues>({
    resolver: zodResolver(judgeFormSchema),
    defaultValues: {
      name: judge?.name || "",
      access_code: judge?.access_code || "",
    },
  });

  // Reset form when judge changes or when creating new judge
  React.useEffect(() => {
    if (isEditMode && judge) {
      form.reset({
        name: judge.name,
        access_code: judge.access_code,
      });
    } else if (!isEditMode) {
      // Generate new access code when creating
      const newCode = generateAccessCode();
      form.reset({
        name: "",
        access_code: newCode,
      });
    }
  }, [judge, isEditMode, form]);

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
                <Input placeholder="Enter judge name" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="access_code"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Access Code (6 alphanumeric characters)</FormLabel>
              <FormControl>
                {isEditMode ? (
                  <Input
                    placeholder="Enter 6-character access code"
                    maxLength={6}
                    {...field}
                    onChange={(e) => {
                      // Convert to uppercase and filter non-alphanumeric
                      const value = e.target.value
                        .toUpperCase()
                        .replace(/[^A-Z0-9]/g, "");
                      field.onChange(value);
                    }}
                  />
                ) : (
                  <Input
                    value={field.value}
                    readOnly
                    className="font-mono font-semibold bg-muted"
                  />
                )}
              </FormControl>
              {!isEditMode && (
                <p className="text-sm text-muted-foreground">
                  Access code is automatically generated
                </p>
              )}
              <FormMessage />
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



