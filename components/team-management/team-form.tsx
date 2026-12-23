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
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";

const teamFormSchema = z.object({
  team_name: z.string().min(1, "Team name is required"),
  access_code: z
    .string()
    .length(6, "Access code must be exactly 6 characters")
    .regex(/^[A-Za-z0-9]+$/, "Access code must be alphanumeric only"),
  is_active: z.boolean(),
});

type TeamFormValues = z.infer<typeof teamFormSchema>;

export type Team = {
  id: number;
  team_name: string;
  access_code: string;
  is_active: boolean;
};

interface TeamFormProps {
  team?: Team | null;
  onSubmit: (data: TeamFormValues) => void | Promise<void>;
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

export function TeamForm({
  team,
  onSubmit,
  onCancel,
  isLoading,
}: TeamFormProps) {
  const isEditMode = !!team;

  const form = useForm<TeamFormValues>({
    resolver: zodResolver(teamFormSchema),
    defaultValues: {
      team_name: team?.team_name || "",
      access_code: team?.access_code || "",
      is_active: team?.is_active ?? true,
    },
  });

  // Reset form when team changes or when creating new team
  React.useEffect(() => {
    if (isEditMode && team) {
      form.reset({
        team_name: team.team_name,
        access_code: team.access_code,
        is_active: team.is_active,
      });
    } else if (!isEditMode) {
      // Generate new access code when creating
      const newCode = generateAccessCode();
      form.reset({
        team_name: "",
        access_code: newCode,
        is_active: true,
      });
    }
  }, [team, isEditMode, form]);

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField
          control={form.control}
          name="team_name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Team Name</FormLabel>
              <FormControl>
                <Input placeholder="Enter team name" {...field} />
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
