import { useTheme } from "@/components/theme/ThemeProvider";

const GLYPHS = { k: "♚", q: "♛", r: "♜", b: "♝", n: "♞", p: "♟" };

const SYMBOL = "'Segoe UI Symbol', 'Apple Symbols', 'Noto Sans Symbols 2', 'DejaVu Serif', serif";
const SANS = "'Space Grotesk', ui-sans-serif, system-ui, sans-serif";

const WHITE = "#F8FAFC";
const BLACK = "#111827";

function pieceStyle(styleId, white, size) {
  const color = white ? WHITE : BLACK;
  if (styleId === "outline") {
    return {
      color: "transparent",
      WebkitTextStroke: `${Math.max(1, size * 0.045)}px ${white ? WHITE : "#0B1118"}`,
      fontFamily: SYMBOL,
      filter: white ? "none" : "drop-shadow(0 0 1px rgba(248,250,252,0.45))",
    };
  }
  if (styleId === "modern") {
    return {
      color,
      fontFamily: SANS,
      fontWeight: 600,
      textShadow: white ? "none" : "0 0 1px rgba(248,250,252,0.45)",
    };
  }
  if (styleId === "neo") {
    return {
      backgroundImage: white
        ? "linear-gradient(180deg, #FFFFFF 0%, #B8C4D4 100%)"
        : "linear-gradient(180deg, #38465C 0%, #0B1118 100%)",
      WebkitBackgroundClip: "text",
      backgroundClip: "text",
      color: "transparent",
      fontFamily: SYMBOL,
      filter: white ? "none" : "drop-shadow(0 0 1px rgba(248,250,252,0.4))",
      textShadow: white ? "none" : "0 0 1px rgba(248,250,252,0.45)",
    };
  }
  return {
    color,
    fontFamily: SYMBOL,
    fontWeight: 400,
    textShadow: white ? "none" : "0 0 1px rgba(248,250,252,0.45)",
  };
}

export default function Piece({ code, size = 32, styleId, className }) {
  const { theme } = useTheme();
  const white = code === code.toUpperCase();
  const glyph = GLYPHS[code.toLowerCase()] || "";
  const style = { fontSize: size, lineHeight: 1, ...pieceStyle(styleId || theme.pieces, white, size) };

  return (
    <span aria-hidden="true" className={className} style={style}>
      {glyph}
    </span>
  );
}