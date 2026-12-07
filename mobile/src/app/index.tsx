import { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { makeStyles } from "@/theme";
import { getToken } from "@/session";

async function openNextScreen() {
  const token = await getToken();
  if (token) {
    router.replace("/home");
  } else {
    router.replace("/sign-in");
  }
}

// Splash: first screen of the app. Opens Sign in after 2.5 seconds, or right away on a tap.
export default function Splash() {
  const insets = useSafeAreaInsets();
  const styles = useStyles();

  useEffect(() => {
    const timer = setTimeout(openNextScreen, 2500);
    return () => clearTimeout(timer);
  }, []);

  return (
    <Pressable onPress={openNextScreen} style={[styles.screen, { paddingTop: insets.top + 40, paddingBottom: insets.bottom + 40 }]}>
      <View style={styles.center}>
        <Text style={styles.title}>StudentOS</Text>
        <Text style={styles.tagline}>A little clarity.{"\n"}A lot less overwhelm.</Text>
        <LoadingDots />
        <Text style={styles.small}>Making room for your next big thing.</Text>
      </View>
      <Text style={styles.footer}>LESS STRESS. MORE STUDENT LIFE.</Text>
    </Pressable>
  );
}

// Three dots that light up one after the other
function LoadingDots() {
  const [active, setActive] = useState(0);
  const styles = useStyles();

  useEffect(() => {
    const timer = setInterval(() => setActive((current) => (current + 1) % 3), 300);
    return () => clearInterval(timer);
  }, []);

  return (
    <View style={styles.dots}>
      {[0, 1, 2].map((i) => (
        <View key={i} style={[styles.dot, { opacity: i === active ? 1 : 0.25 }]} />
      ))}
    </View>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  screen: { flex: 1, backgroundColor: colors.background, paddingHorizontal: 24, alignItems: "center" },
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: 14 },
  title: { fontSize: 46, fontWeight: "800", letterSpacing: -1.8, lineHeight: 50, color: colors.text },
  tagline: { fontSize: 14, lineHeight: 21, color: colors.textSecondary, textAlign: "center" },
  dots: { flexDirection: "row", gap: 6, marginTop: 22 },
  dot: { width: 7, height: 7, borderRadius: 3.5, backgroundColor: colors.primary },
  small: { fontSize: 11, color: colors.textMuted, marginTop: 6 },
  footer: { fontSize: 10, fontWeight: "700", letterSpacing: 0.8, color: colors.primary },
}));
