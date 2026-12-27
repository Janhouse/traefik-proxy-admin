// @vitest-environment jsdom
/* Component tests for DomainsTable default alphabetical sorting and
 * interactive column-header sorting. */
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { DomainsTable } from "@/components/domains-table";
import type { DomainResponse } from "@/lib/dto/domain.dto";

afterEach(() => cleanup());

function makeDomain(overrides: Partial<DomainResponse> & { id: string; name: string; domain: string }): DomainResponse {
  const now = new Date("2026-01-01T00:00:00Z");
  return {
    description: null,
    useWildcardCert: true,
    certResolver: "letsencrypt",
    certificateConfigs: null,
    isDefault: false,
    createdAt: now,
    updatedAt: now,
    serviceCount: 0,
    parsedCertificateConfigs: [],
    ...overrides,
  };
}

const sampleDomains: DomainResponse[] = [
  makeDomain({
    id: "3",
    name: "Zeta",
    domain: "alpha.example.com",
    useWildcardCert: true,
    certResolver: "cloudflare",
    serviceCount: 1,
  }),
  makeDomain({
    id: "1",
    name: "beta",
    domain: "zeta.example.com",
    useWildcardCert: false,
    certResolver: "letsencrypt",
    serviceCount: 5,
    isDefault: true,
  }),
  makeDomain({
    id: "2",
    name: "Alpha",
    domain: "mid.example.com",
    useWildcardCert: true,
    certResolver: "acme",
    serviceCount: 2,
  }),
];

function renderedDomainNames(): string[] {
  const rows = screen.getAllByRole("row").slice(1); // skip header row
  return rows.map((row) => within(row).getAllByRole("cell")[1].textContent ?? "");
}

describe("DomainsTable sorting", () => {
  it("defaults to case-insensitive alphabetical ascending order by name", () => {
    render(
      <DomainsTable
        domains={sampleDomains}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />
    );

    expect(renderedDomainNames()).toEqual(["Alpha", "beta", "Zeta"]);
    expect(
      screen.getByRole("columnheader", { name: "Name" }).getAttribute("aria-sort")
    ).toBe("ascending");
    expect(
      screen.getByRole("columnheader", { name: "Domain" }).getAttribute("aria-sort")
    ).toBe("none");
  });

  it("toggles sort direction when clicking the active column header", async () => {
    const user = userEvent.setup();
    render(
      <DomainsTable
        domains={sampleDomains}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />
    );

    await user.click(screen.getByRole("button", { name: "Name" }));
    expect(renderedDomainNames()).toEqual(["Zeta", "beta", "Alpha"]);
    expect(
      screen.getByRole("columnheader", { name: "Name" }).getAttribute("aria-sort")
    ).toBe("descending");

    await user.click(screen.getByRole("button", { name: "Name" }));
    expect(renderedDomainNames()).toEqual(["Alpha", "beta", "Zeta"]);
    expect(
      screen.getByRole("columnheader", { name: "Name" }).getAttribute("aria-sort")
    ).toBe("ascending");
  });

  it("switches to ascending when clicking a different sortable column", async () => {
    const user = userEvent.setup();
    render(
      <DomainsTable
        domains={sampleDomains}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />
    );

    // Sort by Domain (asc -> desc)
    await user.click(screen.getByRole("button", { name: "Domain" }));
    expect(renderedDomainNames()).toEqual(["Zeta", "Alpha", "beta"]);
    expect(
      screen.getByRole("columnheader", { name: "Domain" }).getAttribute("aria-sort")
    ).toBe("ascending");
    expect(
      screen.getByRole("columnheader", { name: "Name" }).getAttribute("aria-sort")
    ).toBe("none");

    await user.click(screen.getByRole("button", { name: "Domain" }));
    expect(renderedDomainNames()).toEqual(["beta", "Alpha", "Zeta"]);

    // Sort by Cert Resolver (resets to asc)
    await user.click(screen.getByRole("button", { name: "Cert Resolver" }));
    expect(renderedDomainNames()).toEqual(["Alpha", "Zeta", "beta"]);

    // Sort by Certificate (Individual < Wildcard; tie-broken by name)
    await user.click(screen.getByRole("button", { name: "Certificate" }));
    expect(renderedDomainNames()).toEqual(["beta", "Alpha", "Zeta"]);

    // Sort by Services (numeric: 1, 2, 5 -> 5, 2, 1)
    await user.click(screen.getByRole("button", { name: "Services" }));
    expect(renderedDomainNames()).toEqual(["Zeta", "Alpha", "beta"]);

    await user.click(screen.getByRole("button", { name: "Services" }));
    expect(renderedDomainNames()).toEqual(["beta", "Alpha", "Zeta"]);
  });

  it("breaks ties deterministically by domain when names match", () => {
    const tied = [
      makeDomain({ id: "b", name: "Shared", domain: "b.example.com" }),
      makeDomain({ id: "a", name: "shared", domain: "a.example.com" }),
    ];

    render(
      <DomainsTable domains={tied} onEdit={vi.fn()} onDelete={vi.fn()} />
    );

    const rows = screen.getAllByRole("row").slice(1);
    const renderedFdqns = rows.map(
      (row) => within(row).getAllByRole("cell")[2].textContent ?? ""
    );
    expect(renderedFdqns).toEqual(["a.example.com", "b.example.com"]);
  });

  it("keeps Actions column non-sortable", () => {
    render(
      <DomainsTable
        domains={sampleDomains}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />
    );

    const actionsHeader = screen.getByRole("columnheader", { name: "Actions" });
    expect(actionsHeader.getAttribute("aria-sort")).toBeNull();
    expect(within(actionsHeader).queryByRole("button")).toBeNull();
  });
});
