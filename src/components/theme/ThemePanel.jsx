import { RotateCcw } from "lucide-react";
import Board3D from "@/components/board/Board3D";
import Piece from "@/components/board/Piece";
import OptionGroup from "@/components/theme/OptionGroup";
import { useTheme } from "@/components/theme/ThemeProvider";
import { APP_THEMES, BACKGROUNDS, BOARD_THEMES, PIECE_STYLES } from "@/lib/themes";

function MiniBoard({ light, dark }) {
  return (
    <div className="grid aspect-[2/1] grid-cols-4 grid-rows-2 overflow-hidden rounded-[4px]">
      {Array.from({ length: 8 }, (_, index) => (
        <div
          key={index}
          style={{ background: (index + Math.floor(index / 4)) % 2 === 0 ? light : dark }}
        />
      ))}
    </div>
  );
}

function MiniBackground({ kind }) {
  if (kind === "grid") {
    return (
      <div
        className="h-8 rounded-[4px] border border-signal-line"
        style={{
          backgroundColor: "rgb(var(--signal-base-rgb))",
          backgroundImage:
            "linear-gradient(to right, rgb(var(--signal-line-rgb) / 0.6) 1px, transparent 1px), linear-gradient(to bottom, rgb(var(--signal-line-rgb) / 0.6) 1px, transparent 1px)",
          backgroundSize: "8px 8px",
        }}
      />
    );
  }
  if (kind === "vignette") {
    return (
      <div
        className="h-8 rounded-[4px] border border-signal-line"
        style={{
          background:
            "radial-gradient(circle at 50% 50%, rgb(var(--signal-surface-rgb)) 20%, rgb(var(--signal-base-rgb)) 95%)",
        }}
      />
    );
  }
  return (
    <div
      className="h-8 rounded-[4px] border border-signal-line"
      style={{ background: "rgb(var(--signal-base-rgb))" }}
    />
  );
}

export default function ThemePanel() {
  const { theme, update, reset } = useTheme();

  return (
    <div className="flex h-full flex-col bg-signal-surface">
      <div className="border-b border-signal-line px-5 pb-4 pt-5">
        <p className="label-xs text-signal-engine">Appearance</p>
        <div className="mx-auto mt-4 w-full max-w-[200px]">
          <Board3D compact />
        </div>
        <p className="mt-4 text-center font-mono text-[0.58rem] uppercase tracking-[0.12em] text-signal-label">
          Live preview
        </p>
      </div>

      <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5">
        <OptionGroup
          label="App theme"
          options={APP_THEMES}
          value={theme.app}
          onChange={(id) => update({ app: id })}
          renderPreview={(option) => (
            <div className="flex h-8 overflow-hidden rounded-[4px]">
              {option.swatch.map((color) => (
                <div key={color} className="flex-1" style={{ background: color }} />
              ))}
            </div>
          )}
        />

        <OptionGroup
          label="Board theme"
          options={BOARD_THEMES}
          value={theme.board}
          onChange={(id) => update({ board: id })}
          columns={3}
          renderPreview={(option) => <MiniBoard light={option.light} dark={option.dark} />}
        />

        <OptionGroup
          label="Piece style"
          options={PIECE_STYLES}
          value={theme.pieces}
          onChange={(id) => update({ pieces: id })}
          columns={4}
          renderPreview={(option) => (
            <div className="flex h-8 items-center justify-center gap-1">
              <Piece code="k" size={20} styleId={option.id} />
              <Piece code="n" size={20} styleId={option.id} />
            </div>
          )}
        />

        <OptionGroup
          label="Background"
          options={BACKGROUNDS}
          value={theme.background}
          onChange={(id) => update({ background: id })}
          columns={3}
          renderPreview={(option) => <MiniBackground kind={option.id} />}
        />

        <OptionGroup
          label="3D motion"
          options={[
            { id: "on", name: "On" },
            { id: "off", name: "Off" },
          ]}
          value={theme.motion ? "on" : "off"}
          onChange={(id) => update({ motion: id === "on" })}
        />
      </div>

      <div className="border-t border-signal-line px-5 py-4">
        <button
          type="button"
          onClick={reset}
          className="inline-flex items-center gap-2 font-mono text-[0.62rem] uppercase tracking-[0.14em] text-signal-label transition-colors hover:text-signal-engine"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset to default
        </button>
      </div>
    </div>
  );
}