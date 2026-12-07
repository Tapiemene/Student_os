import { Pressable, Text, View } from "react-native";
import { Href, router, usePathname } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Icon, IconName } from "@/components/Icon";
import { makeStyles, useTheme } from "@/theme";

// A tab stays highlighted on its own screen and on the screens opened from it
const TABS: { href: Href; label: string; icon: IconName; screens: string[] }[] = [
  { href: "/home", label: "Home", icon: "home", screens: ["/home", "/profile", "/academic", "/notifications", "/account"] },
  { href: "/courses", label: "Courses", icon: "book", screens: ["/courses", "/exams"] },
  { href: "/tasks", label: "Tasks", icon: "checkCircle", screens: ["/tasks"] },
  { href: "/budget", label: "Budget", icon: "wallet", screens: ["/budget"] },
];

const BAR_HEIGHT = 64;

// Bottom bar from the design: four tabs. New items are added with the "Add" button above each list.
export function TabBar() {
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const styles = useStyles();

  return (
    <View style={[styles.bar, { height: BAR_HEIGHT + insets.bottom, paddingBottom: insets.bottom }]}>
      {TABS.map((tab) => {
        const active = tab.screens.includes(pathname);
        const color = active ? colors.primary : colors.textSecondary;
        return (
          <Pressable key={tab.label} onPress={() => router.navigate(tab.href)} style={styles.tab}>
            <Icon name={tab.icon} size={22} color={color} strokeWidth={active ? 2 : 1.7} />
            <Text style={[styles.label, { color, fontWeight: active ? "700" : "500" }]}>{tab.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  bar: { position: "absolute", left: 0, right: 0, bottom: 0, flexDirection: "row", paddingHorizontal: 6, backgroundColor: colors.tabBar },
  tab: { flex: 1, alignItems: "center", justifyContent: "center", gap: 4 },
  label: { fontSize: 10 },
}));
