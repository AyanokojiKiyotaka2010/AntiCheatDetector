import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { importFromChessCom, importFromLichess } from "@/lib/chess/sources.server";

const ImportInput = z.object({
  source: z.enum(["chesscom", "lichess"]),
  username: z.string().trim().min(1).max(50),
  format: z.enum(["all", "bullet", "blitz", "rapid", "classical"]),
  period: z.enum(["latest", "month", "year"]),
  month: z.string().regex(/^\d{4}-\d{2}$/).optional(),
  year: z.string().regex(/^\d{4}$/).optional(),
  max: z.number().int().min(1).max(500),
  since: z.number().int().optional(),
});

// Pulls public games from a platform and hands back one PGN document.
// No key or paid tier is involved on either side.
export const importPlatformGames = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(ImportInput)
  .handler(({ data }) => (data.source === "lichess" ? importFromLichess(data) : importFromChessCom(data)));