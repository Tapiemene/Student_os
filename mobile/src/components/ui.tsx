import { ReactNode } from "react";
import {
  Pressable,
  ScrollView,
  StyleProp,
  Text,
  TextInput,
  TextInputProps,
  View,
  ViewStyle,
} from "react-native";
import { Href, router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Icon, IconName } from "@/components/Icon";
import { makeStyles, Palette, useTheme } from "@/theme";

// Small building blocks shared by several screens

// Goes back if there is a previous screen, otherwise opens the given one
export function goBack(fallback: Href) {
  if (router.canGoBack()) router.back();
  else router.replace(fallback);
}

// Scrolling page with the design's padding. Inside the tabs it leaves room for the bottom bar.
export function Screen({
  children,
  insideTabs = true,
  gap = 14,
  centered = false,
}: {
  children: ReactNode;
  insideTabs?: boolean;
  gap?: number;
  centered?: boolean;
}) {
  const insets = useSafeAreaInsets();
  const styles = useStyles();
  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={{
        gap,
        paddingHorizontal: 18,
        paddingTop: insets.top + 14,
        paddingBottom: insets.bottom + (insideTabs ? 150 : 32),
        flexGrow: 1,
        justifyContent: centered ? "center" : "flex-start",
      }}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      {children}
    </ScrollView>
  );
}

// Big title, grey line under it, and an optional button on the right (Courses, Tasks, Budget...)
export function PageHeader({
  title,
  subtitle,
  right,
}: {
  title: string;
  subtitle: string;
  right?: ReactNode;
}) {
  const styles = useStyles();
  return (
    <View style={styles.pageHeader}>
      <View style={styles.flex}>
        <Text style={styles.pageTitle}>{title}</Text>
        <Text style={styles.pageSubtitle}>{subtitle}</Text>
      </View>
      {right}
    </View>
  );
}

// Back button followed by a title (Profile, Academic preferences, Notifications)
export function BackHeader({
  title,
  subtitle,
  fallback,
}: {
  title: string;
  subtitle: string;
  fallback: Href;
}) {
  const styles = useStyles();
  return (
    <View style={styles.backHeader}>
      <IconButton icon="arrowL" onPress={() => goBack(fallback)} />
      <View style={styles.flex}>
        <Text style={styles.backTitle}>{title}</Text>
        <Text style={styles.backSubtitle}>{subtitle}</Text>
      </View>
    </View>
  );
}

// 44 × 44 card-colored square holding one icon. Without colors, it uses the theme's text and card colors.
export function IconButton({
  icon,
  onPress,
  color,
  background,
}: {
  icon: IconName;
  onPress?: () => void;
  color?: string;
  background?: string;
}) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <Pressable
      onPress={onPress}
      style={[styles.iconButton, { backgroundColor: background ?? colors.card }]}
    >
      <Icon name={icon} size={20} color={color ?? colors.text} />
    </Pressable>
  );
}

// "+ Add course": a small button on the left, just above a list (Courses, Exams, Tasks, Budget).
// alignSelf: "flex-start" keeps it as wide as its text instead of the whole screen.
export function AddButton({
  label,
  onPress,
}: {
  label: string;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.addButton, pressed && styles.pressed]}
    >
      <Icon name="plus" size={16} color={colors.primary} strokeWidth={2.2} />
      <Text style={styles.addButtonText}>{label}</Text>
    </Pressable>
  );
}

// Card-colored rounded box with the design's soft shadow
export function Card({
  children,
  style,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const styles = useStyles();
  return <View style={[styles.card, style]}>{children}</View>;
}

export function ProgressBar({
  percent,
  color,
  track,
  height = 6,
}: {
  percent: number;
  color: string;
  track?: string;
  height?: number;
}) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <View
      style={[styles.barTrack, { height, backgroundColor: track ?? colors.border }]}
    >
      <View
        style={[
          styles.barFill,
          { width: `${percent}%`, backgroundColor: color },
        ]}
      />
    </View>
  );
}

// Grey capital letters above a group ("YOUR STUDENT LIFE")
export function SmallLabel({ children }: { children: ReactNode }) {
  const styles = useStyles();
  return <Text style={styles.smallLabel}>{children}</Text>;
}

// Purple button used at the end of forms
export function PrimaryButton({
  label,
  onPress,
  icon,
  disabled = false,
  style,
}: {
  label: string;
  onPress?: () => void;
  icon?: IconName;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.primaryButton,
        {
          backgroundColor: disabled
            ? colors.disabled
            : pressed
              ? colors.primaryDark
              : colors.primary,
        },
        style,
      ]}
    >
      <Text style={styles.primaryButtonText}>{label}</Text>
      {icon && <Icon name={icon} size={17} color="#FFFFFF" />}
    </Pressable>
  );
}

// Card-colored button with a thin border ("Continue with Google")
export function OutlineButton({
  label,
  onPress,
}: {
  label: string;
  onPress?: () => void;
}) {
  const styles = useStyles();
  return (
    <Pressable onPress={onPress} style={styles.outlineButton}>
      <Text style={styles.outlineButtonText}>{label}</Text>
    </Pressable>
  );
}

// Line — text — line
export function Divider({ label }: { label: string }) {
  const styles = useStyles();
  return (
    <View style={styles.divider}>
      <View style={styles.dividerLine} />
      <Text style={styles.dividerText}>{label}</Text>
      <View style={styles.dividerLine} />
    </View>
  );
}

// Label + input field. "right" adds a button inside the field (the eye for passwords).
export function Field({
  label,
  right,
  style,
  ...inputProps
}: TextInputProps & { label: string; right?: ReactNode }) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <View>
        <TextInput
          placeholderTextColor={colors.textMuted}
          style={[styles.input, right ? styles.inputWithButton : null, style]}
          {...inputProps}
        />
        {right && <View style={styles.inputButton}>{right}</View>}
      </View>
    </View>
  );
}

// Round filter button on the card color (All · Today · Upcoming)
export function FilterChip({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.filterChip,
        { backgroundColor: selected ? colors.primary : colors.card },
      ]}
    >
      <Text
        style={[
          styles.chipText,
          { color: selected ? "#FFFFFF" : colors.textStrong },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

// Colored choice button in forms (course, category, date...)
export function ChoiceChip({
  label,
  selected,
  onPress,
  palette,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  palette?: Palette;
}) {
  const { colors } = useTheme();
  const styles = useStyles();
  const background = selected
    ? (palette?.solid ?? colors.primary)
    : (palette?.tint ?? colors.divider);
  const color = selected ? "#FFFFFF" : (palette?.ink ?? colors.textStrong);
  return (
    <Pressable
      onPress={onPress}
      style={[styles.choiceChip, { backgroundColor: background }]}
    >
      <Text style={[styles.chipText, { color }]}>{label}</Text>
    </Pressable>
  );
}

const useStyles = makeStyles(({ colors, shadows }) => ({
  flex: { flex: 1 },
  screen: { flex: 1, backgroundColor: colors.background },

  pageHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 12,
  },
  pageTitle: {
    fontSize: 30,
    fontWeight: "700",
    letterSpacing: -0.9,
    lineHeight: 34,
    color: colors.text,
  },
  pageSubtitle: { fontSize: 13, color: colors.textSecondary, marginTop: 6 },

  backHeader: { flexDirection: "row", alignItems: "center", gap: 12 },
  backTitle: {
    fontSize: 28,
    fontWeight: "700",
    letterSpacing: -0.84,
    lineHeight: 32,
    color: colors.text,
  },
  backSubtitle: { fontSize: 13, color: colors.textSecondary, marginTop: 3 },

  iconButton: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    boxShadow: shadows.button,
  },
  addButton: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    height: 36,
    paddingHorizontal: 14,
    borderRadius: 99,
    backgroundColor: colors.primarySoft,
  },
  addButtonText: { fontSize: 13, fontWeight: "700", color: colors.primary },
  pressed: { opacity: 0.7 },
  card: {
    backgroundColor: colors.card,
    borderRadius: 22,
    padding: 18,
    boxShadow: shadows.card,
  },

  barTrack: { borderRadius: 99, overflow: "hidden" },
  barFill: { height: "100%", borderRadius: 99 },

  smallLabel: {
    fontSize: 11,
    fontWeight: "600",
    letterSpacing: 0.55,
    color: colors.textSecondary,
    marginTop: 4,
  },

  primaryButton: {
    height: 52,
    borderRadius: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  primaryButtonText: { fontSize: 15, fontWeight: "600", color: "#FFFFFF" },
  outlineButton: {
    height: 50,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    alignItems: "center",
    justifyContent: "center",
  },
  outlineButtonText: { fontSize: 15, fontWeight: "600", color: colors.text },

  divider: { flexDirection: "row", alignItems: "center", gap: 12 },
  dividerLine: { flex: 1, height: 1, backgroundColor: colors.border },
  dividerText: { fontSize: 11, color: colors.textSecondary },

  field: { gap: 7 },
  fieldLabel: { fontSize: 12, fontWeight: "600", color: colors.text },
  input: {
    height: 50,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    paddingHorizontal: 16,
    fontSize: 14,
    color: colors.text,
  },
  inputWithButton: { paddingRight: 48 },
  inputButton: {
    position: "absolute",
    right: 4,
    top: 3,
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },

  filterChip: {
    height: 32,
    paddingHorizontal: 12,
    borderRadius: 99,
    justifyContent: "center",
  },
  choiceChip: {
    height: 34,
    paddingHorizontal: 12,
    borderRadius: 99,
    justifyContent: "center",
  },
  chipText: { fontSize: 12, fontWeight: "600" },
}));
