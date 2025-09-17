import { NextRequest, NextResponse } from 'next/server';

// Simple wrapper to surface errors for App Router
export const tryRoute = (fn: (req: NextRequest) => Promise<Response>) => async (req: NextRequest): Promise<Response> => {
  try {
    return await fn(req);
  } catch (e) {
    console.error("[API_ERROR]", req.url || req.nextUrl?.pathname);
    console.error("Error details:", e);
    console.error("Stack trace:", e instanceof Error ? e.stack : 'No stack trace available');
    return new Response(JSON.stringify({ error: "Internal error" }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};

// For Pages Router compatibility (if needed)
export const tryRoutePages = (fn: (req: any, res: any) => Promise<void>) => async (req: any, res: any): Promise<void> => {
  try {
    await fn(req, res);
  } catch (e) {
    console.error("[API_ERROR]", req.url, e);
    res.status(500).json({ error: "Internal error" });
  }
};