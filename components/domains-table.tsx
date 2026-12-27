"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardContent } from "@/components/ui/card";
import {
  Edit,
  Trash2,
  Star,
  Shield,
  ShieldOff,
  ArrowUp,
  ArrowDown,
  ArrowUpDown,
} from "lucide-react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import type { DomainResponse } from "@/lib/dto/domain.dto";
import {
  sortDomains,
  type DomainSortField,
  type SortDirection,
} from "@/lib/domain-sort";

interface DomainsTableProps {
  domains: DomainResponse[];
  onEdit: (domain: DomainResponse) => void;
  onDelete: (id: string) => void;
}

export function DomainsTable({ domains, onEdit, onDelete }: DomainsTableProps) {
  const [sortField, setSortField] = useState<DomainSortField>("name");
  const [sortDirection, setSortDirection] = useState<SortDirection>("asc");

  const sortedDomains = useMemo(
    () => sortDomains(domains, sortField, sortDirection),
    [domains, sortField, sortDirection]
  );

  const handleSort = (field: DomainSortField) => {
    if (sortField === field) {
      setSortDirection((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortDirection("asc");
    }
  };

  if (domains.length === 0) {
    return (
      <Card className="bg-card border">
        <CardContent className="flex flex-col items-center justify-center py-12">
          <p className="text-lg text-foreground mb-2">
            No domains configured
          </p>
          <p className="text-sm text-muted-foreground text-center">
            Add your first domain to start managing services
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-card border overflow-hidden">
      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow className="border-b border-[var(--border-soft)]">
              <TableHead className="w-[50px]"></TableHead>
              <SortableHead
                label="Name"
                field="name"
                activeField={sortField}
                direction={sortDirection}
                onSort={handleSort}
              />
              <SortableHead
                label="Domain"
                field="domain"
                activeField={sortField}
                direction={sortDirection}
                onSort={handleSort}
              />
              <SortableHead
                label="Certificate"
                field="certificate"
                activeField={sortField}
                direction={sortDirection}
                onSort={handleSort}
              />
              <SortableHead
                label="Cert Resolver"
                field="certResolver"
                activeField={sortField}
                direction={sortDirection}
                onSort={handleSort}
              />
              <SortableHead
                label="Services"
                field="services"
                activeField={sortField}
                direction={sortDirection}
                onSort={handleSort}
                className="text-center"
                buttonClassName="mx-auto"
              />
              <TableHead className="w-[120px]">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sortedDomains.map((domain) => (
              <TableRow key={domain.id} className="border-b border-[var(--border-soft)] last:border-0">
                <TableCell>
                  {domain.isDefault && (
                    <div title="Default Domain">
                      <Star className="h-4 w-4 text-[var(--warn)] fill-current" />
                    </div>
                  )}
                </TableCell>
                <TableCell className="font-medium text-foreground">
                  {domain.name}
                </TableCell>
                <TableCell>
                  <code className="mono text-sm bg-[var(--surface-2)] px-2 py-1 rounded border border-[var(--border-soft)]">
                    {domain.domain}
                  </code>
                </TableCell>
                <TableCell>
                  <Badge
                    variant={domain.useWildcardCert ? "default" : "secondary"}
                    className="gap-1"
                  >
                    {domain.useWildcardCert ? (
                      <>
                        <Shield className="h-3 w-3" />
                        Wildcard
                      </>
                    ) : (
                      <>
                        <ShieldOff className="h-3 w-3" />
                        Individual
                      </>
                    )}
                  </Badge>
                </TableCell>
                <TableCell>
                  <code className="mono text-sm bg-[var(--surface-2)] px-2 py-1 rounded border border-[var(--border-soft)]">
                    {domain.certResolver}
                  </code>
                </TableCell>
                <TableCell className="text-center">
                  <Badge variant="outline">
                    {domain.serviceCount || 0}
                  </Badge>
                </TableCell>
                <TableCell>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => onEdit(domain)}
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                    <ConfirmDialog
                      trigger={
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={(domain.serviceCount ?? 0) > 0}
                          title={(domain.serviceCount ?? 0) > 0 ? "Cannot delete domain with existing services" : "Delete domain"}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      }
                      title="Delete Domain"
                      description={`Are you sure you want to delete the domain "${domain.name}"? This action cannot be undone.`}
                      onConfirm={() => onDelete(domain.id)}
                      variant="destructive"
                      confirmText="Delete"
                    />
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}

function SortableHead({
  label,
  field,
  activeField,
  direction,
  onSort,
  className,
  buttonClassName,
}: {
  label: string;
  field: DomainSortField;
  activeField: DomainSortField;
  direction: SortDirection;
  onSort: (field: DomainSortField) => void;
  className?: string;
  buttonClassName?: string;
}) {
  const isActive = activeField === field;
  const ariaSort = isActive
    ? direction === "asc"
      ? "ascending"
      : "descending"
    : "none";

  return (
    <TableHead className={className} aria-sort={ariaSort}>
      <button
        type="button"
        onClick={() => onSort(field)}
        className={`inline-flex items-center gap-1.5 font-medium transition-colors hover:text-foreground ${
          isActive ? "text-foreground" : ""
        } ${buttonClassName ?? ""}`}
      >
        <span>{label}</span>
        {isActive ? (
          direction === "asc" ? (
            <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
          )
        ) : (
          <ArrowUpDown
            className="h-3.5 w-3.5 text-muted-foreground/50"
            aria-hidden="true"
          />
        )}
      </button>
    </TableHead>
  );
}
