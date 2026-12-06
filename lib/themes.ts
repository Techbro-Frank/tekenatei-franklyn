/**
 * The five site themes. Colour tokens live in app/globals.css under
 * [data-theme="<id>"]; this list drives the theme switcher.
 * Every palette was checked for WCAG AA contrast (body text ≥ 7:1).
 */
export const themes = [
  {
    id: "executive",
    name: "Executive",
    description: "Navy & gold",
    mode: "dark",
    swatch: { bg: "#0A1424", accent: "#C9A44C" },
  },
  {
    id: "ivory",
    name: "Ivory",
    description: "Warm light",
    mode: "light",
    swatch: { bg: "#F7F4EE", accent: "#7A5D18" },
  },
  {
    id: "onyx",
    name: "Onyx",
    description: "Black & champagne",
    mode: "dark",
    swatch: { bg: "#0A0A0B", accent: "#D4B872" },
  },
  {
    id: "emerald",
    name: "Emerald",
    description: "Green & gold",
    mode: "dark",
    swatch: { bg: "#0B1A16", accent: "#C9A44C" },
  },
  {
    id: "royal",
    name: "Royal",
    description: "Cool light",
    mode: "light",
    swatch: { bg: "#F4F5F9", accent: "#1F3A8A" },
  },
] as const;

export type ThemeId = (typeof themes)[number]["id"];

export const themeIds = themes.map((t) => t.id) as ThemeId[];

export const defaultTheme: ThemeId = "executive";

/** localStorage key (new key, so stale "dark"/"light" values from the old site are ignored). */
export const themeStorageKey = "tf-theme";
