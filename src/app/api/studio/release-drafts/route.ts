import { releaseDraftHandlers } from "@/services/release-draft-api";

export const runtime = "nodejs";

export const GET = releaseDraftHandlers.listOwn;
export const POST = releaseDraftHandlers.createOwn;
