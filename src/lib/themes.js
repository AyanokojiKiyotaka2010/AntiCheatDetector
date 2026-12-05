export const APP_THEMES = [
  {
    id: "charcoal",
    name: "Charcoal Cyan",
    swatch: ["#0E1420", "#1F2937", "#22D3EE"],
    vars: {
      base: "#0E1420",
      surface: "#111827",
      elevated: "#1F2937",
      line: "#2B3647",
      ink: "#F3F4F6",
      label: "#9AA6B8",
      engine: "#22D3EE",
      clean: "#34D399",
      flag: "#F87171",
      onAccent: "#0E1420",
    },
  },
  {
    id: "slate",
    name: "Slate Paper",
    swatch: ["#EEF1F5", "#FFFFFF", "#0E7490"],
    vars: {
      base: "#EEF1F5",
      surface: "#FFFFFF",
      elevated: "#E3E8EF",
      line: "#CBD3DE",
      ink: "#1B2430",
      label: "#5B6675",
      engine: "#0E7490",
      clean: "#0F766E",
      flag: "#B91C1C",
      onAccent: "#FFFFFF",
    },
  },
  {
    id: "violet",
    name: "Midnight Violet",
    swatch: ["#0F0D1A", "#231F3D", "#A78BFA"],
    vars: {
      base: "#0F0D1A",
      surface: "#17142A",
      elevated: "#231F3D",
      line: "#332C52",
      ink: "#EDEBF7",
      label: "#9C93C0",
      engine: "#A78BFA",
      clean: "#34D399",
      flag: "#FB7185",
      onAccent: "#0F0D1A",
    },
  },
  {
    id: "forest",
    name: "Forest Ink",
    swatch: ["#0C1511", "#1B2D24", "#4ADE80"],
    vars: {
      base: "#0C1511",
      surface: "#12201A",
      elevated: "#1B2D24",
      line: "#2A4033",
      ink: "#E8F1EC",
      label: "#8FA89B",
      engine: "#4ADE80",
      clean: "#22D3EE",
      flag: "#F87171",
      onAccent: "#0C1511",
    },
  },
];

export const BOARD_THEMES = [
  { id: "slate", name: "Slate Cyan", light: "#CBD5E1", dark: "#334155" },
  { id: "green", name: "Classic Green", light: "#EEEED2", dark: "#769656" },
  { id: "walnut", name: "Walnut", light: "#F0D9B5", dark: "#B58863" },
  { id: "ice", name: "Ice Blue", light: "#DEE3E6", dark: "#8CA2AD" },
  { id: "gray", name: "Tournament Gray", light: "#E5E7EB", dark: "#6B7280" },
  { id: "rose", name: "Rose Quartz", light: "#F3E1E4", dark: "#B9788A" },
];

export const PIECE_STYLES = [
  { id: "classic", name: "Classic" },
  { id: "modern", name: "Modern" },
  { id: "outline", name: "Outline" },
  { id: "neo", name: "Neo" },
];

export const BACKGROUNDS = [
  { id: "flat", name: "Flat" },
  { id: "grid", name: "Grid" },
  { id: "vignette", name: "Vignette" },
];

export const DEFAULT_THEME = {
  app: "charcoal",
  board: "slate",
  pieces: "classic",
  background: "flat",
  motion: true,
};

export const THEME_STORAGE_KEY = "acdt.theme.v1";

function hexToRgb(hex) {
  const value = hex.replace("#", "");
  return [
    parseInt(value.slice(0, 2), 16),
    parseInt(value.slice(2, 4), 16),
    parseInt(value.slice(4, 6), 16),
  ];
}

export function hexToRgbTriplet(hex) {
  return hexToRgb(hex).join(" ");
}

export function hexToHslChannels(hex) {
  const [r, g, b] = hexToRgb(hex).map((part) => part / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
  }
  return `${Math.round(h)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%`;
}

export function resolveTheme(theme) {
  return {
    app: APP_THEMES.find((entry) => entry.id === theme.app) || APP_THEMES[0],
    board: BOARD_THEMES.find((entry) => entry.id === theme.board) || BOARD_THEMES[0],
  };
}

// Writes the active theme onto the document as CSS variables, so every component
// (and every existing signal-* class) follows the switcher without re-rendering.
export function applyTheme(theme) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  const { app, board } = resolveTheme(theme);
  const v = app.vars;

  const set = (name, value) => root.style.setProperty(name, value);

  set("--signal-base-rgb", hexToRgbTriplet(v.base));
  set("--signal-surface-rgb", hexToRgbTriplet(v.surface));
  set("--signal-elevated-rgb", hexToRgbTriplet(v.elevated));
  set("--signal-line-rgb", hexToRgbTriplet(v.line));
  set("--signal-ink-rgb", hexToRgbTriplet(v.ink));
  set("--signal-label-rgb", hexToRgbTriplet(v.label));
  set("--signal-engine-rgb", hexToRgbTriplet(v.engine));
  set("--signal-clean-rgb", hexToRgbTriplet(v.clean));
  set("--signal-flag-rgb", hexToRgbTriplet(v.flag));

  set("--board-light-rgb", hexToRgbTriplet(board.light));
  set("--board-dark-rgb", hexToRgbTriplet(board.dark));

  set("--background", hexToHslChannels(v.base));
  set("--foreground", hexToHslChannels(v.ink));
  set("--card", hexToHslChannels(v.surface));
  set("--card-foreground", hexToHslChannels(v.ink));
  set("--popover", hexToHslChannels(v.surface));
  set("--popover-foreground", hexToHslChannels(v.ink));
  set("--primary", hexToHslChannels(v.engine));
  set("--primary-foreground", hexToHslChannels(v.onAccent));
  set("--secondary", hexToHslChannels(v.elevated));
  set("--secondary-foreground", hexToHslChannels(v.ink));
  set("--muted", hexToHslChannels(v.elevated));
  set("--muted-foreground", hexToHslChannels(v.label));
  set("--accent", hexToHslChannels(v.elevated));
  set("--accent-foreground", hexToHslChannels(v.ink));
  set("--border", hexToHslChannels(v.line));
  set("--input", hexToHslChannels(v.line));
  set("--ring", hexToHslChannels(v.engine));

  root.dataset.appTheme = app.id;
  root.dataset.background = theme.background;
}