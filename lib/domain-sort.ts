export type DomainSortField =
  | "name"
  | "domain"
  | "certificate"
  | "certResolver"
  | "services";

export type SortDirection = "asc" | "desc";

export interface SortableDomain {
  name: string;
  domain: string;
  useWildcardCert: boolean;
  certResolver: string;
  serviceCount?: number;
}

function compareText(a: string, b: string): number {
  return a.localeCompare(b, undefined, { sensitivity: "base" });
}

export function sortDomains<T extends SortableDomain>(
  domains: readonly T[],
  field: DomainSortField = "name",
  direction: SortDirection = "asc"
): T[] {
  const dir = direction === "asc" ? 1 : -1;

  return [...domains].sort((a, b) => {
    let cmp = 0;

    switch (field) {
      case "name":
        cmp = compareText(a.name, b.name);
        break;
      case "domain":
        cmp = compareText(a.domain, b.domain);
        break;
      case "certificate":
        cmp = compareText(
          a.useWildcardCert ? "Wildcard" : "Individual",
          b.useWildcardCert ? "Wildcard" : "Individual"
        );
        break;
      case "certResolver":
        cmp = compareText(a.certResolver, b.certResolver);
        break;
      case "services":
        cmp = (a.serviceCount ?? 0) - (b.serviceCount ?? 0);
        break;
    }

    if (cmp !== 0) return cmp * dir;

    const byName = compareText(a.name, b.name);
    if (byName !== 0) return byName;

    return compareText(a.domain, b.domain);
  });
}
