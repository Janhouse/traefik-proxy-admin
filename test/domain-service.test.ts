/* Backend DomainService.getAllDomains() deterministic sorting tests. */
import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockDomains } = vi.hoisted(() => ({
  mockDomains: [] as Array<Record<string, unknown>>,
}));

vi.mock("@/lib/db", () => ({
  domains: { id: "domains.id" },
  services: { domainId: "services.domainId" },
  db: {
    select: (fields?: Record<string, unknown>) => ({
      from: () => {
        if (fields && "count" in fields) {
          return {
            where: async () => [{ count: 0 }],
          };
        }
        return Promise.resolve(mockDomains);
      },
    }),
  },
}));

import { DomainService } from "@/lib/services/domain.service";

describe("DomainService.getAllDomains", () => {
  beforeEach(() => {
    mockDomains.length = 0;
  });

  it("returns domains sorted case-insensitively by name, then by domain", async () => {
    const now = new Date("2026-01-01T00:00:00Z");
    mockDomains.push(
      {
        id: "1",
        name: "Zebra",
        domain: "zebra.example.com",
        description: null,
        useWildcardCert: true,
        certResolver: "letsencrypt",
        certificateConfigs: null,
        isDefault: false,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: "2",
        name: "alpha",
        domain: "b.example.com",
        description: null,
        useWildcardCert: true,
        certResolver: "letsencrypt",
        certificateConfigs: null,
        isDefault: false,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: "3",
        name: "Alpha",
        domain: "a.example.com",
        description: null,
        useWildcardCert: true,
        certResolver: "letsencrypt",
        certificateConfigs: null,
        isDefault: true,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: "4",
        name: "Beta",
        domain: "beta.example.com",
        description: null,
        useWildcardCert: false,
        certResolver: "acme",
        certificateConfigs: null,
        isDefault: false,
        createdAt: now,
        updatedAt: now,
      }
    );

    const result = await DomainService.getAllDomains();

    expect(result.map((d) => `${d.name}:${d.domain}`)).toEqual([
      "Alpha:a.example.com",
      "alpha:b.example.com",
      "Beta:beta.example.com",
      "Zebra:zebra.example.com",
    ]);
  });
});
