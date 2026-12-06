import { useEffect, useState } from "react";
import { ChevronFirst, ChevronLast, ChevronLeft, ChevronRight } from "lucide-react";
import Piece from "@/components/board/Piece";
import { initialState, makeMove, squareName } from "@/lib/chess/engine";

const PIECE_CODES = { 1: "P", 2: "N", 3: "B", 4: "R", 5: "Q", 6: "K" };

function pieceCode(piece) {
  const letter = PIECE_CODES[Math.abs(piece)];
  if (!letter) return null;
  return piece > 0 ? letter : letter.toLowerCase();
}

export default function GameReplayBoard({ plies = [], flip = false }) {
  const [plyIndex, setPlyIndex] = useState(0);

  useEffect(() => {
    setPlyIndex(0);
  }, [plies]);

  let state = initialState();
  if (plyIndex > 0 && plyIndex < plies.length) {
    state = plies[plyIndex].stateBefore;
  } else if (plyIndex === plies.length && plies.length) {
    const lastPly = plies[plies.length - 1];
    state = makeMove(lastPly.stateBefore, lastPly.move);
  }

  const previous = plyIndex ? plies[plyIndex - 1] : null;
  const previousMove = previous?.move;
  const moveLabel = previous
    ? `${Math.ceil(plyIndex / 2)}${previous.stateBefore.turn === 1 ? "." : "..."} ${previous.san}`
    : "Starting position";
  const indices = Array.from({ length: 64 }, (_, index) => (flip ? 63 - index : index));

  return (
    <section className="border border-signal-line bg-signal-surface">
      <div className="flex items-center justify-between border-b border-signal-line px-3 py-2">
        <p className="label-xs">Game board</p>
        <p className="font-mono text-[0.58rem] text-signal-label">
          {plyIndex}/{plies.length} plies
        </p>
      </div>
      <div className="p-3">
        <div
          className="mx-auto grid aspect-square w-full max-w-[520px] grid-cols-8 overflow-hidden border border-signal-line"
          role="img"
          aria-label={`Chess position after ${plyIndex} half-moves`}
        >
          {indices.map((square, displayIndex) => {
            const row = Math.floor(displayIndex / 8);
            const column = displayIndex % 8;
            const lastMoveSquare = previousMove && (
              square === previousMove.from || square === previousMove.to
            );
            const piece = state.b[square];
            const name = squareName(square);
            return (
              <div
                key={name}
                aria-label={`${name}${piece ? ` ${pieceCode(piece)}` : " empty"}`}
                className={`flex items-center justify-center ${
                  (row + column) % 2 === 0 ? "bg-[#e7edf5]" : "bg-[#52657a]"
                } ${lastMoveSquare ? "outline outline-2 outline-inset outline-cyan-400/80" : ""}`}
              >
                {piece ? <Piece code={pieceCode(piece)} size={36} /> : null}
              </div>
            );
          })}
        </div>
        <div className="mt-3 flex items-center justify-between gap-2">
          <p aria-live="polite" className="min-w-0 truncate font-mono text-[0.65rem] text-signal-ink">
            {moveLabel}
          </p>
          <div className="flex shrink-0 gap-1">
            {[
              { label: "First move", Icon: ChevronFirst, action: () => setPlyIndex(0), disabled: plyIndex === 0 },
              { label: "Previous move", Icon: ChevronLeft, action: () => setPlyIndex((index) => Math.max(0, index - 1)), disabled: plyIndex === 0 },
              { label: "Next move", Icon: ChevronRight, action: () => setPlyIndex((index) => Math.min(plies.length, index + 1)), disabled: plyIndex === plies.length },
              { label: "Last move", Icon: ChevronLast, action: () => setPlyIndex(plies.length), disabled: plyIndex === plies.length },
            ].map(({ label, Icon, action, disabled }) => (
              <button
                key={label}
                type="button"
                aria-label={label}
                onClick={action}
                disabled={disabled}
                className="flex h-8 w-8 items-center justify-center border border-signal-line text-signal-label hover:border-signal-engine hover:text-signal-engine disabled:opacity-35"
              >
                <Icon className="h-4 w-4" />
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
