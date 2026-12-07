import { createContext, ReactNode, useContext, useEffect, useState } from "react";
import {
  ImageStyle,
  StyleSheet,
  TextStyle,
  useColorScheme,
  ViewStyle,
} from "react-native";
import * as SecureStore from "expo-secure-store";
import * as SystemUI from "expo-system-ui";

// The app's colors in a light and a dark version, and the hooks that give each screen the right one.
// In a component:  const { colors, palettes } = useTheme();
// For styles:      const useStyles = makeStyles(({ colors }) => ({ ... }));  then  const styles = useStyles();

const lightColors = {
  primary: "#5046E5",
  // Purple button while it is pressed
  primaryDark: "#3A31C4",
  // Text on primaryTint (the letter in the avatar)
  primaryInk: "#3A31C4",
  primarySoft: "#EEEDFC",
  primaryTint: "#E3E1FB",
  primaryPale: "#C9C5F7",
  background: "#F6F7FB",
  card: "#FFFFFF",
  // Older notifications, a little see-through
  cardFaded: "rgba(255, 255, 255, 0.6)",
  // Bottom bar, a little see-through
  tabBar: "rgba(246, 247, 251, 0.94)",
  // Dark layer behind the + panel
  overlay: "rgba(16, 24, 40, 0.45)",
  text: "#101828",
  textStrong: "#344054",
  textSecondary: "#667085",
  textMuted: "#98A2B3",
  icon: "#475467",
  border: "#EAECF0",
  divider: "#F2F4F7",
  checkbox: "#D0D5DD",
  disabled: "#C7CBD4",
  success: "#17B26A",
  successSoft: "#E7F6EE",
  successText: "#067647",
  warning: "#F79009",
  danger: "#F04438",
};

export type Colors = typeof lightColors;

// Same names as lightColors: TypeScript complains if one is missing.
const darkColors: Colors = {
  primary: "#6C63FF",
  primaryDark: "#5046E5",
  primaryInk: "#C7C3FF",
  primarySoft: "#1D1B3A",
  primaryTint: "#2A2760",
  primaryPale: "#3A3680",
  background: "#0B0F19",
  card: "#161B26",
  cardFaded: "rgba(22, 27, 38, 0.6)",
  tabBar: "rgba(11, 15, 25, 0.94)",
  overlay: "rgba(0, 0, 0, 0.6)",
  text: "#F5F5F6",
  textStrong: "#CECFD2",
  textSecondary: "#94969C",
  textMuted: "#61646C",
  icon: "#A5A8AE",
  border: "#2A303C",
  divider: "#1F242F",
  checkbox: "#3B4250",
  disabled: "#3A4150",
  success: "#17B26A",
  successSoft: "#0E2A1E",
  successText: "#47CD89",
  warning: "#F79009",
  danger: "#F04438",
};

// Color sets for courses, categories and notifications:
// solid for icons and bars, tint for light backgrounds, ink for text on the tint
const lightPalettes = {
  indigo: { solid: "#5046E5", tint: "#EEEDFC", ink: "#3A31C4" },
  green: { solid: "#17B26A", tint: "#E7F6EE", ink: "#067647" },
  orange: { solid: "#F79009", tint: "#FEF0DB", ink: "#B54708" },
  blue: { solid: "#6E8FF0", tint: "#EAF0FE", ink: "#3355C8" },
  lilac: { solid: "#B98BE8", tint: "#F4ECFC", ink: "#7A45B8" },
  pink: { solid: "#EE6BA6", tint: "#FDEBF3", ink: "#B4246A" },
  gray: { solid: "#98A2B3", tint: "#F2F4F7", ink: "#475467" },
};

export type PaletteName = keyof typeof lightPalettes;
export type Palette = (typeof lightPalettes)[PaletteName];
export type Palettes = Record<PaletteName, Palette>;

// In the dark, the tints become dark backgrounds and the inks become light text.
const darkPalettes: Palettes = {
  indigo: { solid: "#6C63FF", tint: "#1D1B3A", ink: "#C7C3FF" },
  green: { solid: "#17B26A", tint: "#0E2A1E", ink: "#75E0A7" },
  orange: { solid: "#F79009", tint: "#2E1F0A", ink: "#FDB022" },
  blue: { solid: "#6E8FF0", tint: "#17213D", ink: "#A4BCFD" },
  lilac: { solid: "#B98BE8", tint: "#271B38", ink: "#D6BBFB" },
  pink: { solid: "#EE6BA6", tint: "#341526", ink: "#FAA7E0" },
  gray: { solid: "#85888E", tint: "#1F242F", ink: "#CECFD2" },
};

// The names of the color sets, in order (the course form shows one circle per name).
export const PALETTE_NAMES = Object.keys(lightPalettes) as PaletteName[];

const lightShadows = {
  card: "0 1px 2px rgba(16, 24, 40, 0.04), 0 2px 12px rgba(16, 24, 40, 0.04)",
  button: "0 1px 2px rgba(16, 24, 40, 0.05)",
  primary: "0 10px 24px rgba(80, 70, 229, 0.25)",
  sheet: "0 20px 50px rgba(16, 24, 40, 0.22)",
};

const darkShadows: typeof lightShadows = {
  card: "0 1px 2px rgba(0, 0, 0, 0.3)",
  button: "0 1px 2px rgba(0, 0, 0, 0.3)",
  primary: "0 10px 24px rgba(108, 99, 255, 0.3)",
  sheet: "0 20px 50px rgba(0, 0, 0, 0.5)",
};

export type Theme = {
  scheme: "light" | "dark";
  colors: Colors;
  palettes: Palettes;
  shadows: typeof lightShadows;
};

const lightTheme: Theme = {
  scheme: "light",
  colors: lightColors,
  palettes: lightPalettes,
  shadows: lightShadows,
};

const darkTheme: Theme = {
  scheme: "dark",
  colors: darkColors,
  palettes: darkPalettes,
  shadows: darkShadows,
};

// What the user picked on the Profile screen. "system" follows the phone's setting.
export type Appearance = "light" | "dark" | "system";

type ThemeContextValue = Theme & {
  appearance: Appearance;
  setAppearance: (appearance: Appearance) => void;
};

const ThemeContext = createContext<ThemeContextValue>({
  ...lightTheme,
  appearance: "system",
  setAppearance: () => {},
});

const APPEARANCE_KEY = "appearance";

// Wraps the whole app (StudHelp/mobile/src/app/_layout.tsx) and gives every screen the current theme.
export function ThemeProvider({ children }: { children: ReactNode }) {
  // "light" or "dark", from the phone's settings. It changes by itself when the phone changes.
  const phoneScheme = useColorScheme();
  const [appearance, setAppearanceState] = useState<Appearance>("system");

  // Read the choice saved the last time. If nothing was saved (or reading fails), keep "system".
  useEffect(() => {
    SecureStore.getItemAsync(APPEARANCE_KEY)
      .then((saved) => {
        if (saved === "light" || saved === "dark" || saved === "system") {
          setAppearanceState(saved);
        }
      })
      .catch(() => {});
  }, []);

  // Change the theme now, and save the choice for the next time the app opens.
  const setAppearance = (choice: Appearance) => {
    setAppearanceState(choice);
    SecureStore.setItemAsync(APPEARANCE_KEY, choice).catch(() => {});
  };

  let scheme: "light" | "dark" = appearance === "dark" ? "dark" : "light";
  if (appearance === "system") {
    scheme = phoneScheme === "dark" ? "dark" : "light";
  }
  const theme = scheme === "dark" ? darkTheme : lightTheme;

  // The color behind the screens, seen for a moment when a screen slides in or the keyboard opens.
  useEffect(() => {
    SystemUI.setBackgroundColorAsync(theme.colors.background).catch(() => {});
  }, [theme]);

  return (
    <ThemeContext.Provider value={{ ...theme, appearance, setAppearance }}>
      {children}
    </ThemeContext.Provider>
  );
}

// Any component can read the theme: const { colors, palettes, shadows, scheme } = useTheme();
export function useTheme() {
  return useContext(ThemeContext);
}

type NamedStyles = Record<string, ViewStyle | TextStyle | ImageStyle>;

// Like StyleSheet.create, but the styles are made twice: once with the light colors, once with the dark ones.
// At the bottom of a file:  const useStyles = makeStyles(({ colors }) => ({ title: { color: colors.text } }));
// In each component:        const styles = useStyles();
export function makeStyles<T extends NamedStyles>(create: (theme: Theme) => T) {
  const light = StyleSheet.create(create(lightTheme));
  const dark = StyleSheet.create(create(darkTheme));

  return function useStyles() {
    return useTheme().scheme === "dark" ? dark : light;
  };
}
