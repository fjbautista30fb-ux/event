"use client";

import * as React from "react";
import {
  useReactTable,
  getCoreRowModel,
  getExpandedRowModel,
  getPaginationRowModel,
  flexRender,
  type ColumnDef,
} from "@tanstack/react-table";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Edit2, Trash2, ChevronDown, ChevronRight } from "lucide-react";
import type { Rubric } from "./rubric-form";

interface RubricTableProps {
  data: Rubric[];
  onEdit: (rubric: Rubric) => void;
  onDelete: (rubric: Rubric) => void;
  onToggleCriteria: (criteriaId: number, isActive: boolean) => void;
  isLoading?: boolean;
}

export function RubricTable({
  data,
  onEdit,
  onDelete,
  onToggleCriteria,
  isLoading,
}: RubricTableProps) {
  const columns = React.useMemo<ColumnDef<Rubric>[]>(
    () => [
      {
        id: "expander",
        header: () => null,
        cell: ({ row }) => {
          const hasCriteria = row.original.criteria && row.original.criteria.length > 0;
          return hasCriteria ? (
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => row.toggleExpanded()}
            >
              {row.getIsExpanded() ? (
                <ChevronDown className="h-4 w-4" />
              ) : (
                <ChevronRight className="h-4 w-4" />
              )}
            </Button>
          ) : null;
        },
      },
      {
        accessorKey: "id",
        header: "ID",
        cell: (info) => info.getValue(),
      },
      {
        accessorKey: "rubric",
        header: "Rubric Name",
        cell: (info) => {
          const rubric = info.getValue() as string;
          return (
            <span className="max-w-md truncate block" title={rubric}>
              {rubric}
            </span>
          );
        },
      },
      {
        accessorKey: "criteria",
        header: "Criteria Count",
        cell: (info) => {
          const criteria = info.getValue() as Rubric["criteria"];
          return criteria?.length || 0;
        },
      },
      {
        id: "actions",
        header: "Actions",
        cell: ({ row }) => {
          const rubric = row.original;
          return (
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => onEdit(rubric)}
                disabled={isLoading}
              >
                <Edit2 className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => onDelete(rubric)}
                disabled={isLoading}
              >
                <Trash2 className="h-4 w-4 text-destructive" />
              </Button>
            </div>
          );
        },
      },
    ],
    [isLoading, onEdit, onDelete]
  );

  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getExpandedRowModel: getExpandedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: {
      pagination: {
        pageSize: 10,
      },
    },
  });

  return (
    <div className="space-y-4">
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <TableHead key={header.id}>
                    {header.isPlaceholder
                      ? null
                      : flexRender(
                          header.column.columnDef.header,
                          header.getContext()
                        )}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows?.length ? (
              table.getRowModel().rows.map((row) => (
                <React.Fragment key={row.id}>
                  <TableRow
                    data-state={row.getIsSelected() && "selected"}
                  >
                    {row.getVisibleCells().map((cell) => (
                      <TableCell key={cell.id}>
                        {flexRender(
                          cell.column.columnDef.cell,
                          cell.getContext()
                        )}
                      </TableCell>
                    ))}
                  </TableRow>
                  {row.getIsExpanded() && row.original.criteria && (
                    <TableRow>
                      <TableCell colSpan={columns.length} className="bg-muted/50">
                        <div className="p-4 space-y-2">
                          <h4 className="font-semibold mb-3">Criteria</h4>
                          <div className="space-y-2">
                            {row.original.criteria.map((criterion) => (
                              <div
                                key={criterion.id}
                                className="flex items-center justify-between p-3 bg-background border rounded-md"
                              >
                                <div className="flex-1">
                                  <p className="font-medium">{criterion.citerion}</p>
                                  <p className="text-sm text-muted-foreground">
                                    Points: {criterion.points}
                                  </p>
                                </div>
                                <div className="flex items-center gap-3">
                                  <div className="flex items-center space-x-2">
                                    <Checkbox
                                      checked={criterion.is_active}
                                      onCheckedChange={(checked) => {
                                        if (criterion.id) {
                                          onToggleCriteria(
                                            criterion.id,
                                            checked === true
                                          );
                                        }
                                      }}
                                      disabled={isLoading || !criterion.id}
                                    />
                                    <label className="text-sm font-medium">
                                      Active
                                    </label>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      </TableCell>
                    </TableRow>
                  )}
                </React.Fragment>
              ))
            ) : (
              <TableRow>
                <TableCell
                  colSpan={columns.length}
                  className="h-24 text-center"
                >
                  No rubrics found.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      <div className="flex items-center justify-end space-x-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => table.previousPage()}
          disabled={!table.getCanPreviousPage()}
        >
          Previous
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => table.nextPage()}
          disabled={!table.getCanNextPage()}
        >
          Next
        </Button>
      </div>
    </div>
  );
}

