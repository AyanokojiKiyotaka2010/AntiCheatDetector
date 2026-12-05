import { createFileRoute } from "@tanstack/react-router";
import { RegisterPage } from "@/components/auth/registerPage";

export const Route = createFileRoute("/register")({
  ssr: false,
  component: RegisterPage,
});