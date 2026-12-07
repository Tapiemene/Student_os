import { useCallback, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { useFocusEffect } from "expo-router";
import { api } from "@/api";
import { Icon } from "@/components/Icon";
import { LineChart } from "@/components/LineChart";
import { useDataVersion, useQuickAdd } from "@/components/QuickAdd";
import { AddButton, Card, PageHeader, ProgressBar, Screen } from "@/components/ui";
import { CATEGORIES, expensesInMonth, findCategory, totalOf } from "@/data/budget";
import { euros, formatDate, MONTHS, TODAY, wholeEuros } from "@/data/helpers";
import { makeStyles, useTheme } from "@/theme";
import type { Expense, Profile } from "@/types";

export default function Budget() {
  const openQuickAdd = useQuickAdd();
  const dataVersion = useDataVersion();
  const { colors, palettes } = useTheme();
  const styles = useStyles();
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [budget, setBudget] = useState(0);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  // 0 = this month, -1 = last month...
  const [monthOffset, setMonthOffset] = useState(0);
  const [showExpenses, setShowExpenses] = useState(false);

  // Load the expenses and the monthly budget each time this screen is opened, and again after a save.
  useFocusEffect(
    useCallback(() => {
      async function loadBudget() {
        try {
          const [expenseData, profile]: [Expense[], Profile] = await Promise.all([
            api("/api/expenses", "GET"),
            api("/api/auth/me", "GET"),
          ]);
          setExpenses(expenseData);
          setBudget(profile.monthlyBudget ?? 0);
          setErrorMessage("");
        } catch (error) {
          setErrorMessage(
            error instanceof Error ? error.message : "Could not load your budget",
          );
        } finally {
          setLoading(false);
        }
      }

      loadBudget();
      // dataVersion isn't used inside: it changes after a Quick add save, which loads the screen again.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [dataVersion]),
  );

  // The month on screen.
  const firstDay = new Date(TODAY.getFullYear(), TODAY.getMonth() + monthOffset, 1);
  const year = firstDay.getFullYear();
  const month = firstDay.getMonth();
  const isThisMonth = monthOffset === 0;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const shortMonth = MONTHS[month].slice(0, 3);
  const monthLabel =
    year === TODAY.getFullYear() ? MONTHS[month] : `${MONTHS[month]} ${year}`;

  const monthExpenses = expensesInMonth(expenses, year, month);
  const spent = totalOf(monthExpenses);
  const left = budget - spent;
  const overBudget = budget > 0 && left < 0;

  // The big number: what's left (or how much over), or what was spent when no budget is set.
  const shown = budget > 0 ? Math.abs(left) : spent;
  const cents = shown.toFixed(2).split(".")[1];

  // Spending per category, biggest first. Categories with nothing spent are left out.
  const byCategory = CATEGORIES.map((category) => ({
    ...category,
    spent: totalOf(monthExpenses.filter((expense) => expense.category === category.id)),
  }))
    .filter((category) => category.spent > 0)
    .sort((a, b) => b.spent - a.spent);

  // Total spent since the 1st, day by day, up to today (or the last day for a past month).
  // It starts at 0, so the line always has at least 2 points.
  const lastDay = isThisMonth ? TODAY.getDate() : daysInMonth;
  const cumulative = [0];
  for (let day = 1; day <= lastDay; day++) {
    const upToDay = monthExpenses.filter(
      (expense) => new Date(expense.date).getDate() <= day,
    );
    cumulative.push(totalOf(upToDay));
  }

  // Days left this month, today included.
  const daysLeft = daysInMonth - TODAY.getDate() + 1;

  let heroLabel = "Spent";
  if (budget > 0) heroLabel = overBudget ? "Over budget by" : "Budget remaining";

  return (
    <Screen>
      <PageHeader
        title="Your money."
        subtitle="More peace. Less math."
      />

      {/* Tapping the purple card changes the monthly budget. */}
      <Pressable
        onPress={() => openQuickAdd({ sheet: "budget", budget })}
        style={[styles.hero, overBudget && styles.heroOver]}
      >
        <View style={styles.rowBetween}>
          <View style={styles.heroLabelRow}>
            <Text style={styles.heroLabel}>{heroLabel}</Text>
            <Icon name="edit" size={14} color="rgba(255, 255, 255, 0.85)" />
          </View>
          <View style={styles.month}>
            <Pressable
              onPress={() => setMonthOffset(monthOffset - 1)}
              hitSlop={10}
              style={styles.monthButton}
            >
              <Icon name="chevL" size={16} color="#FFFFFF" />
            </Pressable>
            <Text style={styles.monthText}>{monthLabel}</Text>
            <Pressable
              onPress={() => setMonthOffset(monthOffset + 1)}
              disabled={isThisMonth}
              hitSlop={10}
              style={[styles.monthButton, isThisMonth && styles.monthButtonOff]}
            >
              <Icon name="chevR" size={16} color="#FFFFFF" />
            </Pressable>
          </View>
        </View>
        <View style={styles.amountRow}>
          <Text style={styles.amount}>
            {overBudget ? "−" : ""}
            {wholeEuros(shown)}
          </Text>
          <Text style={styles.cents}>.{cents}</Text>
        </View>
        {budget > 0 ? (
          <>
            <ProgressBar
              percent={Math.min(100, (spent / budget) * 100)}
              color="#FFFFFF"
              track="rgba(255, 255, 255, 0.25)"
            />
            <View style={styles.rowBetween}>
              <Text style={styles.heroNote}>
                {wholeEuros(spent)} spent of {wholeEuros(budget)}
              </Text>
              <Text style={styles.heroLeft}>
                {overBudget ? "0" : Math.round((left / budget) * 100)}% left
              </Text>
            </View>
          </>
        ) : (
          <Text style={styles.heroNote}>Tap here to set your monthly budget.</Text>
        )}
      </Pressable>

      <Card style={styles.spending}>
        <View style={styles.rowBetween}>
          <Text style={styles.cardTitle}>Monthly spending</Text>
          {budget > 0 && (
            <View style={[styles.badge, overBudget && styles.badgeOver]}>
              <Text style={[styles.badgeText, overBudget && styles.badgeTextOver]}>
                {overBudget ? "Over budget" : "Within budget"}
              </Text>
            </View>
          )}
        </View>
        <View style={styles.rowBaseline}>
          <Text style={styles.spentValue}>{euros(spent)}</Text>
          <Text style={styles.axisText}>
            Cumulative · {shortMonth} 1–{lastDay}
          </Text>
        </View>
        <LineChart values={cumulative} max={Math.max(budget, spent, 1)} />
        <View style={styles.rowBetween}>
          <Text style={styles.axisText}>{shortMonth} 1</Text>
          <Text style={styles.axisText}>
            {isThisMonth ? "Today" : `${shortMonth} ${daysInMonth}`}
          </Text>
        </View>
      </Card>

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Where it went</Text>
        {monthExpenses.length > 0 && (
          <Pressable onPress={() => setShowExpenses(!showExpenses)}>
            <Text style={styles.link}>
              {showExpenses ? "By category" : `All expenses · ${monthExpenses.length}`}
            </Text>
          </Pressable>
        )}
      </View>

      <AddButton
        label="Add expense"
        onPress={() => openQuickAdd({ sheet: "expense" })}
      />

      {loading && <Text style={styles.empty}>Loading your budget...</Text>}
      {errorMessage !== "" && <Text style={styles.error}>{errorMessage}</Text>}
      {!loading && errorMessage === "" && monthExpenses.length === 0 && (
        <Text style={styles.empty}>
          No expense in {MONTHS[month]} yet. Tap “Add expense” to add one.
        </Text>
      )}

      {/* One colored piece per category, as wide as what was spent */}
      {byCategory.length > 0 && (
        <View style={styles.stack}>
          {byCategory.map((category) => (
            <View
              key={category.id}
              style={[
                styles.stackPart,
                { flex: category.spent, backgroundColor: palettes[category.palette].solid },
              ]}
            />
          ))}
        </View>
      )}

      {showExpenses && monthExpenses.length > 0 && (
        <>
          <Card style={styles.transactions}>
            {monthExpenses.map((expense, i) => {
              const category = findCategory(expense.category);
              const palette = palettes[category.palette];
              return (
                <Pressable
                  key={expense._id}
                  onPress={() => openQuickAdd({ sheet: "expense", expense })}
                  style={[
                    styles.transaction,
                    i < monthExpenses.length - 1 && styles.transactionBorder,
                  ]}
                >
                  <View style={[styles.transactionIcon, { backgroundColor: palette.tint }]}>
                    <Icon name={category.icon} size={17} color={palette.solid} />
                  </View>
                  <View style={styles.flex}>
                    <Text style={styles.rowTitle}>{expense.note || category.name}</Text>
                    <Text style={styles.rowNote}>
                      {category.name} · {formatDate(new Date(expense.date))}
                    </Text>
                  </View>
                  <Text style={styles.transactionAmount}>−{euros(expense.amount)}</Text>
                </Pressable>
              );
            })}
          </Card>
          <Text style={styles.hint}>Tap an expense to change or delete it.</Text>
        </>
      )}

      {!showExpenses && (
        <View style={styles.categories}>
          {byCategory.map((category) => (
            // Tapping a category shows the list of expenses, where each one can be edited.
            <Pressable
              key={category.id}
              onPress={() => setShowExpenses(true)}
              style={styles.categoryRow}
            >
              <View style={styles.categoryIcon}>
                <Icon
                  name={category.icon}
                  size={19}
                  color={palettes[category.palette].solid}
                />
              </View>
              <View style={styles.flex}>
                <Text style={styles.rowTitle}>{category.name}</Text>
                <Text style={styles.rowNote}>
                  {Math.round((category.spent / spent) * 100)}% of spending
                </Text>
              </View>
              <Text style={styles.categoryAmount}>{euros(category.spent)}</Text>
            </Pressable>
          ))}
        </View>
      )}

      {isThisMonth && budget > 0 && (
        <View style={[styles.tip, overBudget && styles.tipOver]}>
          <Icon
            name="wallet"
            size={18}
            color={overBudget ? colors.danger : colors.success}
          />
          <Text style={styles.tipText}>
            {overBudget
              ? `You're ${euros(-left)} over your budget this month.`
              : `${wholeEuros(left / daysLeft)} a day until ${shortMonth} ${daysInMonth} keeps you on track.`}
          </Text>
        </View>
      )}
    </Screen>
  );
}

const useStyles = makeStyles(({ colors, palettes, shadows }) => ({
  flex: { flex: 1 },
  rowBetween: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  rowBaseline: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between" },

  hero: {
    gap: 14,
    padding: 20,
    borderRadius: 24,
    backgroundColor: colors.primary,
    boxShadow: "0 12px 28px rgba(80, 70, 229, 0.28)",
  },
  heroOver: { backgroundColor: colors.danger, boxShadow: "0 12px 28px rgba(240, 68, 56, 0.28)" },
  heroLabelRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  heroLabel: { fontSize: 13, color: "rgba(255, 255, 255, 0.85)" },
  month: { flexDirection: "row", alignItems: "center", gap: 6 },
  monthButton: { width: 24, height: 24, alignItems: "center", justifyContent: "center" },
  monthButtonOff: { opacity: 0.35 },
  monthText: { fontSize: 12, fontWeight: "600", color: "rgba(255, 255, 255, 0.95)" },
  amountRow: { flexDirection: "row", alignItems: "baseline", gap: 4 },
  amount: { fontSize: 44, fontWeight: "800", letterSpacing: -1.32, lineHeight: 48, color: "#FFFFFF" },
  cents: { fontSize: 18, color: "rgba(255, 255, 255, 0.6)" },
  heroNote: { fontSize: 11, color: "rgba(255, 255, 255, 0.85)" },
  heroLeft: { fontSize: 11, fontWeight: "600", color: "#FFFFFF" },

  spending: { gap: 10 },
  cardTitle: { fontSize: 15, fontWeight: "700", color: colors.text },
  badge: { paddingVertical: 4, paddingHorizontal: 10, borderRadius: 99, backgroundColor: colors.successSoft },
  badgeOver: { backgroundColor: palettes.pink.tint },
  badgeText: { fontSize: 11, fontWeight: "600", color: colors.successText },
  badgeTextOver: { color: colors.danger },
  spentValue: { fontSize: 24, fontWeight: "700", letterSpacing: -0.48, color: colors.text },
  axisText: { fontSize: 10, color: colors.textSecondary },

  sectionHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 4 },
  sectionTitle: { fontSize: 18, fontWeight: "700", color: colors.text },
  link: { fontSize: 12, fontWeight: "600", color: colors.primary },
  empty: { padding: 16, textAlign: "center", fontSize: 14, color: colors.textSecondary },
  error: { padding: 16, textAlign: "center", fontSize: 14, color: colors.danger },
  hint: { alignSelf: "center", fontSize: 11, color: colors.textSecondary },
  stack: { flexDirection: "row", gap: 3, height: 8 },
  stackPart: { height: "100%", borderRadius: 99 },

  categories: { gap: 2 },
  categoryRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 7 },
  categoryIcon: { width: 40, height: 40, borderRadius: 12, backgroundColor: colors.card, alignItems: "center", justifyContent: "center", boxShadow: shadows.button },
  categoryAmount: { fontSize: 14, fontWeight: "700", color: colors.text },
  rowTitle: { fontSize: 14, fontWeight: "600", color: colors.text },
  rowNote: { fontSize: 11, color: colors.textSecondary, marginTop: 2 },

  transactions: { paddingVertical: 6, paddingHorizontal: 16 },
  transaction: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 11 },
  transactionBorder: { borderBottomWidth: 1, borderBottomColor: colors.divider },
  transactionIcon: { width: 36, height: 36, borderRadius: 11, alignItems: "center", justifyContent: "center" },
  transactionAmount: { fontSize: 14, fontWeight: "600", color: colors.text },

  tip: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 14, paddingHorizontal: 16, borderRadius: 18, backgroundColor: colors.successSoft },
  tipOver: { backgroundColor: palettes.pink.tint },
  tipText: { flex: 1, fontSize: 13, color: colors.text },
}));
