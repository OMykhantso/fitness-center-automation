import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  Animated,
  Modal,
  TextInput,
  Vibration,
  SafeAreaView,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import useHealthKit from "../hooks/useHealthKit";
import Svg, {
  Circle,
  Path,
  Rect,
  Text as SvgText,
  G,
  Defs,
  LinearGradient,
  Stop,
} from "react-native-svg";

const { width } = Dimensions.get("window");

const PRIMARY = "#00ff87";
const DARK = "#0a0a0a";
const CARD = "#161616";
const BORDER = "rgba(255,255,255,0.07)";
const MUTED = "#64748b";
const WHITE = "#f1f5f9";

// Apple Fitness ring colours
const MOVE_COLOR = "#FF3B30";
const EXERCISE_COLOR = "#34C759";
const STAND_COLOR = "#00C7BE";
const STEPS_COLOR = "#FF9F0A";
const WATER_COLOR = "#0A84FF";
const SLEEP_COLOR = "#BF5AF2";

// ── Static labels ─────────────────────────────────────────
const WEEK_DAYS = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Нд"];

const todayDow = new Date().getDay();
const todayIdx = todayDow === 0 ? 6 : todayDow - 1;

// ── Activity Ring ────────────────────────────────────────
function ActivityRing({ progress, size, strokeWidth, color }) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamp = Math.min(Math.max(progress, 0), 1.0);
  const offset = circumference - clamp * circumference;

  return (
    <Svg
      width={size}
      height={size}
      style={{ transform: [{ rotate: "-90deg" }] }}
    >
      <Circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        strokeWidth={strokeWidth}
        stroke={`${color}28`}
        fill="none"
      />
      <Circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        strokeWidth={strokeWidth}
        stroke={color}
        fill="none"
        strokeDasharray={`${circumference} ${circumference}`}
        strokeDashoffset={offset}
        strokeLinecap="round"
      />
    </Svg>
  );
}

// ── Three nested rings ────────────────────────────────────
function ActivityRings({ moveP, exerciseP, standP }) {
  const SIZE = 160;
  const GAP = 14;
  const SW = 16;

  return (
    <View
      style={{
        width: SIZE,
        height: SIZE,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <View style={{ position: "absolute" }}>
        <ActivityRing
          progress={moveP}
          size={SIZE}
          strokeWidth={SW}
          color={MOVE_COLOR}
        />
      </View>
      <View style={{ position: "absolute" }}>
        <ActivityRing
          progress={exerciseP}
          size={SIZE - GAP * 2}
          strokeWidth={SW}
          color={EXERCISE_COLOR}
        />
      </View>
      <View style={{ position: "absolute" }}>
        <ActivityRing
          progress={standP}
          size={SIZE - GAP * 4}
          strokeWidth={SW}
          color={STAND_COLOR}
        />
      </View>
    </View>
  );
}

// ── Bar Chart ─────────────────────────────────────────────
function BarChart({ data, labels, color, maxVal, highlightIndex, gradId }) {
  const chartW = width - 72;
  const chartH = 110;
  const count = data.length;
  const barW = (chartW / count) * 0.55;
  const gap = (chartW - barW * count) / (count - 1 + 1);
  const mx = maxVal || Math.max(...data) * 1.1;

  return (
    <Svg width={chartW} height={chartH + 24}>
      <Defs>
        <LinearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={color} stopOpacity="1" />
          <Stop offset="1" stopColor={color} stopOpacity="0.25" />
        </LinearGradient>
      </Defs>
      {data.map((val, i) => {
        const barH = Math.max((val / mx) * chartH, 4);
        const x = i * (barW + gap) + gap / 2;
        const y = chartH - barH;
        const isHl = i === highlightIndex;
        return (
          <G key={i}>
            <Rect
              x={x}
              y={y}
              width={barW}
              height={barH}
              rx={5}
              ry={5}
              fill={isHl ? `url(#${gradId})` : `${color}40`}
            />
            <SvgText
              x={x + barW / 2}
              y={chartH + 17}
              textAnchor="middle"
              fontSize="9"
              fill={isHl ? color : MUTED}
              fontWeight={isHl ? "700" : "400"}
            >
              {labels[i]}
            </SvgText>
          </G>
        );
      })}
    </Svg>
  );
}

// ── Line Chart ────────────────────────────────────────────
function LineChart({ data, labels, color }) {
  const chartW = width - 72;
  const chartH = 100;
  const count = data.length;
  const minV = Math.min(...data) - 0.8;
  const maxV = Math.max(...data) + 0.8;
  const range = maxV - minV;

  const pts = data.map((v, i) => ({
    x: (i / (count - 1)) * (chartW - 24) + 12,
    y: chartH - 10 - ((v - minV) / range) * (chartH - 20),
  }));

  const linePath = pts.reduce((acc, p, i) => {
    if (i === 0) return `M ${p.x} ${p.y}`;
    const prev = pts[i - 1];
    const cpx = (prev.x + p.x) / 2;
    return `${acc} C ${cpx} ${prev.y} ${cpx} ${p.y} ${p.x} ${p.y}`;
  }, "");

  const fillPath = `${linePath} L ${pts[pts.length - 1].x} ${chartH} L ${pts[0].x} ${chartH} Z`;

  return (
    <Svg width={chartW} height={chartH + 24}>
      <Defs>
        <LinearGradient id="lgWeight" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={color} stopOpacity="0.35" />
          <Stop offset="1" stopColor={color} stopOpacity="0" />
        </LinearGradient>
      </Defs>
      <Path d={fillPath} fill="url(#lgWeight)" />
      <Path
        d={linePath}
        stroke={color}
        strokeWidth={2.5}
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {pts.map((p, i) => (
        <G key={i}>
          {i === count - 1 && (
            <Circle cx={p.x} cy={p.y} r={10} fill={`${color}20`} />
          )}
          <Circle
            cx={p.x}
            cy={p.y}
            r={i === count - 1 ? 5 : 3}
            fill={color}
          />
          <SvgText
            x={p.x}
            y={chartH + 17}
            textAnchor="middle"
            fontSize="9"
            fill={i === count - 1 ? color : MUTED}
            fontWeight={i === count - 1 ? "700" : "400"}
          >
            {labels[i]}
          </SvgText>
        </G>
      ))}
    </Svg>
  );
}

// ── Mini ring (for quick stats) ──────────────────────────
function MiniRing({ progress, color, size = 52, strokeWidth = 5 }) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - Math.min(progress, 1) * circumference;
  return (
    <Svg
      width={size}
      height={size}
      style={{ transform: [{ rotate: "-90deg" }] }}
    >
      <Circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        strokeWidth={strokeWidth}
        stroke={`${color}28`}
        fill="none"
      />
      <Circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        strokeWidth={strokeWidth}
        stroke={color}
        fill="none"
        strokeDasharray={`${circumference} ${circumference}`}
        strokeDashoffset={offset}
        strokeLinecap="round"
      />
    </Svg>
  );
}

// ── Goal Edit Modal ───────────────────────────────────────
function GoalEditModal({ visible, goal, onClose, onSave }) {
  const [val, setVal] = useState("");

  useEffect(() => {
    if (goal) setVal(String(goal.value));
  }, [goal]);

  if (!goal) return null;

  const adjust = (delta) => {
    const n = parseFloat((Math.max(goal.min, Math.min(goal.max, Number(val) + delta))).toFixed(2));
    setVal(String(n));
  };

  const pct = Math.round(((Number(val) - goal.min) / (goal.max - goal.min)) * 100);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={gm.overlay}>
        <View style={gm.sheet}>
          <View style={gm.header}>
            <View style={[gm.iconWrap, { backgroundColor: `${goal.color}20`, borderColor: `${goal.color}44` }]}>
              <Text style={{ fontSize: 28 }}>{goal.icon}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={gm.title}>{goal.label}</Text>
              <Text style={gm.sub}>{goal.desc}</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={gm.closeBtn}>
              <Text style={gm.closeTxt}>✕</Text>
            </TouchableOpacity>
          </View>

          <View style={gm.bigNumRow}>
            <TouchableOpacity style={[gm.adjBtn, { borderColor: `${goal.color}55` }]} onPress={() => adjust(-goal.step)}>
              <Text style={[gm.adjTxt, { color: goal.color }]}>−</Text>
            </TouchableOpacity>
            <View style={{ alignItems: "center", flex: 1 }}>
              <Text style={[gm.bigVal, { color: goal.color }]}>{val}</Text>
              <Text style={gm.bigUnit}>{goal.unit}</Text>
            </View>
            <TouchableOpacity style={[gm.adjBtn, { borderColor: `${goal.color}55` }]} onPress={() => adjust(goal.step)}>
              <Text style={[gm.adjTxt, { color: goal.color }]}>+</Text>
            </TouchableOpacity>
          </View>

          <View style={gm.barWrap}>
            <View style={gm.barTrack}>
              <View style={[gm.barFill, { width: `${Math.max(2, pct)}%`, backgroundColor: goal.color }]} />
            </View>
            <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: 4 }}>
              <Text style={gm.barLbl}>{goal.min} {goal.unit}</Text>
              <Text style={[gm.barLbl, { color: goal.color, fontWeight: "700" }]}>{pct}%</Text>
              <Text style={gm.barLbl}>{goal.max} {goal.unit}</Text>
            </View>
          </View>

          <Text style={gm.presetsLabel}>Швидкі значення</Text>
          <View style={gm.presetsRow}>
            {goal.presets.map((p, i) => (
              <TouchableOpacity
                key={i}
                style={[gm.preset, String(val) === String(p) && { backgroundColor: goal.color, borderColor: goal.color }]}
                onPress={() => setVal(String(p))}
              >
                <Text style={[gm.presetTxt, String(val) === String(p) && { color: DARK }]}>{p}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <TextInput
            value={val}
            onChangeText={(t) => setVal(t.replace(/[^0-9.]/g, ""))}
            style={gm.input}
            keyboardType="decimal-pad"
            placeholder="Введіть значення..."
            placeholderTextColor={MUTED}
          />

          <TouchableOpacity
            style={[gm.saveBtn, { backgroundColor: goal.color }]}
            onPress={() => {
              const n = Number(val);
              if (!isNaN(n) && n >= goal.min && n <= goal.max) {
                onSave(goal.key, n);
                onClose();
              }
            }}
          >
            <Text style={gm.saveTxt}>Зберегти ціль</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const gm = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.75)", justifyContent: "flex-end" },
  sheet: {
    backgroundColor: "#141414",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    gap: 14,
    borderTopWidth: 1,
    borderTopColor: BORDER,
  },
  header: { flexDirection: "row", alignItems: "center", gap: 14 },
  iconWrap: {
    width: 56, height: 56, borderRadius: 16,
    alignItems: "center", justifyContent: "center", borderWidth: 1,
  },
  title: { color: WHITE, fontSize: 18, fontWeight: "800" },
  sub: { color: MUTED, fontSize: 12, marginTop: 2 },
  closeBtn: { width: 32, height: 32, alignItems: "center", justifyContent: "center" },
  closeTxt: { color: MUTED, fontSize: 20 },
  bigNumRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  adjBtn: {
    width: 52, height: 52, borderRadius: 14,
    alignItems: "center", justifyContent: "center",
    backgroundColor: "#1a1a1a", borderWidth: 1,
  },
  adjTxt: { fontSize: 30, fontWeight: "300", lineHeight: 36 },
  bigVal: { fontSize: 52, fontWeight: "900", lineHeight: 60 },
  bigUnit: { color: MUTED, fontSize: 14, marginTop: 2 },
  barWrap: { gap: 0 },
  barTrack: { height: 8, backgroundColor: "rgba(255,255,255,0.08)", borderRadius: 4, overflow: "hidden" },
  barFill: { height: 8, borderRadius: 4 },
  barLbl: { color: MUTED, fontSize: 10 },
  presetsLabel: { color: MUTED, fontSize: 12, fontWeight: "600" },
  presetsRow: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
  preset: {
    paddingHorizontal: 14, paddingVertical: 8,
    borderRadius: 10, backgroundColor: "#1a1a1a",
    borderWidth: 1, borderColor: BORDER,
  },
  presetTxt: { color: MUTED, fontSize: 13, fontWeight: "600" },
  input: {
    backgroundColor: "#0d0d0d", borderRadius: 12,
    padding: 13, color: WHITE, borderWidth: 1,
    borderColor: BORDER, fontSize: 16,
  },
  saveBtn: { borderRadius: 14, padding: 15, alignItems: "center" },
  saveTxt: { color: DARK, fontWeight: "800", fontSize: 15 },
});

// ── Main Screen ───────────────────────────────────────────
export default function FitnessScreen() {
  const [period, setPeriod] = useState("week");
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;

  // ── HealthKit (real Watch data) ─────────────────────────
  const hk = useHealthKit();
  const caloriesData = hk.calories;
  const stepsData    = hk.steps;
  const weightData   = hk.weight;
  const waterData    = hk.water;
  const sleepData    = hk.sleep;

  // ── Editable goals ──────────────────────────────────────
  const [goals, setGoals] = useState({
    calories: 2000,
    steps: 10000,
    sleep: 8,
    water: 2.5,
    weight: 78.0,
  });
  const [editGoal, setEditGoal] = useState(null);
  const [showGoalModal, setShowGoalModal] = useState(false);

  const GOAL_DEFS = [
    {
      key: "calories", icon: "🔥", label: "Калорії", desc: "Добова денна норма",
      unit: "ккал", color: MOVE_COLOR, min: 1000, max: 5000, step: 50,
      presets: [1500, 1800, 2000, 2200, 2500, 3000],
    },
    {
      key: "steps", icon: "👟", label: "Кроки", desc: "Ціль по кроках на день",
      unit: "кроків", color: STEPS_COLOR, min: 2000, max: 30000, step: 500,
      presets: [5000, 7500, 10000, 12000, 15000, 20000],
    },
    {
      key: "sleep", icon: "😴", label: "Сон", desc: "Скільки годин спати",
      unit: "годин", color: SLEEP_COLOR, min: 4, max: 12, step: 0.5,
      presets: [6, 7, 7.5, 8, 9, 10],
    },
    {
      key: "water", icon: "💧", label: "Вода", desc: "Норма води на день",
      unit: "літрів", color: WATER_COLOR, min: 0.5, max: 5, step: 0.25,
      presets: [1.5, 2, 2.5, 3, 3.5, 4],
    },
    {
      key: "weight", icon: "⚖️", label: "Цільова вага", desc: "Бажана вага тіла",
      unit: "кг", color: PRIMARY, min: 40, max: 200, step: 0.5,
      presets: [55, 60, 65, 70, 75, 80],
    },
  ];

  const loadGoals = async () => {
    try {
      const stored = await AsyncStorage.getItem("fitnessGoals");
      if (stored) setGoals(JSON.parse(stored));
    } catch (e) {}
  };

  const saveGoal = async (key, value) => {
    const updated = { ...goals, [key]: value };
    setGoals(updated);
    try {
      await AsyncStorage.setItem("fitnessGoals", JSON.stringify(updated));
    } catch (e) {}
  };

  const openGoalEdit = (key) => {
    const def = GOAL_DEFS.find((d) => d.key === key);
    setEditGoal({ ...def, value: goals[key] });
    setShowGoalModal(true);
  };

  // ── Rest Timer ──────────────────────────────────────────
  const REST_PRESETS = [
    { label: "30с",  secs: 30 },
    { label: "1хв",  secs: 60 },
    { label: "90с",  secs: 90 },
    { label: "2хв",  secs: 120 },
    { label: "3хв",  secs: 180 },
  ];
  const [timerSecs, setTimerSecs] = useState(60);
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerLeft, setTimerLeft] = useState(60);
  const timerRef = useRef(null);

  const startTimer = (secs) => {
    clearInterval(timerRef.current);
    setTimerLeft(secs);
    setTimerRunning(true);
    timerRef.current = setInterval(() => {
      setTimerLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timerRef.current);
          setTimerRunning(false);
          Vibration.vibrate([0, 400, 200, 400]);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const stopTimer = () => {
    clearInterval(timerRef.current);
    setTimerRunning(false);
    setTimerLeft(timerSecs);
  };

  const selectTimerPreset = (secs) => {
    setTimerSecs(secs);
    setTimerLeft(secs);
    setTimerRunning(false);
    clearInterval(timerRef.current);
  };

  useEffect(() => {
    loadGoals();
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 700, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: 0, duration: 600, useNativeDriver: true }),
    ]).start();
  }, []);

  // Today values
  const todayCal = caloriesData[todayIdx];
  const todaySteps = stepsData[todayIdx];
  const todayWater = waterData[todayIdx];
  const todaySleep = sleepData[todayIdx];
  const calGoal = goals.calories;
  const stepsGoal = goals.steps;
  const sleepGoal = goals.sleep;
  const waterGoal = goals.water;
  const exerciseMins = 45;
  const exerciseGoal = 60;
  const standHrs = 9;
  const standGoal = 12;

  const currentWeight = weightData[weightData.length - 1];
  const startWeight = 83.5;
  const targetWeight = goals.weight;
  const weightLost = (startWeight - currentWeight).toFixed(1);
  const weightPct = Math.min(
    (startWeight - currentWeight) / (startWeight - targetWeight),
    1
  );

  const weeklyCalTotal = caloriesData.reduce((a, b) => a + b, 0);
  const weeklyCalAvg = Math.round(weeklyCalTotal / 7);
  const weeklyStepsAvg = Math.round(
    stepsData.reduce((a, b) => a + b, 0) / 7
  );

  const dateStr = new Date().toLocaleDateString("uk-UA", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  return (
    <SafeAreaView style={st.screen}>
      <ScrollView
        style={st.screen}
        contentContainerStyle={{ paddingBottom: 36 }}
        showsVerticalScrollIndicator={false}
      >
      {/* Goal Edit Modal */}
      <GoalEditModal
        visible={showGoalModal}
        goal={editGoal}
        onClose={() => setShowGoalModal(false)}
        onSave={saveGoal}
      />

      {/* ── Header ── */}
      <Animated.View
        style={[
          st.header,
          { opacity: fadeAnim, transform: [{ translateY: slideAnim }] },
        ]}
      >
        <Text style={st.headerDate}>{dateStr}</Text>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <Text style={st.headerTitle}>📊 Активність</Text>
          {hk.isReal && (
            <View style={{ backgroundColor: "#00ff8722", borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3, borderWidth: 1, borderColor: "#00ff8744" }}>
              <Text style={{ color: "#00ff87", fontSize: 10, fontWeight: "700" }}>⌚ Live</Text>
            </View>
          )}
          {hk.loading && (
            <View style={{ backgroundColor: "#ffffff11", borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 }}>
              <Text style={{ color: MUTED, fontSize: 10 }}>оновлення...</Text>
            </View>
          )}
        </View>
      </Animated.View>

      {/* ── Activity Rings Card ── */}
      <Animated.View
        style={[
          st.card,
          st.ringsCard,
          { opacity: fadeAnim, transform: [{ translateY: slideAnim }] },
        ]}
      >
        <View style={st.ringsLayout}>
          <ActivityRings
            moveP={todayCal / calGoal}
            exerciseP={exerciseMins / exerciseGoal}
            standP={standHrs / standGoal}
          />
          <View style={st.ringsInfo}>
            {[
              {
                color: MOVE_COLOR,
                label: "Рух",
                val: todayCal,
                goal: calGoal,
                unit: "ккал",
              },
              {
                color: EXERCISE_COLOR,
                label: "Вправи",
                val: exerciseMins,
                goal: exerciseGoal,
                unit: "хв",
              },
              {
                color: STAND_COLOR,
                label: "Активність",
                val: standHrs,
                goal: standGoal,
                unit: "год",
              },
            ].map((r, i) => (
              <View key={i} style={st.ringRow}>
                <View style={[st.ringDot, { backgroundColor: r.color }]} />
                <View style={{ flex: 1 }}>
                  <Text style={st.ringLabel}>{r.label}</Text>
                  <View style={st.ringBarTrack}>
                    <View
                      style={[
                        st.ringBarFill,
                        {
                          width: `${Math.min((r.val / r.goal) * 100, 100)}%`,
                          backgroundColor: r.color,
                        },
                      ]}
                    />
                  </View>
                </View>
                <Text style={[st.ringVal, { color: r.color }]}>
                  {r.val}
                  <Text style={st.ringGoal}>
                    /{r.goal}
                    {r.unit}
                  </Text>
                </Text>
              </View>
            ))}
          </View>
        </View>
      </Animated.View>

      {/* ── Quick Stats Grid ── */}
      <Animated.View
        style={[
          st.quickGrid,
          { opacity: fadeAnim, transform: [{ translateY: slideAnim }] },
        ]}
      >
        {[
          {
            icon: "👟",
            label: "Кроки",
            val: todaySteps.toLocaleString(),
            sub: `/${stepsGoal.toLocaleString()}`,
            color: STEPS_COLOR,
            prog: todaySteps / stepsGoal,
            goalKey: "steps",
          },
          {
            icon: "💧",
            label: "Вода",
            val: `${todayWater}л`,
            sub: `/${waterGoal}л`,
            color: WATER_COLOR,
            prog: todayWater / waterGoal,
            goalKey: "water",
          },
          {
            icon: "😴",
            label: "Сон",
            val: `${todaySleep}год`,
            sub: `/${sleepGoal}год`,
            color: SLEEP_COLOR,
            prog: todaySleep / sleepGoal,
            goalKey: "sleep",
          },
          {
            icon: "❤️",
            label: "Пульс",
            val: `${hk.heartRateCurrent} уд`,
            sub: hk.isReal ? "● live" : "норма",
            color: MOVE_COLOR,
            prog: Math.min(hk.heartRateCurrent / 100, 1),
            goalKey: null,
          },
        ].map((item, i) => (
          <TouchableOpacity
            key={i}
            style={[st.quickCard, { borderColor: `${item.color}33` }]}
            onPress={() => item.goalKey && openGoalEdit(item.goalKey)}
            activeOpacity={item.goalKey ? 0.75 : 1}
          >
            <View style={st.quickCardTop}>
              <Text style={st.quickIcon}>{item.icon}</Text>
              <View style={{ alignItems: "center" }}>
                <MiniRing progress={item.prog} color={item.color} />
              </View>
            </View>
            <Text style={[st.quickVal, { color: item.color }]}>{item.val}</Text>
            <Text style={st.quickLabel}>{item.label}</Text>
            <Text style={st.quickSub}>{item.sub}</Text>
            {item.goalKey && <Text style={{ color: MUTED, fontSize: 8, marginTop: 2 }}>торкни →</Text>}
          </TouchableOpacity>
        ))}
      </Animated.View>

      {/* ── Period Selector ── */}
      <View style={st.periodRow}>
        {["week", "month"].map((p) => (
          <TouchableOpacity
            key={p}
            style={[st.periodBtn, period === p && st.periodBtnActive]}
            onPress={() => setPeriod(p)}
          >
            <Text
              style={[st.periodText, period === p && st.periodTextActive]}
            >
              {p === "week" ? "Тиждень" : "Місяць"}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* ── Calories Chart ── */}
      <View style={st.card}>
        <View style={st.chartHead}>
          <View>
            <Text style={st.chartTitle}>🔥 Калорії</Text>
            <Text style={st.chartSub}>
              Сьогодні {todayCal} · Середнє {weeklyCalAvg}
            </Text>
          </View>
          <TouchableOpacity
            style={[st.badge, { borderColor: `${MOVE_COLOR}44`, backgroundColor: `${MOVE_COLOR}14` }]}
            onPress={() => openGoalEdit("calories")}
          >
            <Text style={[st.badgeText, { color: MOVE_COLOR }]}>Мета {calGoal} →</Text>
          </TouchableOpacity>
        </View>
        <BarChart
          data={caloriesData}
          labels={WEEK_DAYS}
          color={MOVE_COLOR}
          maxVal={3000}
          highlightIndex={todayIdx}
          gradId="gcal"
        />
        <View style={st.chartFooter}>
          <Text style={st.chartFooterTxt}>
            Тиждень: {weeklyCalTotal.toLocaleString()} ккал
          </Text>
          <Text style={st.chartFooterTxt}>
            Макс: {Math.max(...caloriesData).toLocaleString()} ккал
          </Text>
        </View>
      </View>

      {/* ── Steps Chart ── */}
      <View style={st.card}>
        <View style={st.chartHead}>
          <View>
            <Text style={st.chartTitle}>👟 Кроки</Text>
            <Text style={st.chartSub}>
              Сьогодні {todaySteps.toLocaleString()} · Середнє{" "}
              {weeklyStepsAvg.toLocaleString()}
            </Text>
          </View>
          <TouchableOpacity
            style={[st.badge, { borderColor: `${STEPS_COLOR}44`, backgroundColor: `${STEPS_COLOR}14` }]}
            onPress={() => openGoalEdit("steps")}
          >
            <Text style={[st.badgeText, { color: STEPS_COLOR }]}>Мета {stepsGoal >= 1000 ? `${stepsGoal/1000}K` : stepsGoal} →</Text>
          </TouchableOpacity>
        </View>
        <BarChart
          data={stepsData}
          labels={WEEK_DAYS}
          color={STEPS_COLOR}
          maxVal={14000}
          highlightIndex={todayIdx}
          gradId="gstep"
        />
        <View style={st.chartFooter}>
          <Text style={st.chartFooterTxt}>
            Середнє: {weeklyStepsAvg.toLocaleString()}
          </Text>
          <Text style={st.chartFooterTxt}>
            Рекорд: {Math.max(...stepsData).toLocaleString()}
          </Text>
        </View>
      </View>

      {/* ── Weight Chart ── */}
      <View style={st.card}>
        <View style={st.chartHead}>
          <View>
            <Text style={st.chartTitle}>⚖️ Вага</Text>
            <Text style={st.chartSub}>
              Зараз {currentWeight} кг · Ціль {targetWeight} кг
            </Text>
          </View>
          <TouchableOpacity
            style={[st.badge, { borderColor: `${PRIMARY}44`, backgroundColor: `${PRIMARY}14` }]}
            onPress={() => openGoalEdit("weight")}
          >
            <Text style={[st.badgeText, { color: PRIMARY }]}>-{weightLost} кг →</Text>
          </TouchableOpacity>
        </View>
        <LineChart data={weightData} labels={WEEK_DAYS} color={PRIMARY} />

        {/* Progress to goal */}
        <View style={st.weightGoalRow}>
          <View style={st.weightGoalPt}>
            <Text style={st.weightGoalLbl}>Початок</Text>
            <Text style={st.weightGoalVal}>{startWeight} кг</Text>
          </View>
          <View style={{ flex: 1, paddingHorizontal: 10 }}>
            <View style={st.wgTrack}>
              <View
                style={[
                  st.wgFill,
                  { width: `${(weightPct * 100).toFixed(0)}%` },
                ]}
              />
            </View>
            <Text style={st.wgPct}>{(weightPct * 100).toFixed(0)}% до цілі</Text>
          </View>
          <View style={st.weightGoalPt}>
            <Text style={st.weightGoalLbl}>Ціль</Text>
            <Text style={[st.weightGoalVal, { color: PRIMARY }]}>
              {targetWeight} кг
            </Text>
          </View>
        </View>
      </View>

      {/* ── Sleep + Water mini charts ── */}
      <View style={st.twoCol}>
        {/* Sleep */}
        <View style={[st.card, st.halfCard]}>
          <TouchableOpacity onPress={() => openGoalEdit("sleep")} style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <Text style={st.chartTitle}>😴 Сон</Text>
            <Text style={{ color: SLEEP_COLOR, fontSize: 10, fontWeight: "700" }}>ціль {sleepGoal}год →</Text>
          </TouchableOpacity>
          <Text style={[st.bigNum, { color: SLEEP_COLOR }]}>{todaySleep}</Text>
          <Text style={st.bigUnit}>годин</Text>
          <View style={st.miniBarWrap}>
            {sleepData.map((v, i) => {
              const h = (v / 10) * 56;
              return (
                <View key={i} style={st.miniBarCol}>
                  <View
                    style={[
                      st.miniBar,
                      {
                        height: h,
                        backgroundColor:
                          i === todayIdx ? SLEEP_COLOR : `${SLEEP_COLOR}44`,
                      },
                    ]}
                  />
                  <Text
                    style={[
                      st.miniBarLbl,
                      { color: i === todayIdx ? SLEEP_COLOR : MUTED },
                    ]}
                  >
                    {WEEK_DAYS[i]}
                  </Text>
                </View>
              );
            })}
          </View>
          <Text style={st.miniAvg}>
            Середнє {(sleepData.reduce((a, b) => a + b, 0) / 7).toFixed(1)} год
          </Text>
        </View>

        {/* Water */}
        <View style={[st.card, st.halfCard]}>
          <TouchableOpacity onPress={() => openGoalEdit("water")} style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <Text style={st.chartTitle}>💧 Вода</Text>
            <Text style={{ color: WATER_COLOR, fontSize: 10, fontWeight: "700" }}>ціль {waterGoal}л →</Text>
          </TouchableOpacity>
          <Text style={[st.bigNum, { color: WATER_COLOR }]}>{todayWater}</Text>
          <Text style={st.bigUnit}>літрів</Text>
          <View style={st.miniBarWrap}>
            {waterData.map((v, i) => {
              const h = (v / 3) * 56;
              return (
                <View key={i} style={st.miniBarCol}>
                  <View
                    style={[
                      st.miniBar,
                      {
                        height: h,
                        backgroundColor:
                          i === todayIdx ? WATER_COLOR : `${WATER_COLOR}44`,
                      },
                    ]}
                  />
                  <Text
                    style={[
                      st.miniBarLbl,
                      { color: i === todayIdx ? WATER_COLOR : MUTED },
                    ]}
                  >
                    {WEEK_DAYS[i]}
                  </Text>
                </View>
              );
            })}
          </View>
          <Text style={st.miniAvg}>
            Середнє{" "}
            {(waterData.reduce((a, b) => a + b, 0) / 7).toFixed(1)} л
          </Text>
        </View>
      </View>

      {/* ── Weekly Summary ── */}
      <View style={st.card}>
        <Text style={st.chartTitle}>📊 Тижневий підсумок</Text>
        <View style={st.summGrid}>
          {[
            { icon: "🏃", label: "Тренувань", val: "5", unit: "цього тижня" },
            { icon: "⏱️", label: "Час активності", val: "4.2", unit: "год" },
            {
              icon: "🔥",
              label: "Спалено",
              val: "13 950",
              unit: "ккал за тиждень",
            },
            { icon: "📈", label: "Активних днів", val: "5/7", unit: "днів" },
          ].map((it, i) => (
            <View key={i} style={st.summCard}>
              <Text style={st.summIcon}>{it.icon}</Text>
              <Text style={st.summVal}>{it.val}</Text>
              <Text style={st.summLabel}>{it.label}</Text>
              <Text style={st.summUnit}>{it.unit}</Text>
            </View>
          ))}
        </View>
      </View>

      {/* ── Recent Workouts ── */}
      <View style={st.card}>
        <Text style={[st.chartTitle, { marginBottom: 12 }]}>
          💪 Останні тренування
        </Text>
        {[
          {
            type: "Силове тренування",
            date: "Сьогодні",
            dur: "55 хв",
            cal: 420,
            icon: "🏋️",
            color: MOVE_COLOR,
          },
          {
            type: "Кардіо + HIIT",
            date: "Вчора",
            dur: "40 хв",
            cal: 380,
            icon: "🔥",
            color: STEPS_COLOR,
          },
          {
            type: "Йога",
            date: "8 бер",
            dur: "60 хв",
            cal: 180,
            icon: "🧘",
            color: SLEEP_COLOR,
          },
          {
            type: "Біг 5 км",
            date: "7 бер",
            dur: "35 хв",
            cal: 290,
            icon: "🏃",
            color: EXERCISE_COLOR,
          },
        ].map((w, i) => (
          <View
            key={i}
            style={[st.workoutRow, i === 3 && { borderBottomWidth: 0 }]}
          >
            <View
              style={[
                st.workoutIcon,
                { backgroundColor: `${w.color}18`, borderColor: `${w.color}33` },
              ]}
            >
              <Text style={{ fontSize: 20 }}>{w.icon}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={st.workoutName}>{w.type}</Text>
              <Text style={st.workoutMeta}>
                {w.date} · {w.dur}
              </Text>
            </View>
            <View style={st.workoutCalWrap}>
              <Text style={[st.workoutCal, { color: w.color }]}>{w.cal}</Text>
              <Text style={st.workoutCalUnit}>ккал</Text>
            </View>
          </View>
        ))}
      </View>

      {/* ── Rest Timer ── */}
      <View style={st.card}>
        <Text style={[st.chartTitle, { marginBottom: 14 }]}>⏱️ Таймер відпочинку</Text>

        {/* Preset buttons */}
        <View style={{ flexDirection: "row", gap: 8, marginBottom: 16 }}>
          {REST_PRESETS.map((p) => {
            const active = timerSecs === p.secs && !timerRunning;
            return (
              <TouchableOpacity
                key={p.secs}
                onPress={() => selectTimerPreset(p.secs)}
                style={{
                  flex: 1,
                  paddingVertical: 8,
                  borderRadius: 10,
                  backgroundColor: timerSecs === p.secs ? PRIMARY + "22" : "#1a1a1a",
                  borderWidth: 1,
                  borderColor: timerSecs === p.secs ? PRIMARY : BORDER,
                  alignItems: "center",
                }}
              >
                <Text style={{ color: timerSecs === p.secs ? PRIMARY : MUTED, fontSize: 12, fontWeight: "700" }}>
                  {p.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Countdown ring + number */}
        <View style={{ alignItems: "center", marginBottom: 16 }}>
          <View style={{ position: "relative", alignItems: "center", justifyContent: "center", width: 120, height: 120 }}>
            <Svg width={120} height={120} style={{ transform: [{ rotate: "-90deg" }] }}>
              <Circle cx={60} cy={60} r={50} strokeWidth={8} stroke={PRIMARY + "18"} fill="none" />
              <Circle
                cx={60} cy={60} r={50}
                strokeWidth={8}
                stroke={timerLeft === 0 ? "#ef4444" : PRIMARY}
                fill="none"
                strokeDasharray={`${2 * Math.PI * 50} ${2 * Math.PI * 50}`}
                strokeDashoffset={2 * Math.PI * 50 * (1 - timerLeft / timerSecs)}
                strokeLinecap="round"
              />
            </Svg>
            <View style={{ position: "absolute", alignItems: "center" }}>
              <Text style={{ color: timerLeft === 0 ? "#ef4444" : WHITE, fontSize: 32, fontWeight: "900" }}>
                {timerLeft >= 60
                  ? `${Math.floor(timerLeft / 60)}:${String(timerLeft % 60).padStart(2, "0")}`
                  : String(timerLeft)}
              </Text>
              {timerLeft === 0 && (
                <Text style={{ color: "#ef4444", fontSize: 10, fontWeight: "700" }}>ГОТОВО!</Text>
              )}
            </View>
          </View>
        </View>

        {/* Controls */}
        <View style={{ flexDirection: "row", gap: 10 }}>
          <TouchableOpacity
            onPress={() => timerRunning ? stopTimer() : startTimer(timerLeft > 0 ? timerLeft : timerSecs)}
            style={{
              flex: 1, paddingVertical: 14, borderRadius: 12,
              backgroundColor: timerRunning ? "#ef444422" : PRIMARY,
              borderWidth: 1,
              borderColor: timerRunning ? "#ef4444" : PRIMARY,
              alignItems: "center",
            }}
          >
            <Text style={{ color: timerRunning ? "#ef4444" : DARK, fontWeight: "800", fontSize: 15 }}>
              {timerRunning ? "⏸ Стоп" : timerLeft < timerSecs && timerLeft > 0 ? "▶ Продовжити" : "▶ Старт"}
            </Text>
          </TouchableOpacity>
          {(!timerRunning && timerLeft < timerSecs) && (
            <TouchableOpacity
              onPress={() => selectTimerPreset(timerSecs)}
              style={{ paddingHorizontal: 16, paddingVertical: 14, borderRadius: 12, backgroundColor: "#1a1a1a", borderWidth: 1, borderColor: BORDER, alignItems: "center" }}
            >
              <Text style={{ color: MUTED, fontSize: 14 }}>↺</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* ── Achievements ── */}
      <View style={st.card}>
        <Text style={[st.chartTitle, { marginBottom: 12 }]}>
          🏆 Досягнення
        </Text>
        <View style={st.achieveGrid}>
          {[
            { icon: "🔥", label: "10 днів поспіль", locked: false },
            { icon: "💯", label: "100 тренувань", locked: false },
            { icon: "⭐", label: "Перший місяць", locked: false },
            { icon: "🏅", label: "50 км бігу", locked: true },
            { icon: "🥇", label: "Рекорд кроків", locked: true },
            { icon: "💎", label: "Рік у фітнесі", locked: true },
          ].map((a, i) => (
            <View
              key={i}
              style={[
                st.achieveCard,
                a.locked && { opacity: 0.35 },
              ]}
            >
              <Text style={st.achieveIcon}>{a.icon}</Text>
              <Text style={st.achieveLabel}>{a.label}</Text>
              {a.locked && (
                <Text style={st.achieveLock}>🔒</Text>
              )}
            </View>
          ))}
        </View>
      </View>
      </ScrollView>
    </SafeAreaView>
  );
}

// ── Styles ────────────────────────────────────────────────
const st = StyleSheet.create({
  screen: { flex: 1, backgroundColor: DARK },

  header: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 16,
    marginBottom: 4,
  },
  headerDate: {
    color: MUTED,
    fontSize: 12,
    fontWeight: "500",
    textTransform: "capitalize",
  },
  headerTitle: { color: WHITE, fontSize: 26, fontWeight: "900", marginTop: 4 },

  card: {
    backgroundColor: CARD,
    borderRadius: 18,
    padding: 16,
    marginHorizontal: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: BORDER,
  },

  // Goals grid
  goalsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  goalTile: {
    width: (width - 72) / 2,
    backgroundColor: "#0d0d0d",
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
  },
  goalTileTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 6,
  },
  editBadge: {
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderWidth: 1,
  },
  goalTileVal: { fontSize: 22, fontWeight: "900" },
  goalTileUnit: { color: MUTED, fontSize: 10, marginBottom: 2 },
  goalTileLabel: { color: WHITE, fontSize: 11, fontWeight: "600", marginBottom: 6 },
  goalTileTrack: {
    height: 4,
    backgroundColor: "rgba(255,255,255,0.08)",
    borderRadius: 2,
    overflow: "hidden",
    marginBottom: 4,
  },
  goalTileFill: { height: 4, borderRadius: 2 },
  goalTilePct: { fontSize: 9, fontWeight: "600" },

  // Rings
  ringsCard: { padding: 20 },
  ringsLayout: { flexDirection: "row", alignItems: "center", gap: 16 },
  ringsInfo: { flex: 1, gap: 12 },
  ringRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  ringDot: { width: 10, height: 10, borderRadius: 5, flexShrink: 0 },
  ringLabel: { color: MUTED, fontSize: 10, marginBottom: 3 },
  ringBarTrack: {
    height: 5,
    backgroundColor: "rgba(255,255,255,0.08)",
    borderRadius: 3,
    overflow: "hidden",
  },
  ringBarFill: { height: 5, borderRadius: 3 },
  ringVal: { fontSize: 14, fontWeight: "800", flexShrink: 0 },
  ringGoal: { fontSize: 10, color: MUTED, fontWeight: "400" },

  // Quick grid
  quickGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    paddingHorizontal: 16,
    gap: 8,
    marginBottom: 12,
  },
  quickCard: {
    width: (width - 56) / 2,
    backgroundColor: CARD,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: BORDER,
  },
  quickCardTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  quickIcon: { fontSize: 22 },
  quickVal: { fontSize: 18, fontWeight: "800" },
  quickLabel: { color: WHITE, fontSize: 12, fontWeight: "600", marginTop: 2 },
  quickSub: { color: MUTED, fontSize: 10 },

  // Period
  periodRow: {
    flexDirection: "row",
    marginHorizontal: 16,
    marginBottom: 12,
    backgroundColor: "#111",
    borderRadius: 12,
    padding: 4,
    borderWidth: 1,
    borderColor: BORDER,
  },
  periodBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 9,
    alignItems: "center",
  },
  periodBtnActive: { backgroundColor: PRIMARY },
  periodText: { color: MUTED, fontSize: 13, fontWeight: "600" },
  periodTextActive: { color: DARK, fontWeight: "700" },

  // Chart
  chartHead: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 14,
  },
  chartTitle: { color: WHITE, fontSize: 16, fontWeight: "700" },
  chartSub: { color: MUTED, fontSize: 11, marginTop: 3 },
  badge: {
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderWidth: 1,
  },
  badgeText: { fontSize: 11, fontWeight: "700" },
  chartFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: BORDER,
  },
  chartFooterTxt: { color: MUTED, fontSize: 11 },

  // Weight goal bar
  weightGoalRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: BORDER,
  },
  weightGoalPt: { alignItems: "center" },
  weightGoalLbl: { color: MUTED, fontSize: 10 },
  weightGoalVal: { color: WHITE, fontSize: 13, fontWeight: "700" },
  wgTrack: {
    height: 6,
    backgroundColor: "rgba(255,255,255,0.08)",
    borderRadius: 3,
    overflow: "hidden",
  },
  wgFill: { height: 6, backgroundColor: PRIMARY, borderRadius: 3 },
  wgPct: {
    color: MUTED,
    fontSize: 9,
    textAlign: "center",
    marginTop: 4,
  },

  // Two-col layout
  twoCol: {
    flexDirection: "row",
    paddingHorizontal: 16,
    gap: 8,
    marginBottom: 4,
  },
  halfCard: {
    flex: 1,
    marginHorizontal: 0,
    marginBottom: 12,
    padding: 14,
  },
  bigNum: { fontSize: 28, fontWeight: "900", marginTop: 4 },
  bigUnit: { color: MUTED, fontSize: 12, marginBottom: 10 },
  miniBarWrap: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 3,
    height: 64,
  },
  miniBarCol: { flex: 1, alignItems: "center", justifyContent: "flex-end" },
  miniBar: { width: "100%", borderRadius: 3, minHeight: 4 },
  miniBarLbl: { fontSize: 8, marginTop: 3 },
  miniAvg: { color: MUTED, fontSize: 10, marginTop: 6 },

  // Summary
  summGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 12,
  },
  summCard: {
    width: (width - 72 - 8) / 2,
    backgroundColor: "#0d0d0d",
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: BORDER,
  },
  summIcon: { fontSize: 22, marginBottom: 6 },
  summVal: { color: WHITE, fontSize: 22, fontWeight: "800" },
  summLabel: { color: WHITE, fontSize: 12, fontWeight: "600", marginTop: 2 },
  summUnit: { color: MUTED, fontSize: 10 },

  // Workouts
  workoutRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: BORDER,
  },
  workoutIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
  },
  workoutName: { color: WHITE, fontSize: 14, fontWeight: "600" },
  workoutMeta: { color: MUTED, fontSize: 11, marginTop: 2 },
  workoutCalWrap: { alignItems: "flex-end" },
  workoutCal: { fontSize: 17, fontWeight: "800" },
  workoutCalUnit: { color: MUTED, fontSize: 10 },

  // Achievements
  achieveGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  achieveCard: {
    width: (width - 72 - 16) / 3,
    backgroundColor: "#0d0d0d",
    borderRadius: 12,
    padding: 10,
    alignItems: "center",
    borderWidth: 1,
    borderColor: BORDER,
    position: "relative",
  },
  achieveIcon: { fontSize: 26, marginBottom: 4 },
  achieveLabel: {
    color: WHITE,
    fontSize: 9,
    fontWeight: "600",
    textAlign: "center",
  },
  achieveLock: {
    position: "absolute",
    top: 4,
    right: 4,
    fontSize: 9,
  },
});
