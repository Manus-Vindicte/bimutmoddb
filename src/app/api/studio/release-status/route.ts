/** Öffentlicher Upstream-Status eines Releases (PT-BMD-011); Logik im Service. */
import { releaseStatusHandler } from "@/services/upstream-release-api";

export const runtime = "nodejs";

export const GET = releaseStatusHandler;
