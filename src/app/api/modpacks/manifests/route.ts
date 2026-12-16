import { modpackManifestHandlers } from "@/services/modpack-manifest-api";

export const runtime = "nodejs";

export const GET = modpackManifestHandlers.listOwn;
export const POST = modpackManifestHandlers.createOwn;
