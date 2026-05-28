import React, { useState, useRef, useCallback, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Modal,
  Dimensions,
  Animated,
  ActivityIndicator,
  SafeAreaView,
} from "react-native";
import axios from "axios";
import YoutubeIframe from "react-native-youtube-iframe";
import API_BASE from "../config";

const { width } = Dimensions.get("window");

const PRIMARY   = "#00ff87";
const DARK      = "#0a0a0a";
const CARD      = "#161616";
const BORDER    = "rgba(255,255,255,0.07)";
const MUTED     = "#64748b";
const WHITE     = "#f1f5f9";
const CARD2     = "#1a1a1a";

const LEVEL_COLORS = {
  beginner: "#34C759",
  intermediate: "#FF9F0A",
  advanced: "#FF3B30",
};

const getLevelColor = (level) => {
  const normalized = String(level || "").toLowerCase();
  return LEVEL_COLORS[normalized] || "#00ff87";
};

const groupPlanExercises = (exercises = []) => {
  const grouped = new Map();

  exercises.forEach((exercise) => {
    const day = exercise.day || 1;
    if (!grouped.has(day)) grouped.set(day, []);
    grouped.get(day).push(exercise);
  });

  return Array.from(grouped.entries())
    .sort(([dayA], [dayB]) => dayA - dayB)
    .map(([day, dayExercises]) => ({
      day,
      exercises: dayExercises.sort((a, b) => (a.order || 0) - (b.order || 0)),
    }));
};

// ── Дані вправ з відео техніки (YouTube) ─────────────────────
const EXERCISES = {
  // Груди
  bench_press:   { name: "Жим лежачи",         muscle: "Груди",   icon: "🏋️", youtubeId: "5NStATS0zrw", color: "#FF3B30", level: "Середній",   desc: "Класична базова вправа для розвитку грудних м'язів, передніх дельт і трицепсів." },
  pushup:        { name: "Віджимання",          muscle: "Груди",   icon: "💪", youtubeId: "UIcct-7b6oE", color: "#FF3B30", level: "Початківець", desc: "Базова вправа з власною вагою. Розвиває груди, трицепси та стабілізатори." },
  incline_press: { name: "Жим похилий",         muscle: "Груди",   icon: "🏋️", youtubeId: "98HWfiRonkE", color: "#FF3B30", level: "Середній",   desc: "Акцент на верхню частину грудних м'язів та передні дельти." },
  cable_fly:     { name: "Кросовер в блоці",    muscle: "Груди",   icon: "🔗", youtubeId: "tGXIQR89-JE", color: "#FF3B30", level: "Просунутий", desc: "Ізолююча вправа для опрацювання внутрішньої частини грудей." },
  // Спина
  pullup:        { name: "Підтягування",        muscle: "Спина",   icon: "🦾", youtubeId: "eDP_OOhMTZ4", color: "#0A84FF", level: "Середній",   desc: "Найефективніша вправа для ширини спини. Опрацьовує широкий м'яз, біцепс, задні дельти." },
  deadlift:      { name: "Станова тяга",        muscle: "Спина",   icon: "🏋️", youtubeId: "HrXR9MxcU8g", color: "#0A84FF", level: "Просунутий", desc: "Комплексна базова вправа. Задіює весь задній кінетичний ланцюг тіла." },
  row:           { name: "Тяга в нахилі",       muscle: "Спина",   icon: "🔄", youtubeId: "LyZH4UGdDTc", color: "#0A84FF", level: "Середній",   desc: "Ефективна вправа для товщини спини. Опрацьовує середню частину трапецієподібного м'яза." },
  lat_pulldown:  { name: "Тяга верхнього блоку",muscle: "Спина",   icon: "⬇️", youtubeId: "77bPLrsMwiQ", color: "#0A84FF", level: "Початківець", desc: "Альтернатива підтягуванням. Ідеальна вправа для новачків на ширину спини." },
  // Ноги
  squat:         { name: "Присідання",          muscle: "Ноги",    icon: "🦵", youtubeId: "iZTxa8NJH2g", color: "#34C759", level: "Середній",   desc: "Король вправ. Опрацьовує квадрицепс, сідниці, задню поверхню стегна та кор." },
  lunges:        { name: "Випади",              muscle: "Ноги",    icon: "🚶", youtubeId: "38xlLGfguz4", color: "#34C759", level: "Початківець", desc: "Функціональна вправа для розвитку рівноваги та сили ніг. Також чудово опрацьовує сідниці." },
  leg_press:     { name: "Жим ногами",          muscle: "Ноги",    icon: "🦿", youtubeId: "pCLf-OeSMtQ", color: "#34C759", level: "Початківець", desc: "Безпечна альтернатива присіданням зі штангою. Акцент на квадрицепс." },
  rdl:           { name: "Румунська тяга",      muscle: "Ноги",    icon: "🏋️", youtubeId: "_TchJLlBO-4", color: "#34C759", level: "Середній",   desc: "Ізолює задню поверхню стегна та сідниці. Один з кращих рухів для \"поп'яток\"." },
  // Плечі
  overhead:      { name: "Жим над головою",     muscle: "Плечі",   icon: "🙌", youtubeId: "k6tzKisR3NY", color: "#BF5AF2", level: "Середній",   desc: "Базова вправа для дельтоїдів. Також навантажує трицепс і верхні трапеції." },
  lateral_raise: { name: "Підйоми в сторони",   muscle: "Плечі",   icon: "↔️", youtubeId: "dybxZJaWxCY", color: "#BF5AF2", level: "Початківець", desc: "Ізолює середні пучки дельтоїдів. Робить плечі ширшими і більш округлими." },
  face_pull:     { name: "Тяга до обличчя",     muscle: "Плечі",   icon: "🎯", youtubeId: "cXn9j-Uah7k", color: "#BF5AF2", level: "Початківець", desc: "Відмінна вправа для задніх дельт і зовнішніх ротаторів. Важлива для здоров'я плеча." },
  // Руки
  bicep_curl:    { name: "Підйом на біцепс",    muscle: "Руки",    icon: "💪", youtubeId: "u6T8iew4vl4", color: "#FF9F0A", level: "Початківець", desc: "Класична ізолююча вправа для біцепса. Виконуй повільно з повною амплітудою." },
  tricep_dip:    { name: "Віджимання на брусах", muscle: "Руки",   icon: "🔽", youtubeId: "6kALZikXxLc", color: "#FF9F0A", level: "Середній",   desc: "Базова вправа для трицепса та нижньої частини грудей." },
  hammer_curl:   { name: "Молотковий підйом",   muscle: "Руки",    icon: "🔨", youtubeId: "d7EvBDxKne8", color: "#FF9F0A", level: "Початківець", desc: "Нейтральний хват акцентує брахіаліс і зовнішній пучок біцепса." },
  // Прес
  plank:         { name: "Планка",              muscle: "Прес",    icon: "🔲", youtubeId: "j6WVxGJZv5Y", color: "#00C7BE", level: "Початківець", desc: "Ізометрична вправа для кора. Розвиває стабільність хребта та статичну витривалість." },
  crunch:        { name: "Скручування",         muscle: "Прес",    icon: "🌀", youtubeId: "TkCoHrR6Y7Q", color: "#00C7BE", level: "Початківець", desc: "Базова вправа для прямого м'яза живота. Слідкуй за поперек та не тягни за шию." },
  leg_raise:     { name: "Підйом ніг",          muscle: "Прес",    icon: "⬆️", youtubeId: "5uB0KaoCF9w", color: "#00C7BE", level: "Середній",   desc: "Опрацьовує нижню частину преса та згиначі стегна." },
  // Кардіо
  burpee:        { name: "Берпі",               muscle: "Кардіо",  icon: "🔥", youtubeId: "McK6y7t5_XY", color: "#FF6B35", level: "Просунутий", desc: "Найефективніша кардіо-вправа. Задіює все тіло та максимально підвищує ЧСС." },
  jump_rope:     { name: "Скакалка",            muscle: "Кардіо",  icon: "🪢", youtubeId: "ZT-Q-Tl8y7I", color: "#FF6B35", level: "Початківець", desc: "Відмінне кардіо для спалювання калорій, координації та витривалості." },
};

// ── Плани тренувань ───────────────────────────────────────────
const WORKOUT_PLANS = [
  {
    id: "beginner_3day",
    title: "Старт 3×/тиждень",
    subtitle: "Для початківців",
    icon: "🌱",
    level: "Початківець",
    levelColor: "#34C759",
    duration: "45 хв",
    daysPerWeek: 3,
    goal: "Загальна форма",
    goalIcon: "🎯",
    description: "Ідеальна програма для тих, хто тільки починає. Повне тіло на кожному тренуванні, 3 дні на тиждень.",
    days: [
      {
        day: "День A",
        dayFull: "Повне тіло — A",
        exercises: [
          { key: "squat",        sets: 3, reps: "12",   rest: "90с" },
          { key: "bench_press",  sets: 3, reps: "10",   rest: "90с" },
          { key: "row",          sets: 3, reps: "12",   rest: "90с" },
          { key: "overhead",     sets: 3, reps: "10",   rest: "60с" },
          { key: "plank",        sets: 3, reps: "30с",  rest: "45с" },
        ],
      },
      {
        day: "День Б",
        dayFull: "Повне тіло — Б",
        exercises: [
          { key: "leg_press",    sets: 3, reps: "15",   rest: "90с" },
          { key: "pushup",       sets: 3, reps: "15",   rest: "60с" },
          { key: "lat_pulldown", sets: 3, reps: "12",   rest: "90с" },
          { key: "lateral_raise",sets: 3, reps: "15",   rest: "45с" },
          { key: "crunch",       sets: 3, reps: "20",   rest: "45с" },
        ],
      },
    ],
  },
  {
    id: "push_pull_legs",
    title: "Push / Pull / Legs",
    subtitle: "Класичний спліт",
    icon: "⚡",
    level: "Середній",
    levelColor: "#FF9F0A",
    duration: "60 хв",
    daysPerWeek: 6,
    goal: "Маса + Рельєф",
    goalIcon: "💪",
    description: "Найпопулярніша програма у світі. Кожна м'язова група отримує 2 тренування на тиждень з оптимальним відновленням.",
    days: [
      {
        day: "Push",
        dayFull: "Поштовх (Груди + Плечі + Трицепс)",
        exercises: [
          { key: "bench_press",  sets: 4, reps: "8",    rest: "2хв" },
          { key: "incline_press",sets: 3, reps: "10",   rest: "90с" },
          { key: "overhead",     sets: 3, reps: "10",   rest: "90с" },
          { key: "lateral_raise",sets: 4, reps: "15",   rest: "45с" },
          { key: "tricep_dip",   sets: 3, reps: "12",   rest: "60с" },
          { key: "cable_fly",    sets: 3, reps: "12",   rest: "60с" },
        ],
      },
      {
        day: "Pull",
        dayFull: "Тяга (Спина + Біцепс + Задні дельти)",
        exercises: [
          { key: "deadlift",     sets: 4, reps: "5",    rest: "3хв" },
          { key: "pullup",       sets: 4, reps: "8",    rest: "2хв" },
          { key: "row",          sets: 3, reps: "10",   rest: "90с" },
          { key: "lat_pulldown", sets: 3, reps: "12",   rest: "60с" },
          { key: "bicep_curl",   sets: 3, reps: "12",   rest: "60с" },
          { key: "face_pull",    sets: 4, reps: "15",   rest: "45с" },
        ],
      },
      {
        day: "Legs",
        dayFull: "Ноги (Квадрицепс + Сідниці + Задня пов.)",
        exercises: [
          { key: "squat",        sets: 4, reps: "8",    rest: "2хв" },
          { key: "rdl",          sets: 3, reps: "10",   rest: "90с" },
          { key: "leg_press",    sets: 3, reps: "12",   rest: "90с" },
          { key: "lunges",       sets: 3, reps: "12",   rest: "60с" },
          { key: "leg_raise",    sets: 3, reps: "15",   rest: "45с" },
          { key: "plank",        sets: 3, reps: "45с",  rest: "45с" },
        ],
      },
    ],
  },
  {
    id: "hiit_fat_loss",
    title: "HIIT Спалення жиру",
    subtitle: "Схуднення за 8 тижнів",
    icon: "🔥",
    level: "Середній",
    levelColor: "#FF3B30",
    duration: "40 хв",
    daysPerWeek: 4,
    goal: "Спалення калорій",
    goalIcon: "🔥",
    description: "Інтенсивний протокол для максимального спалення жиру. Поєднання силових вправ з кардіо-елементами.",
    days: [
      {
        day: "День 1",
        dayFull: "Ноги + Кардіо",
        exercises: [
          { key: "squat",        sets: 4, reps: "15",   rest: "45с" },
          { key: "lunges",       sets: 3, reps: "20",   rest: "30с" },
          { key: "jump_rope",    sets: 3, reps: "60с",  rest: "30с" },
          { key: "burpee",       sets: 3, reps: "10",   rest: "60с" },
          { key: "leg_raise",    sets: 3, reps: "20",   rest: "30с" },
        ],
      },
      {
        day: "День 2",
        dayFull: "Верхня частина + Кардіо",
        exercises: [
          { key: "pushup",       sets: 4, reps: "20",   rest: "45с" },
          { key: "row",          sets: 3, reps: "15",   rest: "45с" },
          { key: "overhead",     sets: 3, reps: "12",   rest: "45с" },
          { key: "burpee",       sets: 3, reps: "12",   rest: "60с" },
          { key: "plank",        sets: 3, reps: "45с",  rest: "30с" },
          { key: "jump_rope",    sets: 3, reps: "90с",  rest: "30с" },
        ],
      },
    ],
  },
  {
    id: "home_workout",
    title: "Тренування вдома",
    subtitle: "Без обладнання",
    icon: "🏠",
    level: "Початківець",
    levelColor: "#34C759",
    duration: "30 хв",
    daysPerWeek: 4,
    goal: "Підтримка форми",
    goalIcon: "✨",
    description: "Ефективна програма без будь-якого обладнання. Тільки власна вага тіла. Можна робити вдома або на вулиці.",
    days: [
      {
        day: "День A",
        dayFull: "Верх тіла (вдома)",
        exercises: [
          { key: "pushup",       sets: 4, reps: "15-20", rest: "60с" },
          { key: "tricep_dip",   sets: 3, reps: "12",    rest: "60с" },
          { key: "lateral_raise",sets: 3, reps: "15",    rest: "45с" },
          { key: "plank",        sets: 4, reps: "45с",   rest: "30с" },
          { key: "crunch",       sets: 3, reps: "25",    rest: "30с" },
        ],
      },
      {
        day: "День Б",
        dayFull: "Низ тіла (вдома)",
        exercises: [
          { key: "squat",        sets: 4, reps: "20",    rest: "60с" },
          { key: "lunges",       sets: 3, reps: "15",    rest: "60с" },
          { key: "jump_rope",    sets: 3, reps: "60с",   rest: "30с" },
          { key: "leg_raise",    sets: 3, reps: "20",    rest: "30с" },
          { key: "burpee",       sets: 3, reps: "8",     rest: "60с" },
        ],
      },
    ],
  },
];

// ── Компонент картки вправи ───────────────────────────────────
function ExerciseCard({ exerciseKey, sets, reps, rest, index, onVideoPress }) {
  const ex = EXERCISES[exerciseKey];
  if (!ex) return null;

  return (
    <View style={styles.exCard}>
      <View style={[styles.exIndex, { backgroundColor: ex.color + "22", borderColor: ex.color + "44" }]}>
        <Text style={[styles.exIndexText, { color: ex.color }]}>{index + 1}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 2 }}>
          <Text style={{ fontSize: 16 }}>{ex.icon}</Text>
          <Text style={styles.exName}>{ex.name}</Text>
          <View style={[styles.levelPill, { borderColor: ex.color + "55", backgroundColor: ex.color + "15" }]}>
            <Text style={[styles.levelPillText, { color: ex.color }]}>{ex.level}</Text>
          </View>
        </View>
        <Text style={styles.exMuscle}>{ex.muscle}</Text>
        <View style={styles.exStats}>
          <View style={styles.exStat}>
            <Text style={styles.exStatVal}>{sets}</Text>
            <Text style={styles.exStatLabel}>підходи</Text>
          </View>
          <View style={styles.exStatDiv} />
          <View style={styles.exStat}>
            <Text style={styles.exStatVal}>{reps}</Text>
            <Text style={styles.exStatLabel}>повтори</Text>
          </View>
          <View style={styles.exStatDiv} />
          <View style={styles.exStat}>
            <Text style={styles.exStatVal}>{rest}</Text>
            <Text style={styles.exStatLabel}>відпочинок</Text>
          </View>
        </View>
      </View>
      <TouchableOpacity
        style={[styles.videoBtn, { borderColor: ex.color + "66", backgroundColor: ex.color + "15" }]}
        onPress={() => onVideoPress(ex)}
      >
        <Text style={{ fontSize: 18 }}>▶</Text>
        <Text style={[styles.videoBtnText, { color: ex.color }]}>Відео{"\n"}техніки</Text>
      </TouchableOpacity>
    </View>
  );
}

// ── Модалка з вбудованим відео ───────────────────────────────
function VideoModal({ exercise, onClose }) {
  const [playing, setPlaying] = useState(false);
  const [ready,   setReady]   = useState(false);

  const onStateChange = useCallback((state) => {
    if (state === "ended") setPlaying(false);
  }, []);

  if (!exercise) return null;

  const videoW = width - 40;
  const videoH = Math.round(videoW * 9 / 16);

  return (
    <Modal
      visible
      transparent
      animationType="slide"
      onRequestClose={() => { setPlaying(false); onClose(); }}
      onShow={() => { setReady(false); setPlaying(false); }}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modal}>
          {/* Handle */}
          <View style={styles.modalHandle} />

          {/* Header */}
          <View style={styles.modalHeader}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10, flex: 1 }}>
              <Text style={{ fontSize: 26 }}>{exercise.icon}</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.modalTitle}>{exercise.name}</Text>
                <Text style={styles.modalSubtitle}>{exercise.muscle} · {exercise.level}</Text>
              </View>
            </View>
            <TouchableOpacity onPress={() => { setPlaying(false); onClose(); }} style={styles.closeBtn}>
              <Text style={styles.closeBtnText}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            {/* ── Вбудований YouTube плеєр ── */}
            <View style={[styles.playerWrapper, { height: videoH }]}>
              {!ready && (
                <View style={styles.playerLoader}>
                  <View style={[styles.playCircle, { backgroundColor: exercise.color }]}>
                    <Text style={styles.playIcon}>▶</Text>
                  </View>
                  <Text style={{ color: MUTED, fontSize: 12, marginTop: 12 }}>Завантаження відео...</Text>
                </View>
              )}
              <YoutubeIframe
                height={videoH}
                width={videoW}
                videoId={exercise.youtubeId}
                play={playing}
                onChangeState={onStateChange}
                onReady={() => { setReady(true); setPlaying(true); }}
                webViewProps={{
                  allowsInlineMediaPlayback: true,
                  mediaPlaybackRequiresUserAction: false,
                  allowsFullscreenVideo: true,
                }}
                initialPlayerParams={{
                  controls: true,
                  modestbranding: true,
                  rel: false,
                }}
              />
            </View>

            {/* Play / Pause кнопки */}
            <View style={{ flexDirection: "row", gap: 10, marginTop: 12, marginBottom: 14 }}>
              <TouchableOpacity
                style={[styles.playPauseBtn, { backgroundColor: exercise.color }]}
                onPress={() => setPlaying((p) => !p)}
              >
                <Text style={{ color: DARK, fontSize: 15, fontWeight: "800" }}>
                  {playing ? "⏸  Пауза" : "▶  Відтворити"}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.restartBtn}
                onPress={() => { setPlaying(false); setTimeout(() => setPlaying(true), 300); }}
              >
                <Text style={{ color: MUTED, fontSize: 14 }}>↺ Спочатку</Text>
              </TouchableOpacity>
            </View>

            {/* Опис */}
            <View style={styles.descBox}>
              <Text style={styles.descText}>{exercise.desc}</Text>
            </View>

            {/* Поради */}
            <View style={styles.tipsBox}>
              <Text style={styles.tipsTitle}>⚡ Ключові моменти</Text>
              {getTips(exercise.key).map((tip, i) => (
                <View key={i} style={styles.tipRow}>
                  <View style={[styles.tipDot, { backgroundColor: exercise.color }]} />
                  <Text style={styles.tipText}>{tip}</Text>
                </View>
              ))}
            </View>

            <View style={{ height: 16 }} />
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

// Поради для кожної вправи
function getTips(key) {
  const tips = {
    bench_press:   ["Лопатки зведені й притиснуті до лавки", "Ноги повністю стоять на підлозі", "Опускай штангу до нижньої частини грудей", "Не відривай поперек від лавки"],
    pushup:        ["Тіло пряме, як дошка, від голови до п'ят", "Лікті під кутом 45° до тулуба", "Повна амплітуда — груди торкаються підлоги", "Видих на підйомі, вдих на спуску"],
    incline_press: ["Кут лавки 30-45°", "Тримай зап'ястя над ліктями", "Не вивертай ліктями назовні", "Контролюй негативну фазу"],
    cable_fly:     ["Невеликий нахил вперед", "Не розпрямляй руки повністю", "Уяви, що обіймаєш велике дерево", "Відчувай розтяжку в нижній точці"],
    pullup:        ["Починай рух лопатками, а не руками", "Підборіддя над перекладиною", "Повністю розпрямляй руки внизу", "Не гойдайся — тримай корпус стабільним"],
    deadlift:      ["Спина пряма, поперек у нейтральному положенні", "Штанга торкається гомілок весь рух", "Натискай ногами на підлогу, не тягни руками", "Замок хватом для безпеки"],
    row:           ["Спина паралельна підлозі або під невеликим кутом", "Тягни лікоть вздовж тіла назад", "В кінці руху зводь лопатки разом", "Не округлюй спину"],
    lat_pulldown:  ["Трохи відхиляйся назад", "Тягни до верхньої частини грудей", "Повільно повертай у вихідне положення", "Не використовуй поштовх спиною"],
    squat:         ["Коліна над носками", "Спина пряма, грудна клітка розкрита", "Сідай, як на уявний стілець", "П'яти не відривати від підлоги"],
    lunges:        ["Крок достатньо широкий — коліно не за носком", "Корпус вертикально, не нахиляйся", "Заднє коліно майже торкається підлоги", "Рівномірний розподіл ваги"],
    leg_press:     ["Ноги на ширині плечей або ширше", "Не замикай коліна нагорі", "Коліна в напрямку носків", "Не відривай поперек від сидіння"],
    rdl:           ["М'яке згинання колін, не жорстке", "Штанга ковзає по ногах вниз", "Відчуй розтяжку в задній поверхні стегна", "Зупиняйся коли відчуваєш натяг, не нижче"],
    overhead:      ["Спина пряма, кор напружений", "Не прогинай поперек", "Повна амплітуда — руки повністю прямі вгорі", "Видих на підйомі"],
    lateral_raise: ["Невеликий нахил вперед", "Піднімай до рівня плечей, не вище", "Уяви, що виливаєш воду з кухлів", "Контролюй опускання"],
    face_pull:     ["Трос на рівні очей або вище", "Тягни до чола, лікті вище плечей", "Розводь руки в фінальній точці", "Важлива вправа для здоров'я ротаторних манжет"],
    bicep_curl:    ["Лікті притиснуті до тулуба", "Повна амплітуда — повне розгинання внизу", "Пронація у вихідному положенні для кращого скорочення", "Не гойдай корпусом"],
    tricep_dip:    ["Нахил тулуба вперед акцентує груди", "Вертикальний корпус акцентує трицепс", "Не опускайся нижче паралелі ліктів", "Тримай плечі подалі від вух"],
    hammer_curl:   ["Нейтральний хват (долоні всередину)", "Повільна негативна фаза — 2-3 секунди", "Лікті зафіксовані", "Можна виконувати поперемінно"],
    plank:         ["Тіло пряме від голови до п'ят", "Не підіймай сідниці вгору", "Напружуй кор і сідниці", "Дихай рівномірно"],
    crunch:        ["Не тягни за шию руками", "Фокусуйся на скороченні преса", "Поперек притиснутий до підлоги", "Невелика амплітуда — якість важливіша за кількість"],
    leg_raise:     ["Поперек притиснутий до лавки/підлоги", "Контролюй опускання ніг", "Ноги злегка зігнуті в колінах", "Можна підняти таз у верхній точці для більшого навантаження"],
    burpee:        ["Починай з правильного положення планки", "Стрибок з підйомом рук над головою", "Помірний темп — якість важливіша за швидкість", "Можна спростити прибравши стрибок"],
    jump_rope:     ["Стрибай на носках, не на повній стопі", "Зап'ястя обертають мотузку, а не плечі", "Невисокий стрибок — 2-3 см від підлоги", "Погляд прямо перед собою"],
  };
  return tips[key] || ["Слідкуй за правильною технікою", "Контролюй рух в обох напрямках", "Дихай рівномірно", "Збільшуй навантаження поступово"];
}

// ── Головний екран WorkoutPlan ────────────────────────────────
export default function WorkoutPlanScreen({ token, apiBase }) {
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [selectedTrainerPlan, setSelectedTrainerPlan] = useState(null);
  const [selectedDay, setSelectedDay] = useState(0);
  const [videoExercise, setVideoExercise] = useState(null);
  const [trainerPlans, setTrainerPlans] = useState([]);
  const [plansLoading, setPlansLoading] = useState(true);
  const [plansError, setPlansError] = useState(null);
  const [tab, setTab] = useState("built-in"); // "built-in" or "trainer"

  useEffect(() => {
    const loadTrainerPlans = async () => {
      try {
        if (!token || !apiBase) {
          setTrainerPlans([]);
          setPlansLoading(false);
          return;
        }

        const response = await axios.get(`${apiBase}/api/trainer/plans/me`, {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          timeout: 30000,
        });

        if (Array.isArray(response.data)) {
          setTrainerPlans(response.data);
        } else if (response.data?.data && Array.isArray(response.data.data)) {
          setTrainerPlans(response.data.data);
        } else {
          setTrainerPlans([]);
        }
      } catch (error) {
        console.error("[WorkoutPlan] Failed to load trainer plans:", error);
        setPlansError("Не вдалося завантажити плани тренера");
      } finally {
        setPlansLoading(false);
      }
    };

    loadTrainerPlans();
  }, [token, apiBase]);

  const openVideo = (ex) => setVideoExercise(ex);
  const closeVideo = () => setVideoExercise(null);

  const selectedTrainerPlanDays = selectedTrainerPlan
    ? groupPlanExercises(selectedTrainerPlan.exercises)
    : [];

  const getTrainerPlanMeta = (plan) => {
    const groupedDays = groupPlanExercises(plan.exercises || []);
    return {
      daysPerWeek: groupedDays.length,
      exerciseCount: (plan.exercises || []).length,
      color: getLevelColor(plan.level),
    };
  };

  const renderTrainerPlan = (plan) => {
    const meta = getTrainerPlanMeta(plan);

    return (
      <TouchableOpacity
        key={plan.id}
        style={styles.planCard}
        onPress={() => setSelectedTrainerPlan(plan)}
        activeOpacity={0.85}
      >
        <View style={[styles.planAccent, { backgroundColor: meta.color }]} />
        <View style={{ padding: 16 }}>
          <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 12 }}>
            <View style={[styles.planIconBox, { backgroundColor: meta.color + "22" }]}>
              <Text style={{ fontSize: 28 }}>🧑‍🏫</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.planTitle}>{plan.name}</Text>
              <Text style={styles.planSub}>
                {plan.trainer?.name || "Ваш тренер"} · {plan.isActive ? "Активний" : "Неактивний"}
              </Text>
            </View>
            <View style={[styles.levelBadge, { backgroundColor: meta.color + "22", borderColor: meta.color + "55" }]}>
              <Text style={[styles.levelBadgeText, { color: meta.color }]}>{plan.level}</Text>
            </View>
          </View>

          <Text style={styles.planDesc} numberOfLines={2}>{plan.description || "Персональний план від тренера"}</Text>

          <View style={styles.planMeta}>
            <View style={styles.planMetaItem}>
              <Text style={{ fontSize: 14 }}>⏱</Text>
              <Text style={styles.planMetaText}>{plan.durationWeeks} тиж</Text>
            </View>
            <View style={styles.planMetaItem}>
              <Text style={{ fontSize: 14 }}>📅</Text>
              <Text style={styles.planMetaText}>{meta.daysPerWeek} дн/тиж</Text>
            </View>
            <View style={styles.planMetaItem}>
              <Text style={{ fontSize: 14 }}>💪</Text>
              <Text style={styles.planMetaText}>{meta.exerciseCount} вправ</Text>
            </View>
          </View>

          <View style={styles.planDayPills}>
            {groupPlanExercises(plan.exercises || []).map((day) => (
              <View key={day.day} style={[styles.dayPill, { backgroundColor: meta.color + "18", borderColor: meta.color + "44" }]}>
                <Text style={[styles.dayPillText, { color: meta.color }]}>День {day.day}</Text>
              </View>
            ))}
          </View>
        </View>

        <View style={styles.planFooter}>
          <Text style={styles.planFooterText}>Відкрити план</Text>
          <Text style={[styles.planArrow, { color: meta.color }]}>→</Text>
        </View>
      </TouchableOpacity>
    );
  };

  const renderTrainerPlanDetail = () => {
    const plan = selectedTrainerPlan;
    const color = getLevelColor(plan.level);

    return (
      <View style={{ flex: 1, backgroundColor: DARK }}>
        <ScrollView contentContainerStyle={{ paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
          <View style={styles.detailHeader}>
            <TouchableOpacity onPress={() => setSelectedTrainerPlan(null)} style={styles.backBtn}>
              <Text style={styles.backArrow}>‹</Text>
              <Text style={styles.backText}>Плани</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.detailHero}>
            <View style={[styles.detailIconBox, { backgroundColor: color + "22" }]}>
              <Text style={{ fontSize: 36 }}>🧑‍🏫</Text>
            </View>
            <Text style={styles.detailTitle}>{plan.name}</Text>
            <Text style={styles.detailSub}>{plan.description || "Персональний план від тренера"}</Text>
            <View style={styles.detailMetaRow}>
              {[
                { icon: "⏱", val: `${plan.durationWeeks} тиж` },
                { icon: "📅", val: `${selectedTrainerPlanDays.length} дн/тиж` },
                { icon: "💪", val: `${plan.exercises?.length || 0} вправ` },
              ].map((metaItem, index) => (
                <View key={index} style={styles.detailMetaItem}>
                  <Text style={{ fontSize: 16 }}>{metaItem.icon}</Text>
                  <Text style={styles.detailMetaText}>{metaItem.val}</Text>
                </View>
              ))}
            </View>
          </View>

          <View style={{ paddingHorizontal: 16 }}>
            {selectedTrainerPlanDays.map((dayGroup) => (
              <View key={dayGroup.day} style={{ marginBottom: 18 }}>
                <View style={styles.dayTitleRow}>
                  <View style={[styles.dayAccentLine, { backgroundColor: color }]} />
                  <View>
                    <Text style={styles.dayTitle}>День {dayGroup.day}</Text>
                    <Text style={styles.daySub}>{dayGroup.exercises.length} вправ</Text>
                  </View>
                </View>

                {dayGroup.exercises.map((exercise, index) => (
                  <View key={exercise.id} style={styles.exCard}>
                    <View style={[styles.exIndex, { backgroundColor: color + "22", borderColor: color + "44" }]}>
                      <Text style={[styles.exIndexText, { color }]}>{index + 1}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.exName}>{exercise.exercise?.name || "Вправа"}</Text>
                      <Text style={styles.exMuscle}>{exercise.exercise?.muscleGroup || "Тренування"}</Text>
                      <View style={styles.exStats}>
                        <View style={styles.exStat}>
                          <Text style={styles.exStatVal}>{exercise.sets}</Text>
                          <Text style={styles.exStatLabel}>підходи</Text>
                        </View>
                        <View style={styles.exStatDiv} />
                        <View style={styles.exStat}>
                          <Text style={styles.exStatVal}>{exercise.reps}</Text>
                          <Text style={styles.exStatLabel}>повтори</Text>
                        </View>
                        <View style={styles.exStatDiv} />
                        <View style={styles.exStat}>
                          <Text style={styles.exStatVal}>{exercise.restTime ? `${exercise.restTime}с` : "-"}</Text>
                          <Text style={styles.exStatLabel}>відпочинок</Text>
                        </View>
                      </View>
                    </View>
                  </View>
                ))}
              </View>
            ))}
          </View>
        </ScrollView>
      </View>
    );
  };

  if (selectedTrainerPlan) {
    return renderTrainerPlanDetail();
  }

  // ── Список планів ──
  if (!selectedPlan) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: DARK }}>
        <View style={{ flex: 1, backgroundColor: DARK }}>
          <ScrollView
            contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
          showsVerticalScrollIndicator={false}
        >
          {/* Header */}
          <View style={{ paddingHorizontal: 16, marginBottom: 20 }}>
            <Text style={styles.pageTitle}>🏆 Плани тренувань</Text>
            <Text style={styles.pageSubtitle}>Обери програму під свою ціль</Text>
          </View>

          {/* Tabs */}
          <View style={{ flexDirection: "row", gap: 10, marginBottom: 16, marginTop: 12 }}>
            <TouchableOpacity
              onPress={() => setTab("built-in")}
              style={[
                styles.tabButton,
                tab === "built-in" && styles.tabButtonActive,
              ]}
            >
              <Text style={[styles.tabButtonText, tab === "built-in" && styles.tabButtonTextActive]}>
                📚 Вбудовані
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setTab("trainer")}
              style={[
                styles.tabButton,
                tab === "trainer" && styles.tabButtonActive,
              ]}
            >
              <Text style={[styles.tabButtonText, tab === "trainer" && styles.tabButtonTextActive]}>
                🧑‍🏫 Мого тренера
              </Text>
            </TouchableOpacity>
          </View>

          {/* Stats row */}
          <View style={styles.statsRow}>
            <View style={styles.statCard}>
              <Text style={{ fontSize: 22 }}>📋</Text>
              <Text style={styles.statVal}>{plansLoading ? "..." : (tab === "built-in" ? WORKOUT_PLANS.length : trainerPlans.length)}</Text>
              <Text style={styles.statLbl}>програми</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={{ fontSize: 22 }}>🎬</Text>
              <Text style={styles.statVal}>{Object.keys(EXERCISES).length}</Text>
              <Text style={styles.statLbl}>відео</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={{ fontSize: 22 }}>💪</Text>
              <Text style={styles.statVal}>7</Text>
              <Text style={styles.statLbl}>груп м'язів</Text>
            </View>
          </View>

          {plansError && (
            <View style={[styles.tipCard, { marginTop: 0 }]}> 
              <Text style={styles.tipCardTitle}>⚠️ {plansError}</Text>
              <Text style={styles.tipCardText}>Показуємо вбудований каталог, поки серверні плани недоступні.</Text>
            </View>
          )}

          {/* Conditional rendering based on tab */}
          {tab === "built-in" ? (
            <>
              <Text style={[styles.pageSubtitle, { marginTop: 8, marginBottom: 10 }]}>Рекомендовані програми</Text>
              {WORKOUT_PLANS.map((plan) => (
                <TouchableOpacity
                  key={plan.id}
                  style={styles.planCard}
                  onPress={() => { setSelectedPlan(plan); setSelectedDay(0); }}
                  activeOpacity={0.85}
                >
                  {/* Top accent */}
                  <View style={[styles.planAccent, { backgroundColor: plan.levelColor }]} />

                  <View style={{ padding: 16 }}>
                    <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 12 }}>
                      <View style={[styles.planIconBox, { backgroundColor: plan.levelColor + "22" }]}>
                        <Text style={{ fontSize: 28 }}>{plan.icon}</Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.planTitle}>{plan.title}</Text>
                        <Text style={styles.planSub}>{plan.subtitle}</Text>
                      </View>
                      <View style={[styles.levelBadge, { backgroundColor: plan.levelColor + "22", borderColor: plan.levelColor + "55" }]}>
                        <Text style={[styles.levelBadgeText, { color: plan.levelColor }]}>{plan.level}</Text>
                      </View>
                    </View>

                    <Text style={styles.planDesc} numberOfLines={2}>{plan.description}</Text>

                    <View style={styles.planMeta}>
                      <View style={styles.planMetaItem}>
                        <Text style={{ fontSize: 14 }}>⏱</Text>
                        <Text style={styles.planMetaText}>{plan.duration}</Text>
                      </View>
                      <View style={styles.planMetaItem}>
                        <Text style={{ fontSize: 14 }}>📅</Text>
                        <Text style={styles.planMetaText}>{plan.daysPerWeek} дн/тиж</Text>
                      </View>
                      <View style={styles.planMetaItem}>
                        <Text style={{ fontSize: 14 }}>{plan.goalIcon}</Text>
                        <Text style={styles.planMetaText}>{plan.goal}</Text>
                      </View>
                      <View style={styles.planMetaItem}>
                        <Text style={{ fontSize: 14 }}>🎬</Text>
                        <Text style={styles.planMetaText}>
                          {plan.days.reduce((sum, d) => sum + d.exercises.length, 0)} відео
                        </Text>
                      </View>
                    </View>

                    <View style={styles.planDayPills}>
                      {plan.days.map((d, i) => (
                        <View key={i} style={[styles.dayPill, { backgroundColor: plan.levelColor + "18", borderColor: plan.levelColor + "44" }]}>
                          <Text style={[styles.dayPillText, { color: plan.levelColor }]}>{d.day}</Text>
                        </View>
                      ))}
                    </View>
                  </View>
                </TouchableOpacity>
              ))}
            </>
          ) : (
            <>
              <Text style={[styles.pageSubtitle, { marginTop: 8, marginBottom: 10 }]}>Плани від тренера</Text>
              {plansLoading ? (
                <View style={{ padding: 32, alignItems: "center" }}>
                  <ActivityIndicator size="large" color={PRIMARY} />
                </View>
              ) : trainerPlans.length === 0 ? (
                <View style={{ padding: 32, alignItems: "center" }}>
                  <Text style={{ fontSize: 48, marginBottom: 12 }}>📭</Text>
                  <Text style={{ color: WHITE, fontSize: 16, fontWeight: "600" }}>Планів від тренера не знайдено</Text>
                  <Text style={{ color: MUTED, fontSize: 13, textAlign: "center", marginTop: 8 }}>
                    Ваш тренер ще не створив для вас персональних планів
                  </Text>
                </View>
              ) : (
                trainerPlans.map((plan) => renderTrainerPlan(plan))
              )}
            </>
          )}
          </ScrollView>
        </View>
      </SafeAreaView>
    );
  }

  // ── Деталі плану ──
  const plan = selectedPlan;
  const dayData = plan.days[selectedDay];

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: DARK }}>
      <View style={{ flex: 1, backgroundColor: DARK }}>
        <ScrollView
          contentContainerStyle={{ paddingBottom: 40 }}
          showsVerticalScrollIndicator={false}
        >
        {/* Back + Header */}
        <View style={styles.detailHeader}>
          <TouchableOpacity onPress={() => setSelectedPlan(null)} style={styles.backBtn}>
            <Text style={styles.backArrow}>‹</Text>
            <Text style={styles.backText}>Програми</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.detailHero}>
          <View style={[styles.detailIconBox, { backgroundColor: plan.levelColor + "22" }]}>
            <Text style={{ fontSize: 36 }}>{plan.icon}</Text>
          </View>
          <Text style={styles.detailTitle}>{plan.title}</Text>
          <Text style={styles.detailSub}>{plan.description}</Text>
          <View style={styles.detailMetaRow}>
            {[
              { icon: "⏱", val: plan.duration },
              { icon: "📅", val: `${plan.daysPerWeek} дн/тиж` },
              { icon: plan.goalIcon, val: plan.goal },
            ].map((m, i) => (
              <View key={i} style={styles.detailMetaItem}>
                <Text style={{ fontSize: 16 }}>{m.icon}</Text>
                <Text style={styles.detailMetaText}>{m.val}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Day selector */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ paddingHorizontal: 16, marginBottom: 16 }}>
          {plan.days.map((d, i) => (
            <TouchableOpacity
              key={i}
              onPress={() => setSelectedDay(i)}
              style={[
                styles.dayTab,
                selectedDay === i && { backgroundColor: plan.levelColor, borderColor: plan.levelColor },
              ]}
            >
              <Text style={[styles.dayTabText, selectedDay === i && { color: DARK }]}>{d.day}</Text>
              <Text style={[styles.dayTabSub, selectedDay === i && { color: "rgba(0,0,0,0.6)" }]}>
                {d.exercises.length} вправ
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Day title */}
        <View style={styles.dayTitleRow}>
          <View style={[styles.dayAccentLine, { backgroundColor: plan.levelColor }]} />
          <View>
            <Text style={styles.dayTitle}>{dayData.dayFull}</Text>
            <Text style={styles.daySub}>{dayData.exercises.length} вправ · відео техніки для кожної</Text>
          </View>
        </View>

        {/* Exercises */}
        <View style={{ paddingHorizontal: 16 }}>
          {dayData.exercises.map((ex, i) => (
            <ExerciseCard
              key={i}
              exerciseKey={ex.key}
              sets={ex.sets}
              reps={ex.reps}
              rest={ex.rest}
              index={i}
              onVideoPress={openVideo}
            />
          ))}
        </View>

        {/* Tip card */}
        <View style={styles.tipCard}>
          <Text style={styles.tipCardTitle}>💡 Як використовувати відео</Text>
          <Text style={styles.tipCardText}>
            Натисни кнопку <Text style={{ color: PRIMARY }}>▶ Відео техніки</Text> поруч з вправою — 
            відкриється YouTube з детальним поясненням правильної техніки виконання від кращих тренерів світу.
          </Text>
        </View>
        </ScrollView>
      </View>

      <VideoModal exercise={videoExercise} onClose={closeVideo} />
    </SafeAreaView>
  );
}

// ── Стилі ─────────────────────────────────────────────────────
const styles = StyleSheet.create({
  pageTitle:    { color: WHITE, fontSize: 26, fontWeight: "900", marginBottom: 4 },
  pageSubtitle: { color: MUTED, fontSize: 13, marginBottom: 16 },

  tabButton: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 10,
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: BORDER,
    alignItems: "center",
    justifyContent: "center",
  },
  tabButtonActive: {
    backgroundColor: PRIMARY,
    borderColor: PRIMARY,
  },
  tabButtonText: {
    color: MUTED,
    fontSize: 14,
    fontWeight: "600",
  },
  tabButtonTextActive: {
    color: DARK,
    fontWeight: "700",
  },

  statsRow:  { flexDirection: "row", gap: 10, marginBottom: 20 },
  statCard:  { flex: 1, backgroundColor: CARD, borderRadius: 12, padding: 12, alignItems: "center", gap: 3, borderWidth: 1, borderColor: BORDER },
  statVal:   { color: WHITE, fontSize: 20, fontWeight: "800" },
  statLbl:   { color: MUTED, fontSize: 10, textAlign: "center" },

  planCard: {
    backgroundColor: CARD, borderRadius: 16, marginBottom: 16,
    borderWidth: 1, borderColor: BORDER, overflow: "hidden",
  },
  planAccent:   { height: 3 },
  planIconBox:  { width: 56, height: 56, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  planTitle:    { color: WHITE, fontSize: 18, fontWeight: "800" },
  planSub:      { color: MUTED, fontSize: 12, marginTop: 2 },
  planDesc:     { color: MUTED, fontSize: 12, lineHeight: 18, marginTop: 10, marginBottom: 12 },
  planMeta:     { flexDirection: "row", flexWrap: "wrap", gap: 10, marginBottom: 12 },
  planMetaItem: { flexDirection: "row", alignItems: "center", gap: 4 },
  planMetaText: { color: MUTED, fontSize: 11, fontWeight: "600" },
  planDayPills: { flexDirection: "row", gap: 6, flexWrap: "wrap" },
  dayPill:      { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, borderWidth: 1 },
  dayPillText:  { fontSize: 11, fontWeight: "700" },
  planFooter:   { flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: 12, paddingHorizontal: 16, borderTopWidth: 1, borderTopColor: BORDER },
  planFooterText: { color: MUTED, fontSize: 12 },
  planArrow:    { fontSize: 20, fontWeight: "800" },

  levelBadge:     { borderRadius: 8, borderWidth: 1, paddingHorizontal: 8, paddingVertical: 3, alignSelf: "flex-start" },
  levelBadgeText: { fontSize: 10, fontWeight: "700" },

  // Detail
  detailHeader: { flexDirection: "row", alignItems: "center", padding: 16, paddingBottom: 0 },
  backBtn:      { flexDirection: "row", alignItems: "center", gap: 4 },
  backArrow:    { color: PRIMARY, fontSize: 22, fontWeight: "700" },
  backText:     { color: PRIMARY, fontSize: 14, fontWeight: "700" },
  detailHero:   { padding: 20, alignItems: "center", paddingTop: 12 },
  detailIconBox:{ width: 72, height: 72, borderRadius: 20, alignItems: "center", justifyContent: "center", marginBottom: 12 },
  detailTitle:  { color: WHITE, fontSize: 22, fontWeight: "900", textAlign: "center", marginBottom: 8 },
  detailSub:    { color: MUTED, fontSize: 13, lineHeight: 20, textAlign: "center", marginBottom: 16 },
  detailMetaRow:{ flexDirection: "row", gap: 16 },
  detailMetaItem:{ alignItems: "center", gap: 4 },
  detailMetaText:{ color: MUTED, fontSize: 11, fontWeight: "600" },

  dayTab: {
    marginRight: 10, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 12,
    backgroundColor: CARD, borderWidth: 1, borderColor: BORDER, minWidth: 80, alignItems: "center",
  },
  dayTabText: { color: WHITE, fontWeight: "700", fontSize: 14 },
  dayTabSub:  { color: MUTED, fontSize: 10, marginTop: 2 },

  dayTitleRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 16, marginBottom: 14 },
  dayAccentLine: { width: 3, height: 36, borderRadius: 2 },
  dayTitle:    { color: WHITE, fontSize: 16, fontWeight: "800" },
  daySub:      { color: MUTED, fontSize: 11, marginTop: 2 },

  // Exercise card
  exCard: {
    backgroundColor: CARD2, borderRadius: 14, padding: 14, marginBottom: 10,
    flexDirection: "row", alignItems: "center", gap: 12,
    borderWidth: 1, borderColor: BORDER,
  },
  exIndex:     { width: 32, height: 32, borderRadius: 10, borderWidth: 1, alignItems: "center", justifyContent: "center", flexShrink: 0 },
  exIndexText: { fontSize: 13, fontWeight: "800" },
  exName:      { color: WHITE, fontSize: 14, fontWeight: "700", flex: 1 },
  exMuscle:    { color: MUTED, fontSize: 11, marginBottom: 8 },
  exStats:     { flexDirection: "row", alignItems: "center", gap: 6 },
  exStat:      { alignItems: "center" },
  exStatVal:   { color: WHITE, fontSize: 14, fontWeight: "800" },
  exStatLabel: { color: MUTED, fontSize: 9, marginTop: 1 },
  exStatDiv:   { width: 1, height: 20, backgroundColor: BORDER },
  levelPill:   { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6, borderWidth: 1 },
  levelPillText:{ fontSize: 9, fontWeight: "700" },

  videoBtn:    { alignItems: "center", justifyContent: "center", gap: 4, paddingHorizontal: 10, paddingVertical: 8, borderRadius: 10, borderWidth: 1, flexShrink: 0 },
  videoBtnText:{ fontSize: 9, fontWeight: "700", textAlign: "center" },

  tipCard: {
    margin: 16, marginTop: 8, backgroundColor: "rgba(0,255,135,0.05)",
    borderRadius: 14, padding: 16, borderWidth: 1, borderColor: "rgba(0,255,135,0.15)",
  },
  tipCardTitle: { color: PRIMARY, fontSize: 13, fontWeight: "700", marginBottom: 6 },
  tipCardText:  { color: MUTED, fontSize: 12, lineHeight: 18 },

  // Video modal
  modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.8)", justifyContent: "flex-end" },
  modal:        { backgroundColor: "#141414", borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, paddingBottom: 36, maxHeight: "90%", borderTopWidth: 1, borderColor: BORDER },
  modalHandle:  { width: 36, height: 4, backgroundColor: "#333", borderRadius: 2, alignSelf: "center", marginBottom: 16 },
  modalHeader:  { flexDirection: "row", alignItems: "center", marginBottom: 16 },
  modalTitle:   { color: WHITE, fontSize: 18, fontWeight: "800" },
  modalSubtitle:{ color: MUTED, fontSize: 12, marginTop: 2 },
  closeBtn:     { width: 32, height: 32, borderRadius: 10, backgroundColor: "#222", alignItems: "center", justifyContent: "center" },
  closeBtnText: { color: MUTED, fontSize: 16 },

  // Video player
  playerWrapper: {
    borderRadius: 14,
    overflow: "hidden",
    backgroundColor: "#000",
    marginBottom: 0,
  },
  playerLoader: {
    position: "absolute", top: 0, left: 0, right: 0, bottom: 0,
    alignItems: "center", justifyContent: "center",
    backgroundColor: "#0d0d0d",
    zIndex: 1,
  },
  playPauseBtn: {
    flex: 1, paddingVertical: 13, borderRadius: 12,
    alignItems: "center", justifyContent: "center",
  },
  restartBtn: {
    paddingHorizontal: 16, paddingVertical: 13, borderRadius: 12,
    backgroundColor: CARD2, borderWidth: 1, borderColor: BORDER,
    alignItems: "center", justifyContent: "center",
  },

  descBox:  { backgroundColor: "#0d0d0d", borderRadius: 12, padding: 12, marginBottom: 12, borderWidth: 1, borderColor: BORDER },
  descText: { color: MUTED, fontSize: 13, lineHeight: 20 },

  tipsBox:   { marginBottom: 16 },
  tipsTitle: { color: WHITE, fontSize: 14, fontWeight: "700", marginBottom: 10 },
  tipRow:    { flexDirection: "row", alignItems: "flex-start", gap: 8, marginBottom: 6 },
  tipDot:    { width: 6, height: 6, borderRadius: 3, marginTop: 6, flexShrink: 0 },
  tipText:   { color: MUTED, fontSize: 13, lineHeight: 20, flex: 1 },

  openYtBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, padding: 15, borderRadius: 14 },
  openYtText:{ color: DARK, fontSize: 15, fontWeight: "800" },
});
