import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useOpenTappedReminder } from "@/notifications";
import { ThemeProvider, useTheme } from "@/theme";

export default function RootLayout() {
  return (
    <ThemeProvider>
      <RootStack />
    </ThemeProvider>
  );
}

// Inside ThemeProvider, so it can read the theme.
function RootStack() {
  const { colors, scheme } = useTheme();
  // Tapping a reminder opens the screen it talks about.
  useOpenTappedReminder();

  return (
    <>
      {/* Dark clock and battery icons on the light theme, light ones on the dark theme */}
      <StatusBar style={scheme === "dark" ? "light" : "dark"} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }} />
    </>
  );
}
