import { useEffect, useRef, useState } from "react";
import { motion, useMotionValue, useScroll, useSpring, useTransform } from "framer-motion";
import Piece from "@/components/board/Piece";
import { useTheme } from "@/components/theme/ThemeProvider";
import { BOARD_FEN, parseFen } from "@/lib/chess/board";
import { cn } from "@/lib/utils";

const PIECES = parseFen(BOARD_FEN);
const PENTAGON = [0, 1, 2, 3, 4].map((index) => {
  const angle = (-90 + index * 72) * (Math.PI / 180);
  return { x: 50 + 33 * Math.cos(angle), y: 50 + 33 * Math.sin(angle) };
});
const PENTAGON_POINTS = PENTAGON.map((point) => `${point.x},${point.y}`).join(" ");

export default function Board3D({
  markers = [],
  activeIndex = null,
  onHoverMarker,
  compact = false,
  className,
}) {
  const { theme } = useTheme();
  const wrapRef = useRef(null);
  const [width, setWidth] = useState(0);
  const [narrow, setNarrow] = useState(false);
  const [reduced, setReduced] = useState(false);

  const tiltX = useSpring(0, { stiffness: 110, damping: 18 });
  const tiltZ = useSpring(0, { stiffness: 110, damping: 18 });
  const restX = useMotionValue(compact ? 46 : 52);
  const restZ = useMotionValue(-28);

  const { scrollYProgress } = useScroll({ target: wrapRef, offset: ["start start", "end start"] });
  const scrollTilt = useTransform(scrollYProgress, [0, 1], [0, -12]);

  useEffect(() => {
    const narrowQuery = window.matchMedia("(max-width: 1023px)");
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      const isNarrow = narrowQuery.matches;
      setNarrow(isNarrow);
      setReduced(motionQuery.matches);
      restX.set(compact ? 46 : isNarrow ? 40 : 52);
      restZ.set(compact ? -22 : -28);
    };
    sync();
    narrowQuery.addEventListener("change", sync);
    motionQuery.addEventListener("change", sync);
    return () => {
      narrowQuery.removeEventListener("change", sync);
      motionQuery.removeEventListener("change", sync);
    };
  }, [compact, restX, restZ]);

  useEffect(() => {
    const node = wrapRef.current;
    if (!node) return undefined;
    const observer = new ResizeObserver((entries) => {
      setWidth(entries[0]?.contentRect?.width || 0);
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const motionOn = theme.motion && !reduced;
  const rotateX = useTransform([restX, tiltX, scrollTilt], ([rest, tilt, scroll]) =>
    motionOn ? rest + tilt + scroll : rest
  );
  const rotateZ = useTransform([restZ, tiltZ], ([rest, tilt]) => (motionOn ? rest + tilt : rest));

  const boardTransform = useTransform(
    [rotateX, rotateZ],
    ([x, z]) => `rotateX(${x}deg) rotateZ(${z}deg)`
  );
  // Exact inverse of the board rotation, written in the opposite order so a
  // piece or marker always ends up facing the viewer.
  const uprightTransform = useTransform(
    [rotateX, rotateZ],
    ([x, z]) => `rotateZ(${-z}deg) rotateX(${-x}deg)`
  );

  const square = width / 8;
  const pieceSize = square * 0.88;

  const handlePointer = (event) => {
    if (!motionOn || narrow || compact || !wrapRef.current) return;
    const rect = wrapRef.current.getBoundingClientRect();
    const nx = (event.clientX - rect.left) / rect.width - 0.5;
    const ny = (event.clientY - rect.top) / rect.height - 0.5;
    tiltX.set(ny * -10);
    tiltZ.set(nx * 10);
  };

  const resetTilt = () => {
    tiltX.set(0);
    tiltZ.set(0);
  };

  return (
    <div
      ref={wrapRef}
      className={cn("relative w-full select-none", className)}
      style={{ perspective: compact ? 900 : 1400 }}
      onPointerMove={handlePointer}
      onPointerLeave={resetTilt}
    >
      <motion.div
        className="relative aspect-square w-full"
        style={{ transform: boardTransform, transformStyle: "preserve-3d", willChange: "transform" }}
      >
        <div
          className="absolute inset-0"
          style={{
            transform: "translateZ(-16px)",
            background: "rgb(var(--signal-elevated-rgb))",
            boxShadow: "0 40px 70px -40px rgba(0,0,0,0.8)",
          }}
        />

        <div className="absolute inset-0 grid grid-cols-8 grid-rows-8" style={{ transformStyle: "preserve-3d" }}>
          {Array.from({ length: 64 }, (_, index) => {
            const file = index % 8;
            const rank = Math.floor(index / 8);
            const light = (file + rank) % 2 === 0;
            return (
              <div
                key={index}
                style={{
                  background: light
                    ? "rgb(var(--board-light-rgb))"
                    : "rgb(var(--board-dark-rgb))",
                }}
              />
            );
          })}
        </div>

        {PIECES.map((piece) => (
          <div
            key={piece.id}
            className="absolute"
            style={{
              left: `${piece.file * 12.5}%`,
              top: `${piece.rank * 12.5}%`,
              width: "12.5%",
              height: "12.5%",
              transform: "translateZ(7px)",
              transformStyle: "preserve-3d",
            }}
          >
            <motion.div
              className="flex h-full w-full items-end justify-center"
              style={{ transform: uprightTransform }}
            >
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15 + piece.rank * 0.04, duration: 0.4, ease: "easeOut" }}
                style={{ filter: "drop-shadow(0 3px 3px rgba(0,0,0,0.45))" }}
              >
                <Piece code={piece.code} size={pieceSize} />
              </motion.div>
            </motion.div>
          </div>
        ))}

        {markers.length ? (
          <div
            className="absolute inset-0"
            style={{ transform: "translateZ(115px)", transformStyle: "preserve-3d" }}
          >
            <svg
              viewBox="0 0 100 100"
              className="pointer-events-none absolute inset-0 h-full w-full"
              style={{ overflow: "visible" }}
              aria-hidden="true"
            >
              <polygon
                points={PENTAGON_POINTS}
                fill="none"
                stroke="rgb(var(--signal-engine-rgb))"
                strokeOpacity="0.35"
                strokeWidth="0.4"
                strokeDasharray="1.6 1.6"
              />
              {PENTAGON.map((point, index) => (
                <line
                  key={index}
                  x1="50"
                  y1="50"
                  x2={point.x}
                  y2={point.y}
                  stroke="rgb(var(--signal-engine-rgb))"
                  strokeOpacity="0.16"
                  strokeWidth="0.3"
                />
              ))}
            </svg>

            {markers.map((marker, index) => {
              const point = PENTAGON[index] || PENTAGON[0];
              const active = activeIndex === index;
              const size = 22 + Math.round((marker.score || 0) * 0.12);
              return (
                <div
                  key={index}
                  className="absolute"
                  style={{ left: `${point.x}%`, top: `${point.y}%`, transform: "translate(-50%, -50%)" }}
                >
                  <motion.div style={{ transform: uprightTransform }}>
                    <button
                      type="button"
                      tabIndex={-1}
                      onMouseEnter={() => onHoverMarker?.(index)}
                      onMouseLeave={() => onHoverMarker?.(null)}
                      onFocus={() => onHoverMarker?.(index)}
                      className={cn(
                        "flex items-center justify-center rounded-full border font-mono text-[0.6rem] transition-all duration-200",
                        active
                          ? "scale-110 border-signal-engine bg-signal-engine text-signal-base"
                          : "border-signal-engine/50 bg-signal-engine/15 text-signal-engine hover:border-signal-engine"
                      )}
                      style={{ width: size, height: size }}
                      aria-label={`Detector ${index + 1}: ${marker.name}`}
                    >
                      {index + 1}
                    </button>
                  </motion.div>
                </div>
              );
            })}
          </div>
        ) : null}
      </motion.div>
    </div>
  );
}