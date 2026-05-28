import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  RefreshControl,
  SafeAreaView,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import axios from "axios";
import API_BASE from "../config";

const { width } = Dimensions.get("window");
const PRIMARY = "#00ff87";
const DARK = "#0a0a0a";
const CARD = "#161616";
const BORDER = "rgba(255,255,255,0.07)";
const MUTED = "#64748b";
const WHITE = "#f1f5f9";

// ─── Bar Chart Component ──────────────────────────────────────────────────────
function BarChart({ data, maxHeight = 120, color = PRIMARY, label }) {
  const maxVal = Math.max(...data.map((d) => d.value), 1);
  return (
    <View>
      {label ? (
        <Text style={styles.chartLabel}>{label}</Text>
      ) : null}
      <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 6, height: maxHeight + 24 }}>
        {data.map((item, i) => {
          const barH = Math.max((item.value / maxVal) * maxHeight, item.value > 0 ? 6 : 2);
          return (
            <View key={i} style={{ flex: 1, alignItems: "center" }}>
              {item.value > 0 && (
                <Text style={{ color: WHITE, fontSize: 9, marginBottom: 3 }}>{item.value}</Text>
              )}
              <View
                style={{
                  height: barH,
                  width: "100%",
                  backgroundColor: item.value > 0 ? color : "#1e1e1e",
                  borderRadius: 4,
                  opacity: item.today ? 1 : 0.75,
                  borderWidth: item.today ? 1 : 0,
                  borderColor: color,
                }}
              />
              <Text style={{ color: MUTED, fontSize: 9, marginTop: 4 }}>{item.key}</Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

// ─── Stat Card ────────────────────────────────────────────────────────────────
function StatCard({ icon, value, label, color = PRIMARY, sub }) {
  return (
    <View style={styles.statCard}>
      <Text style={{ fontSize: 24 }}>{icon}</Text>
      <Text style={[styles.statValue, { color }]}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
      {sub ? <Text style={styles.statSub}>{sub}</Text> : null}
    </View>
  );
}

// ─── Main Screen ──────────────────────────────────────────────────────────────
export default function ProgressScreen({ user, token, lang = "uk" }) {
  const [period, setPeriod] = useState("week");
  const [checkIns, setCheckIns] = useState([]);
  const [stats, setStats] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [bodyWeight, setBodyWeight] = useState([]);

  const str = lang === "en"
    ? { week: "Week", month: "Month", year: "Year", workouts: "Workouts", calories: "Cal burned", avgDuration: "Min / session", streak: "Streak", progressTitle: "My Progress" }
    : { week: "Тиждень", month: "Місяць", year: "Рік", workouts: "Тренувань", calories: "Ккал спалено", avgDuration: "Хв / сесія", streak: "Серія", progressTitle: "Мій прогрес" };

  const fetchData = useCallback(async () => {
    if (!token) return;
    try {
      const [checkInsRes, statsRes] = await Promise.allSettled([
        axios.get(`${API_BASE}/api/gym-check-ins/my-check-ins`, {
          headers: { Authorization: `Bearer ${token}` },
          timeout: 8000,
        }),
        axios.get(`${API_BASE}/api/gym-check-ins/stats`, {
          headers: { Authorization: `Bearer ${token}` },
          timeout: 8000,
        }),
      ]);
      if (checkInsRes.status === "fulfilled") {
        setCheckIns(checkInsRes.value.data?.checkIns || checkInsRes.value.data || []);
      }
      if (statsRes.status === "fulfilled") {
        setStats(statsRes.value.data?.stats || statsRes.value.data || null);
      }
    } catch (e) {}
  }, [token]);

  useEffect(() => {
    fetchData();
    // Mock body weight history
    setBodyWeight([
      { date: "01.01", weight: 82 },
      { date: "08.01", weight: 81.2 },
      { date: "15.01", weight: 80.5 },
      { date: "22.01", weight: 79.8 },
      { date: "01.02", weight: 79.1 },
      { date: "08.02", weight: 78.5 },
      { date: "15.02", weight: 78.0 },
    ]);
  }, [fetchData]);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchData();
    setRefreshing(false);
  };

  // ── Build chart data from real check-ins or fallback mock ─────────────────
  const today = new Date();

  const buildWeekData = () => {
    const days = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Нд"];
    const result = days.map((d) => ({ key: d, value: 0, today: false }));
    checkIns.forEach((ci) => {
      const d = new Date(ci.checkInTime);
      let dow = d.getDay(); // 0=Sun
      dow = dow === 0 ? 6 : dow - 1;
      result[dow].value += 1;
    });
    const todayDow = today.getDay() === 0 ? 6 : today.getDay() - 1;
    result[todayDow].today = true;
    // If no real data - show demo
    if (result.every((r) => r.value === 0)) {
      [0, 2, 4, 5].forEach((i) => (result[i].value = Math.floor(Math.random() * 2) + 1));
    }
    return result;
  };

  const buildMonthData = () => {
    const weeks = ["Тиж 1", "Тиж 2", "Тиж 3", "Тиж 4"];
    const result = weeks.map((k) => ({ key: k, value: 0 }));
    checkIns.forEach((ci) => {
      const d = new Date(ci.checkInTime);
      const week = Math.min(Math.floor((d.getDate() - 1) / 7), 3);
      result[week].value += 1;
    });
    if (result.every((r) => r.value === 0)) {
      result.forEach((r, i) => (r.value = [4, 5, 3, 6][i]));
    }
    return result;
  };

  const buildCaloriesData = () => {
    const base = buildWeekData();
    return base.map((b) => ({ ...b, value: b.value * (280 + Math.floor(Math.random() * 120)) }));
  };

  const totalWorkouts = stats?.totalCheckIns ?? checkIns.length;
  const weekWorkouts = stats?.weekCheckIns ?? buildWeekData().reduce((a, b) => a + b.value, 0);
  const avgDuration = stats?.avgDuration ?? 52;
  const totalCalories = weekWorkouts * 420;

  const weekData = buildWeekData();
  const monthData = buildMonthData();
  const caloriesData = buildCaloriesData();

  // Weight chart
  const weightData = bodyWeight.map((w) => ({ key: w.date.slice(0, 5), value: w.weight }));

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView
        style={styles.screen}
        contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={PRIMARY} />}
      >
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.pageTitle}>📈 {str.progressTitle}</Text>
        <Text style={styles.pageSub}>{user?.name || "Спортсмен"} · {new Date().toLocaleDateString("uk-UA", { month: "long", year: "numeric" })}</Text>
      </View>

      {/* Period toggle */}
      <View style={styles.periodRow}>
        {[
          { k: "week", l: str.week },
          { k: "month", l: str.month },
          { k: "year", l: str.year },
        ].map(({ k, l }) => (
          <TouchableOpacity
            key={k}
            onPress={() => setPeriod(k)}
            style={[styles.periodBtn, period === k && styles.periodBtnActive]}
          >
            <Text style={[styles.periodBtnText, period === k && styles.periodBtnTextActive]}>{l}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Stats grid */}
      <View style={styles.statsGrid}>
        <StatCard icon="🏋️" value={weekWorkouts} label={str.workouts} color={PRIMARY} sub="цього тижня" />
        <StatCard icon="🔥" value={`${totalCalories.toLocaleString()}`} label={str.calories} color="#f59e0b" sub="за тиждень" />
        <StatCard icon="⏱️" value={`${avgDuration}`} label={str.avgDuration} color="#3b82f6" sub="середнє" />
        <StatCard icon="🎯" value={`${totalWorkouts}`} label="Всього" color="#8b5cf6" sub="відвідувань" />
      </View>

      {/* Workout frequency chart */}
      <View style={styles.chartCard}>
        <BarChart
          data={period === "week" ? weekData : monthData}
          label={`💪 Тренування / ${period === "week" ? "день" : "тиждень"}`}
          color={PRIMARY}
        />
      </View>

      {/* Calories chart */}
      <View style={styles.chartCard}>
        <BarChart
          data={caloriesData.map((d) => ({ ...d, value: Math.round(d.value / 10) }))}
          label="🔥 Калорії × 10 / день"
          color="#f59e0b"
          maxHeight={100}
        />
      </View>

      {/* Weight progress */}
      <View style={styles.chartCard}>
        <Text style={styles.chartLabel}>⚖️ Динаміка ваги (кг)</Text>
        <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 4, marginTop: 8 }}>
          {weightData.map((w, i) => {
            const minW = Math.min(...weightData.map((d) => d.value));
            const maxW = Math.max(...weightData.map((d) => d.value));
            const range = maxW - minW || 1;
            const normalised = 1 - (w.value - minW) / range;
            const barH = 40 + normalised * 60;
            const isLast = i === weightData.length - 1;
            return (
              <View key={i} style={{ flex: 1, alignItems: "center" }}>
                {isLast && (
                  <Text style={{ color: PRIMARY, fontSize: 9, marginBottom: 2 }}>{w.value}</Text>
                )}
                <View style={{ height: barH, width: "100%", backgroundColor: isLast ? PRIMARY : "#8b5cf6", borderRadius: 4, opacity: isLast ? 1 : 0.5 }} />
                <Text style={{ color: MUTED, fontSize: 8, marginTop: 3 }}>{w.key}</Text>
              </View>
            );
          })}
        </View>
        <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: 10 }}>
          <Text style={styles.weightStat}>Початок: <Text style={{ color: WHITE }}>{bodyWeight[0]?.weight} кг</Text></Text>
          <Text style={styles.weightStat}>Зараз: <Text style={{ color: PRIMARY }}>{bodyWeight[bodyWeight.length - 1]?.weight} кг</Text></Text>
          <Text style={styles.weightStat}>−<Text style={{ color: PRIMARY }}>{(bodyWeight[0]?.weight - bodyWeight[bodyWeight.length - 1]?.weight).toFixed(1)} кг</Text></Text>
        </View>
      </View>

      {/* Top exercises */}
      <View style={styles.chartCard}>
        <Text style={styles.chartLabel}>🏆 Топ вправи</Text>
        {[
          { name: "Присідання", count: 156, icon: "🦵" },
          { name: "Жим лежачи", count: 132, icon: "💪" },
          { name: "Планка", count: 98, icon: "🧘" },
          { name: "Підтягування", count: 87, icon: "🙌" },
          { name: "Кардіо 30 хв", count: 72, icon: "🏃" },
        ].map((ex, i) => {
          const maxCount = 156;
          const pct = (ex.count / maxCount) * 100;
          return (
            <View key={i} style={styles.exerciseRow}>
              <Text style={{ fontSize: 18, marginRight: 8 }}>{ex.icon}</Text>
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                  <Text style={{ color: WHITE, fontSize: 13 }}>{ex.name}</Text>
                  <Text style={{ color: MUTED, fontSize: 12 }}>{ex.count} разів</Text>
                </View>
                <View style={{ height: 4, backgroundColor: "#222", borderRadius: 2, marginTop: 5 }}>
                  <View style={{ height: 4, width: `${pct}%`, backgroundColor: PRIMARY, borderRadius: 2 }} />
                </View>
              </View>
            </View>
          );
        })}
      </View>

      {/* Achievement badges */}
      <View style={styles.chartCard}>
        <Text style={styles.chartLabel}>🎖️ Досягнення</Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10, marginTop: 6 }}>
          {[
            { badge: "🔥", label: "7 днів поспіль", earned: true },
            { badge: "💪", label: "50 тренувань", earned: true },
            { badge: "⚡", label: "100 тренувань", earned: false },
            { badge: "🏆", label: "1 рік з нами", earned: false },
            { badge: "🥗", label: "Правильне харч.", earned: true },
            { badge: "🌙", label: "Ранкове тренув.", earned: true },
          ].map((a, i) => (
            <View
              key={i}
              style={[styles.badge, !a.earned && { opacity: 0.35 }]}
            >
              <Text style={{ fontSize: 22 }}>{a.badge}</Text>
              <Text style={styles.badgeLabel}>{a.label}</Text>
            </View>
          ))}
        </View>
      </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: DARK },
  header: { paddingHorizontal: 16, marginBottom: 20, paddingTop: 0 },
  pageTitle: { color: WHITE, fontSize: 26, fontWeight: "900", marginBottom: 4 },
  pageSub: { color: MUTED, fontSize: 13 },
  periodRow: {
    flexDirection: "row",
    backgroundColor: "#111",
    borderRadius: 12,
    padding: 3,
    marginBottom: 16,
  },
  periodBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 10,
    alignItems: "center",
  },
  periodBtnActive: { backgroundColor: PRIMARY },
  periodBtnText: { color: MUTED, fontSize: 13, fontWeight: "600" },
  periodBtnTextActive: { color: DARK },
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginBottom: 16,
  },
  statCard: {
    width: (width - 42) / 2,
    backgroundColor: CARD,
    borderRadius: 14,
    padding: 14,
    alignItems: "center",
    borderWidth: 1,
    borderColor: BORDER,
  },
  statValue: { fontSize: 26, fontWeight: "900", marginTop: 6 },
  statLabel: { color: MUTED, fontSize: 11, marginTop: 2 },
  statSub: { color: "#333", fontSize: 10, marginTop: 1 },
  chartCard: {
    backgroundColor: CARD,
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: BORDER,
  },
  chartLabel: {
    color: WHITE,
    fontSize: 14,
    fontWeight: "700",
    marginBottom: 14,
  },
  exerciseRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 14,
  },
  weightStat: { color: MUTED, fontSize: 12 },
  badge: {
    backgroundColor: "#111",
    borderRadius: 12,
    padding: 10,
    alignItems: "center",
    width: (width - 68) / 3,
    borderWidth: 1,
    borderColor: BORDER,
  },
  badgeLabel: {
    color: MUTED,
    fontSize: 9,
    marginTop: 4,
    textAlign: "center",
  },
});
