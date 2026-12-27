import { NextRequest, NextResponse } from "next/server";
import { getGlobalConfig, updateGlobalConfig, GlobalTraefikConfig } from "@/lib/app-config";

export async function GET() {
  try {
    const config = await getGlobalConfig();
    return NextResponse.json(config);
  } catch (error) {
    console.error("Error fetching global config:", error);
    return NextResponse.json(
      { error: "Failed to fetch configuration" },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json() as GlobalTraefikConfig;
    
    // Validate required fields
    if (!body.adminPanelDomain) {
      return NextResponse.json(
        { error: "Admin panel domain is required" },
        { status: 400 }
      );
    }

    // Ensure array fields are arrays (legacy single `defaultEntrypoint` is
    // still accepted and migrated inside updateGlobalConfig)
    if (!Array.isArray(body.globalMiddlewares)) {
      body.globalMiddlewares = [];
    }
    if (
      body.defaultEntrypoints !== undefined &&
      !Array.isArray(body.defaultEntrypoints)
    ) {
      body.defaultEntrypoints = [];
    }

    if (
      body.defaultEnableDurationMinutes !== undefined &&
      body.defaultEnableDurationMinutes !== null &&
      (typeof body.defaultEnableDurationMinutes !== "number" ||
        !Number.isInteger(body.defaultEnableDurationMinutes) ||
        body.defaultEnableDurationMinutes <= 0)
    ) {
      return NextResponse.json(
        { error: "Default service duration must be null (forever) or a positive integer" },
        { status: 400 }
      );
    }

    await updateGlobalConfig(body);
    
    // Return the updated configuration
    const updatedConfig = await getGlobalConfig();
    return NextResponse.json(updatedConfig);
  } catch (error) {
    console.error("Error updating global config:", error);
    return NextResponse.json(
      { error: "Failed to update configuration" },
      { status: 500 }
    );
  }
}