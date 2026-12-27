import { beforeEach, describe, expect, it, vi } from "vitest";

interface FakeServiceRow {
  id: string;
  name: string;
  subdomain: string | null;
  enabled: boolean;
  enabledAt: Date | null;
  enableDurationMinutes: number | null;
}

const mockState = vi.hoisted(() => ({
  enabledServices: [] as FakeServiceRow[],
  disabledIds: [] as string[],
}));

vi.mock("drizzle-orm", () => ({
  eq: (col: string, val: unknown) => ({ col, val }),
}));

vi.mock("@/lib/db", () => ({
  services: {
    id: "services.id",
    enabled: "services.enabled",
  },
  db: {
    select: () => ({
      from: () => ({
        where: async () => mockState.enabledServices,
      }),
    }),
    update: () => ({
      set: (values: { enabled: boolean }) => ({
        where: async (cond: { val: string }) => {
          if (values.enabled === false) {
            mockState.disabledIds.push(cond.val);
          }
        },
      }),
    }),
  },
}));

import { checkAndDisableExpiredServices } from "@/lib/service-scheduler";

describe("checkAndDisableExpiredServices", () => {
  beforeEach(() => {
    mockState.enabledServices = [];
    mockState.disabledIds = [];
  });

  it("does not disable services with enableDurationMinutes: null (Forever) even after > 12 hours", async () => {
    const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    mockState.enabledServices = [
      {
        id: "svc-forever",
        name: "Forever Service",
        subdomain: "forever",
        enabled: true,
        enabledAt: twentyFourHoursAgo,
        enableDurationMinutes: null,
      },
    ];

    const count = await checkAndDisableExpiredServices();
    expect(count).toBe(0);
    expect(mockState.disabledIds).toEqual([]);
  });

  it("disables finite-duration services once expired and keeps unexpired ones enabled", async () => {
    const twoHoursAgo = new Date(Date.now() - 2 * 60 * 60 * 1000);
    const tenMinutesAgo = new Date(Date.now() - 10 * 60 * 1000);

    mockState.enabledServices = [
      {
        id: "svc-expired",
        name: "Expired Service",
        subdomain: "expired",
        enabled: true,
        enabledAt: twoHoursAgo,
        enableDurationMinutes: 60,
      },
      {
        id: "svc-active",
        name: "Active Service",
        subdomain: "active",
        enabled: true,
        enabledAt: tenMinutesAgo,
        enableDurationMinutes: 720,
      },
      {
        id: "svc-forever",
        name: "Forever Service",
        subdomain: "forever",
        enabled: true,
        enabledAt: twoHoursAgo,
        enableDurationMinutes: null,
      },
      {
        id: "svc-no-timestamp",
        name: "No Timestamp",
        subdomain: "notime",
        enabled: true,
        enabledAt: null,
        enableDurationMinutes: 60,
      },
    ];

    const count = await checkAndDisableExpiredServices();
    expect(count).toBe(1);
    expect(mockState.disabledIds).toEqual(["svc-expired"]);
  });
});
