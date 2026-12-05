import { createStartHandler, defaultStreamHandler } from "@tanstack/react-start/server";
import { keepSupabaseAlive } from "@/lib/supabase-keepalive.server";

const handler = createStartHandler((ctx) => {
  return defaultStreamHandler(ctx);
});

export default {
  fetch: handler,
  scheduled(_controller, env, ctx) {
    ctx.waitUntil(
      keepSupabaseAlive(env).catch((error) => {
        console.error("Supabase scheduled health check failed:", error);
      }),
    );
  },
};
