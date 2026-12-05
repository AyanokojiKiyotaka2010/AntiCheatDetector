import { useState } from "react";
import { Palette } from "lucide-react";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import ThemePanel from "@/components/theme/ThemePanel";

export default function ThemeSwitcher() {
  const [open, setOpen] = useState(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <button
          type="button"
          className="flex h-9 items-center gap-2 border border-signal-line px-2.5 text-signal-label transition-colors hover:border-signal-engine hover:text-signal-engine"
          aria-label="Appearance settings"
        >
          <Palette className="h-4 w-4" />
          <span className="hidden font-mono text-[0.62rem] uppercase tracking-[0.12em] md:inline">
            Theme
          </span>
        </button>
      </SheetTrigger>
      <SheetContent className="w-full border-l border-signal-line bg-signal-surface p-0 sm:max-w-[420px]">
        <SheetTitle className="sr-only">Appearance</SheetTitle>
        <ThemePanel />
      </SheetContent>
    </Sheet>
  );
}