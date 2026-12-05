import { createStart } from "@tanstack/react-start";
import { authMiddleware } from "./lib/auth-middleware.js";

export const startInstance = createStart(() => ({
  functionMiddleware: [authMiddleware],
}));
