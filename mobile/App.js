import React, { useState, useRef, useEffect, createContext, useContext } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  StatusBar,
  Dimensions,
  Platform,
  RefreshControl,
  ActivityIndicator,
  Alert,
  Modal,
  AppRegistry,
  KeyboardAvoidingView,
  Linking,
  Switch,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import axios from "axios";
import * as ImagePicker from "expo-image-picker";
import * as LocalAuthentication from "expo-local-authentication";
import * as Notifications from "expo-notifications";
import * as Calendar from "expo-calendar";
import NFCCheckInScreen from "./screens/NFCCheckInScreen";
import FitnessScreen from "./screens/FitnessScreen";
import WorkoutPlanScreen from "./screens/WorkoutPlanScreen";
import NutritionScannerScreen from "./screens/NutritionScannerScreen";
import ProgressScreen from "./screens/ProgressScreen";
import TrainerScreen from "./screens/TrainerScreen";
import ClassesBookingsScreen from "./screens/ClassesBookingsScreen";
import TrainerPlanModal from "./screens/TrainerPlanModal";
import SessionAttendanceModal from "./screens/SessionAttendanceModal";
import { getStorageItem, setStorageItem, removeStorageItem, initializeAPI } from "./config";
import { t, STRINGS } from "./i18n";
import { log, warn, error } from "./logger";

// ─── App-wide context (theme + language) ───────────────────
const AppCtx = createContext({
  isDark: true,
  lang: "uk",
  toggleTheme: () => {},
  toggleLang: () => {},
});
const useApp = () => useContext(AppCtx);

// Configure notifications handler
if (Platform.OS !== "web") {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

const { width, height } = Dimensions.get("window");
const IS_IPHONE_14_PRO_MAX =
  Platform.OS === "ios" &&
  ((Math.round(width) === 430 && Math.round(height) === 932) ||
    (Math.round(width) === 932 && Math.round(height) === 430));
const IOS_TOP_GAP = IS_IPHONE_14_PRO_MAX ? 34 : 24;
const IOS_HOME_TOP = IS_IPHONE_14_PRO_MAX ? 16 : 8;
const IOS_HERO_TOP = IS_IPHONE_14_PRO_MAX ? 78 : 64;
const IOS_NFC_TOP = IS_IPHONE_14_PRO_MAX ? 26 : 18;
const IOS_AI_HEADER_TOP = IS_IPHONE_14_PRO_MAX ? 28 : 20;
const PRIMARY = "#00ff87";
const DARK = "#0a0a0a";
const DARKER = "#111111";
const CARD = "#161616";
const BORDER = "rgba(255,255,255,0.07)";
const MUTED = "#64748b";
const WHITE = "#f1f5f9";

// Глобальна змінна для динамічного API_BASE
let currentAPI_BASE = "http://localhost:3000";

// ─── MINI CALENDAR ─────────────────────────────────────────

const MONTHS_UA = [
  "Січень",
  "Лютий",
  "Березень",
  "Квітень",
  "Травень",
  "Червень",
  "Липень",
  "Серпень",
  "Вересень",
  "Жовтень",
  "Листопад",
  "Грудень",
];
const DAYS_UA = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Нд"];

// ─── HELPERS ───────────────────────────────────────────────

// Web-safe AsyncStorage wrapper
const SafeStorage = {
  getItem: async (key) => {
    try {
      if (Platform.OS === "web" && typeof localStorage !== "undefined") {
        return localStorage.getItem(key);
      }
      return await AsyncStorage.getItem(key);
    } catch (e) {
      warn(`Storage.getItem(${key}) failed:`, e);
      return null;
    }
  },
  setItem: async (key, value) => {
    try {
      if (Platform.OS === "web" && typeof localStorage !== "undefined") {
        localStorage.setItem(key, value);
      } else {
        await AsyncStorage.setItem(key, value || "");
      }
    } catch (e) {
      warn(`Storage.setItem(${key}) failed:`, e);
    }
  },
  removeItem: async (key) => {
    try {
      if (Platform.OS === "web" && typeof localStorage !== "undefined") {
        localStorage.removeItem(key);
      } else {
        await AsyncStorage.removeItem(key);
      }
    } catch (e) {
      warn(`Storage.removeItem(${key}) failed:`, e);
    }
  },
};

const validateEmail = (email) => {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(email);
};

const validatePassword = (password) => {
  return password.length >= 6;
};

function MiniCalendar({ selectedDate, onSelect }) {
  const now = new Date();
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth());

  // Auto-navigate calendar to selected date's month
  useEffect(() => {
    if (selectedDate) {
      const d = new Date(selectedDate);
      setViewYear(d.getFullYear());
      setViewMonth(d.getMonth());
    }
  }, [selectedDate]);

  // Minimal placeholder UI for the mini calendar.
  return null;
}

// ─── MOTIVATIONAL QUOTES ────────────────────────────────────
const MOTIVATIONAL_QUOTES = [
  { text: "Дисципліна — це міст між цілями та досягненнями.", author: "Jim Rohn" },
  { text: "Кожне тренування — крок до кращої версії себе.", author: "Elite Fitness" },
  { text: "Не зупиняйся, коли стає важко. Зупиняйся, коли закінчиш.", author: "Elite Fitness" },
  { text: "Тіло досягає того, чого прагне розум.", author: "Elite Fitness" },
  { text: "Прогрес, а не досконалість.", author: "Elite Fitness" },
  { text: "Важке сьогодні — легке завтра.", author: "Elite Fitness" },
  { text: "Твоє єдине обмеження — ти сам.", author: "Elite Fitness" },
  { text: "Сила приходить з непереможної волі, а не тільки з м'язів.", author: "Elite Fitness" },
  { text: "Один день або день перший — ти вирішуєш.", author: "Elite Fitness" },
  { text: "Успіх — сума малих зусиль, що повторюються день за днем.", author: "R. Collier" },
  { text: "Не чекай натхнення. Починай — і натхнення прийде само.", author: "Elite Fitness" },
  { text: "Кожне велике досягнення було колись неможливим.", author: "Elite Fitness" },
  { text: "Ти не застряг. Ти просто роздумуєш. Вставай.", author: "Elite Fitness" },
  { text: "Найважче — почати. Решта вже легше.", author: "Elite Fitness" },
  { text: "Вчора ти казав 'завтра'. Сьогодні — той день.", author: "Nike" },
  { text: "Або ти знаходиш шлях, або будуєш його.", author: "Elite Fitness" },
  { text: "Порівнюй себе вчорашнього з собою сьогоднішнім.", author: "Elite Fitness" },
  { text: "Великі речі ніколи не народжувались із зони комфорту.", author: "Elite Fitness" },
  { text: "Кожна крапля поту сьогодні — це посмішка завтра.", author: "Elite Fitness" },
  { text: "Терпіння + Наполегливість = Результат.", author: "Elite Fitness" },
  { text: "Роби це для майбутнього себе.", author: "Elite Fitness" },
  { text: "Немає скорочень. Є лише вперед.", author: "Elite Fitness" },
  { text: "Кожен день — це нова можливість бути кращим.", author: "Elite Fitness" },
  { text: "Рух — це життя. Нерухомість — деградація.", author: "Elite Fitness" },
  { text: "Твоє тіло чує все, що говорить твій розум.", author: "Naomi Judd" },
  { text: "Здоров'я — найцінніший ресурс, яким ти маєш.", author: "Elite Fitness" },
  { text: "Зроби своє тіло таким, яким пишаєшся.", author: "Elite Fitness" },
  { text: "Наступне тренування завжди краще за попередній диван.", author: "Elite Fitness" },
  { text: "Твоє тіло може витримати майже все. Переконай свій розум.", author: "Elite Fitness" },
  { text: "Кожен день болю зараз — роки здоров'я потім.", author: "Elite Fitness" },
];

// ─── PLAN CARD with duration selector ──────────────────────

function PlanCard({ plan, onSelect }) {
  const [duration, setDuration] = useState(1);
  const durations = [
    { months: 1, label: "1 міс" },
    { months: 6, label: "6 міс", discount: "−13%" },
    { months: 12, label: "12 міс", discount: "−21%" },
  ];
  const price = plan.prices[duration];
  const totalPrice = price * duration;

  const accentColor = plan.color;
  const isFeatured = plan.featured;

  return (
    <View style={[
      s.planCard,
      isFeatured && { borderColor: accentColor, borderWidth: 2 },
      plan.id === "vip" && { borderColor: "rgba(245,158,11,0.4)" },
    ]}>
      {plan.badge && (
        <View style={[s.planBadge, { backgroundColor: accentColor }]}>
          <Text style={s.planBadgeText}>⭐ {plan.badge}</Text>
        </View>
      )}

      {/* Title row */}
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 4 }}>
        <Text style={[s.planTitle, { color: isFeatured ? accentColor : WHITE }]}>{plan.title}</Text>
        <View style={{ alignItems: "flex-end" }}>
          <Text style={[s.planPrice, { color: accentColor }]}>{price.toLocaleString()}₴</Text>
          <Text style={{ color: MUTED, fontSize: 11 }}>/ місяць</Text>
        </View>
      </View>

      {/* Duration tabs */}
      <View style={s.durationRow}>
        {durations.map((d) => (
          <TouchableOpacity
            key={d.months}
            style={[s.durationTab, duration === d.months && { backgroundColor: accentColor, borderColor: accentColor }]}
            onPress={() => setDuration(d.months)}
          >
            <Text style={[s.durationLabel, duration === d.months && { color: plan.id === "premium" ? DARK : "#000" }]}>{d.label}</Text>
            {d.discount && (
              <Text style={[s.durationDiscount, duration === d.months && { color: plan.id === "premium" ? DARK : "#000", opacity: 0.7 }]}>{d.discount}</Text>
            )}
          </TouchableOpacity>
        ))}
      </View>

      {/* Total */}
      {duration > 1 && (
        <View style={{ backgroundColor: "rgba(255,255,255,0.03)", borderRadius: 8, padding: 8, marginBottom: 10, flexDirection: "row", justifyContent: "space-between" }}>
          <Text style={{ color: MUTED, fontSize: 12 }}>Загальна сума за {duration} міс:</Text>
          <Text style={{ color: accentColor, fontSize: 13, fontWeight: "700" }}>{totalPrice.toLocaleString()}₴</Text>
        </View>
      )}

      {/* Features */}
      <View style={{ gap: 6, marginBottom: 14 }}>
        {plan.features.map((f, j) => (
          <View key={j} style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <View style={[s.checkDot, { backgroundColor: accentColor }]} />
            <Text style={{ color: WHITE, fontSize: 13 }}>{f}</Text>
          </View>
        ))}
      </View>

      <TouchableOpacity
        style={[s.planBtn, { backgroundColor: isFeatured ? accentColor : "transparent", borderColor: accentColor }]}
        onPress={() => onSelect && onSelect(plan.id, duration, price)}
      >
        <Text style={[s.planBtnText, { color: isFeatured ? DARK : accentColor }]}>
          Обрати {plan.title} · {duration} міс
        </Text>
      </TouchableOpacity>
    </View>
  );
}

// ─── SCREENS ───────────────────────────────────────────────

function HomeScreen({ user, onBookPress, onSelectPlan }) {
  const [refreshing, setRefreshing] = useState(false);
  const scrollRef = useRef(null);
  const plansLayoutY = useRef(0);

  const _h = new Date().getHours();
  const greeting =
    _h < 5  ? { text: "Добраніч",     icon: "🌙" } :
    _h < 12 ? { text: "Доброго ранку", icon: "☀️" } :
    _h < 17 ? { text: "Добрий день",   icon: "🌤️" } :
    _h < 21 ? { text: "Добрий вечір",  icon: "🌆" } :
              { text: "Добраніч",      icon: "🌙" };

  const dayOfYear = Math.floor(
    (new Date() - new Date(new Date().getFullYear(), 0, 0)) / 86400000
  );
  const todayQuote = MOTIVATIONAL_QUOTES[dayOfYear % MOTIVATIONAL_QUOTES.length];
  const userName = user?.name?.split(" ")[0] || user?.email?.split("@")[0];

  const scrollToPlans = () => {
    scrollRef.current?.scrollTo({ y: plansLayoutY.current, animated: true });
  };

  const onRefresh = () => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 1500);
  };

  const stats = [
    { value: "5000+", label: "Клієнтів" },
    { value: "25+", label: "Тренерів" },
    { value: "50+", label: "Класів/тиж" },
    { value: "8", label: "Років" },
  ];

  const premiumFeatures = [
    {
      icon: "💪",
      title: "Тренажерна зала",
      desc: "Найновіше обладнання від топ-брендів без черг",
      included: ["basic", "premium", "vip"],
    },
    {
      icon: "🎓",
      title: "Групові заняття",
      desc: "50+ різних класів щотижня з сертифікованими тренерами",
      included: ["premium", "vip"],
      badge: "Premium",
    },
    {
      icon: "🤖",
      title: "AI-тренер + Харчування",
      desc: "Персональний AI-помічник та сканер КБЖУ 24/7",
      included: ["premium", "vip"],
      badge: "Premium",
    },
    {
      icon: "👤",
      title: "Персональний тренер",
      desc: "Індивідуальна програма та підтримка тренера",
      included: ["vip"],
      badge: "VIP",
    },
    {
      icon: "🔑",
      title: "VIP-зона",
      desc: "Окрема VIP-роздягальня та пріоритетна підтримка",
      included: ["vip"],
      badge: "VIP",
    },
  ];

  const plans = [
    {
      id: "basic",
      title: "Базовий",
      monthlyPrice: 1200,
      prices: { 1: 1200, 6: 1050, 12: 950 },
      color: "#64748b",
      features: ["Тренажерна зала", "Безлімітні відвідування", "Роздягальні та душові", "Wi-Fi"],
    },
    {
      id: "premium",
      title: "Преміум",
      monthlyPrice: 2000,
      prices: { 1: 2000, 6: 1700, 12: 1500 },
      color: PRIMARY,
      featured: true,
      badge: "Популярний",
      features: ["Все з Базового", "Групові заняття", "AI-тренер та КБЖУ сканер", "4 персон. тренування"],
    },
    {
      id: "vip",
      title: "VIP",
      monthlyPrice: 3500,
      prices: { 1: 3500, 6: 3000, 12: 2700 },
      color: "#f59e0b",
      features: ["Все з Преміум", "Басейн і SPA зона", "8 персон. тренувань", "VIP-роздягальня"],
    },
  ];

  return (
    <ScrollView
      ref={scrollRef}
      style={s.screen}
      contentContainerStyle={{ paddingTop: Platform.OS === "ios" ? IOS_HOME_TOP : 0, paddingBottom: 40 }}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={PRIMARY}
          colors={[PRIMARY]}
        />
      }
    >
      {/* ── Hero ── */}
      <View style={s.hero}>
        <View style={s.heroOverlay} />
        <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 6 }}>
          <Text style={{ fontSize: 22, marginRight: 8 }}>{greeting.icon}</Text>
          <Text style={s.heroSub}>
            {greeting.text}{userName ? `, ${userName}` : ""}!
          </Text>
        </View>
        <Text style={s.heroTitle}>ELITE{"\n"}FITNESS</Text>
        <View style={s.quoteBadge}>
          <Text style={s.quoteText}>"{todayQuote.text}"</Text>
          <Text style={s.quoteAuthor}>— {todayQuote.author}</Text>
        </View>
        <View style={s.heroButtons}>
          <TouchableOpacity style={s.btnPrimary} onPress={scrollToPlans}>
            <Text style={s.btnPrimaryText}>Переглянути тарифи ↓</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* ── Stats ── */}
      <View style={s.statsRow}>
        {stats.map((s2, i) => (
          <View key={i} style={s.statItem}>
            <Text style={s.statValue}>{s2.value}</Text>
            <Text style={s.statLabel}>{s2.label}</Text>
          </View>
        ))}
      </View>

      {/* ── Premium Features ── */}
      <View style={s.section}>
        <Text style={s.sectionSub}>Що ти отримуєш</Text>
        <Text style={s.sectionTitle}>Можливості клубу</Text>
        <View style={{ gap: 10 }}>
          {premiumFeatures.map((f, i) => (
            <View key={i} style={[s.featureRow, f.badge === "VIP" && { borderColor: "rgba(245,158,11,0.3)" }, f.badge === "Premium" && { borderColor: "rgba(0,255,135,0.3)" }]}>
              <View style={[s.featureRowIcon, { backgroundColor: f.badge === "VIP" ? "rgba(245,158,11,0.12)" : f.badge === "Premium" ? "rgba(0,255,135,0.1)" : "rgba(255,255,255,0.05)" }]}>
                <Text style={{ fontSize: 22 }}>{f.icon}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                  <Text style={s.featureRowTitle}>{f.title}</Text>
                  {f.badge && (
                    <View style={[s.featureBadge, { backgroundColor: f.badge === "VIP" ? "rgba(245,158,11,0.15)" : "rgba(0,255,135,0.1)", borderColor: f.badge === "VIP" ? "rgba(245,158,11,0.4)" : "rgba(0,255,135,0.3)" }]}>
                      <Text style={[s.featureBadgeText, { color: f.badge === "VIP" ? "#f59e0b" : PRIMARY }]}>{f.badge}</Text>
                    </View>
                  )}
                </View>
                <Text style={s.featureRowDesc}>{f.desc}</Text>
              </View>
            </View>
          ))}
        </View>
      </View>

      {/* ── Plans ── */}
      <View style={s.section} onLayout={(e) => { plansLayoutY.current = e.nativeEvent.layout.y; }}>
        <Text style={s.sectionSub}>Обери свій рівень</Text>
        <Text style={s.sectionTitle}>Абонементи</Text>
        <View style={{ gap: 14 }}>
          {plans.map((plan) => (
            <PlanCard key={plan.id} plan={plan} onSelect={onSelectPlan} />
          ))}
        </View>
      </View>
    </ScrollView>
  );
}

const SCHEDULE_DAYS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд'];
const FULL_DAYS_MAP = { 'Пн': 'Понеділок', 'Вт': 'Вівторок', 'Ср': 'Середа', 'Чт': 'Четвер', 'Пт': "П'ятниця", 'Сб': 'Субота', 'Нд': 'Неділя' };
const SCHEDULE_COLORS = ['#10b981','#ef4444','#8b5cf6','#0ea5e9','#f97316','#06b6d4','#ec4899','#eab308','#6366f1'];

function BookingsScreen({ token, embedded = false }) {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadBookings();
  }, [token]);

  const loadBookings = async () => {
    if (!token) {
      setLoading(false);
      return;
    }
    
    try {
      const response = await axios.get(`${currentAPI_BASE}/api/bookings/me`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      
      const bookingsData = response.data.bookings || [];
      
      // Маппінг даних
      const mappedBookings = bookingsData.map((b) => {
        const rawDate = typeof b.date === 'string' ? b.date.split('T')[0] : '';
        const parts = rawDate.match(/^(\d{4})-(\d{2})-(\d{2})$/);
        const date = parts
          ? new Date(Number(parts[1]), Number(parts[2]) - 1, Number(parts[3]), 12, 0, 0, 0)
          : new Date(b.date);
        const dateStr = date.toLocaleDateString('uk-UA', {
          weekday: 'short',
          day: 'numeric',
          month: 'short',
        });

        const schedule = b.class?.schedule || '';
        const classTime = String(b.class?.time || '').trim();
        const classTimeMatch = classTime.match(/^(\d{1,2}:\d{2})/);
        const scheduleTimeMatch = schedule.match(/(\d{1,2}:\d{2})/);
        const scheduleTime = classTimeMatch
          ? classTimeMatch[1]
          : (scheduleTimeMatch?.[1] || '09:00');
        
        return {
          id: b.id,
          class: b.class?.name || 'Клас',
          date: dateStr,
          time: scheduleTime,
          trainer: b.class?.instructor || 'Тренер',
          status: b.status === 'CONFIRMED' ? 'confirmed' : 'pending',
        };
      });
      
      setBookings(mappedBookings);
    } catch (error) {
      error('Error loading bookings:', error);
      setBookings([]);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadBookings();
    setRefreshing(false);
  };

  const cancelBooking = async (bookingId) => {
    try {
      await axios.delete(`${currentAPI_BASE}/api/bookings/${bookingId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      
      if (Platform.OS !== 'web') {
        Alert.alert('Успіх', 'Бронювання скасовано');
      }
      
      await loadBookings();
    } catch (error) {
      error('Error canceling booking:', error);
      const errorMsg = error.response?.data?.error || 'Помилка скасування';
      if (Platform.OS !== 'web') {
        Alert.alert('Помилка', errorMsg);
      }
    }
  };
  const body = (
    <>
      {!embedded && <Text style={s.pageTitle}>📅 Мої бронювання</Text>}
      {!embedded && <Text style={s.pageSubtitle}>Ваші заплановані заняття</Text>}
      {bookings.map((b) => (
        <View key={b.id} style={s.bookingCard}>
          <View style={s.bookingLeft}>
            <Text style={s.bookingDate}>{b.date}</Text>
            <Text style={s.bookingTime}>{b.time}</Text>
          </View>
          <View style={{ flex: 1, marginLeft: 14 }}>
            <Text style={s.bookingClass}>{b.class}</Text>
            <Text style={s.bookingTrainer}>👤 {b.trainer}</Text>
            <View
              style={[
                s.statusBadge,
                b.status === "confirmed" ? s.statusConfirmed : s.statusPending,
              ]}
            >
              <Text
                style={[
                  s.statusText,
                  { color: b.status === "confirmed" ? PRIMARY : "#f59e0b" },
                ]}
              >
                {b.status === "confirmed" ? "✓ Підтверджено" : "⏳ Очікує"}
              </Text>
            </View>
          </View>
          <TouchableOpacity 
            style={s.cancelBtn}
            onPress={() => {
              if (Platform.OS !== 'web') {
                Alert.alert(
                  'Скасувати бронювання',
                  'Ви впевнені?',
                  [
                    { text: 'Ні', style: 'cancel' },
                    { text: 'Так', onPress: () => cancelBooking(b.id) },
                  ]
                );
              } else {
                if (confirm('Скасувати бронювання?')) {
                  cancelBooking(b.id);
                }
              }
            }}
          >
            <Text style={s.cancelText}>✕</Text>
          </TouchableOpacity>
        </View>
      ))}
      {!loading && bookings.length === 0 && (
        <View style={{ padding: 40, alignItems: 'center' }}>
          <Text style={{ color: MUTED, fontSize: 16, textAlign: 'center' }}>
            {token ? 'У вас ще немає бронювань' : 'Увійдіть щоб побачити бронювання'}
          </Text>
        </View>
      )}
    </>
  );

  return embedded ? (
    <View>{body}</View>
  ) : (
    <ScrollView
      style={s.screen}
      contentContainerStyle={{ padding: 16, paddingTop: Platform.OS === "ios" ? 24 : 16, paddingBottom: 32 }}
      showsVerticalScrollIndicator={false}
    >
      {body}
    </ScrollView>
  );
}

function ProfileScreen({ user, token, onLogout, onLogin, onNFCPress, onRenewMembership }) {
  const { isDark, lang, toggleTheme, toggleLang } = useApp();
  const [mode, setMode] = useState("login"); // 'login' or 'register'
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const [success, setSuccess] = useState("");
  
  // Real-time validation states
  const [emailValid, setEmailValid] = useState(null);
  const [passwordStrength, setPasswordStrength] = useState(0); // 0-3
  const [passwordsMatch, setPasswordsMatch] = useState(null);
  
  // Модалки для різних функцій
  const [showEditModal, setShowEditModal] = useState(false);
  const [showNotifModal, setShowNotifModal] = useState(false);
  const [showGoalsModal, setShowGoalsModal] = useState(false);
  const [showProgressModal, setShowProgressModal] = useState(false);
  const [showMembershipModal, setShowMembershipModal] = useState(false);
  const [showSupportModal, setShowSupportModal] = useState(false);

  const membershipExpiryDate = (() => {
    const raw = user?.membershipExpiresAt;
    if (!raw) return null;
    const parsed = new Date(raw);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  })();

  const membershipDaysLeft = membershipExpiryDate
    ? Math.max(0, Math.ceil((membershipExpiryDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24)))
    : null;

  const membershipStatusText = membershipDaysLeft === null
    ? 'ℹ️ Невідомо'
    : membershipDaysLeft > 0
      ? '✅ Активний'
      : '❌ Термін дії завершено';

  const membershipExpiryText = membershipExpiryDate
    ? membershipExpiryDate.toLocaleDateString('uk-UA', { day: 'numeric', month: 'long', year: 'numeric' })
    : 'Не вказано';
  
  // Стани для редагування профілю
  const [editName, setEditName] = useState(user?.name || "");
  const [editEmail, setEditEmail] = useState(user?.email || "");
  
  // Стани для цілей
  const [weightGoal, setWeightGoal] = useState("");
  const [workoutsPerWeek, setWorkoutsPerWeek] = useState("3");
  
  // Стани для сповіщень
  const [notifWorkout, setNotifWorkout] = useState(true);
  const [notifClasses, setNotifClasses] = useState(true);
  const [notifNews, setNotifNews] = useState(false);

  const handleBiometric = async () => {
    try {
      const hasHardware = await LocalAuthentication.hasHardwareAsync();
      if (!hasHardware) {
        Alert.alert("Не підтримується", t(lang, "biometricNotSupported"));
        return;
      }
      const isEnrolled = await LocalAuthentication.isEnrolledAsync();
      if (!isEnrolled) {
        Alert.alert("Немає даних", t(lang, "biometricNotEnrolled"));
        return;
      }
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: t(lang, "biometricPrompt"),
        cancelLabel: t(lang, "cancel"),
        fallbackLabel: "Email / Пароль",
      });
      if (result.success) {
        const storedToken = await SafeStorage.getItem("token");
        const storedUser = await SafeStorage.getItem("user");
        if (storedToken && storedUser) {
          onLogin(storedToken, JSON.parse(storedUser));
        } else {
          Alert.alert("Потрібний вхід", "Спочатку увійдіть з email та паролем");
        }
      }
    } catch (e) {
      log("Biometric error:", e.message);
    }
  };

  const login = async () => {
    setErr("");
    setSuccess("");
    setLoading(true);

    // Валідація
    if (!email.trim()) {
      setErr("Введіть email");
      setLoading(false);
      return;
    }
    if (!validateEmail(email)) {
      setErr("Невірний формат email");
      setLoading(false);
      return;
    }
    if (!password) {
      setErr("Введіть пароль");
      setLoading(false);
      return;
    }

    try {
      log("[DEBUG] Login attempt:", { email: email.trim().toLowerCase(), API_BASE: currentAPI_BASE, platform: Platform.OS });
      
      // Use fetch instead of axios for better browser compatibility
      const url = `${currentAPI_BASE}/api/auth/login`;
      log("[DEBUG] Fetching:", url);
      
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 60000);
      
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          password,
        }),
        signal: controller.signal,
      });
      
      clearTimeout(timeoutId);
      
      if (!response.ok) {
        const errorData = await response.json();
        setErr(errorData.error || 'Невірний email або пароль');
        return;
      }
      
      const data = await response.json();
      log("[DEBUG] Login success:", response.status);

      if (data.token && data.user) {
        await SafeStorage.setItem("token", data.token);
        await SafeStorage.setItem("user", JSON.stringify(data.user));
        setSuccess("Успішний вхід! Завантаження...");
        setTimeout(() => {
          onLogin(data.token, data.user);
        }, 500);
      } else {
        setErr("Невірна відповідь сервера");
      }
    } catch (e) {
      error("[DEBUG] Login error:", {
        message: e.message,
        name: e.name,
        url: `${currentAPI_BASE}/api/auth/login`,
        platform: Platform.OS,
        fullError: e
      });
      let errorMsg = "Помилка входу";

      if (e.name === "AbortError") {
        errorMsg = "Час очікування вийшов. Перевірте з'єднання.";
      } else if (e.message?.includes("Network") || e.message?.includes("Failed")) {
        errorMsg = "Помилка мережі. Перевірте чи запущений сервер на " + currentAPI_BASE;
      } else {
        errorMsg = e.message || "Помилка при вході";
      }

      setErr(errorMsg);
      if (Platform.OS !== "web") {
        Alert.alert("Помилка входу", errorMsg);
      }
    } finally {
      setLoading(false);
    }
  };

  const register = async () => {
    setErr("");
    setSuccess("");
    setLoading(true);

    // Валідація
    if (!name.trim()) {
      setErr("Введіть ім'я");
      setLoading(false);
      return;
    }
    if (!email.trim()) {
      setErr("Введіть email");
      setLoading(false);
      return;
    }
    if (!validateEmail(email)) {
      setErr("Невірний формат email");
      setLoading(false);
      return;
    }
    if (!validatePassword(password)) {
      setErr("Пароль має бути мінімум 6 символів");
      setLoading(false);
      return;
    }
    if (password !== confirmPassword) {
      setErr("Паролі не співпадають");
      setLoading(false);
      return;
    }

    try {

      const response = await axios.post(
        `${currentAPI_BASE}/api/auth/register`,
        {
          name: name.trim(),
          email: email.trim().toLowerCase(),
          password,
        },
        {
          headers: {
            "Content-Type": "application/json",
          },
          timeout: 30000,
        },
      );

      setSuccess("Реєстрація успішна! Входимо...");

      if (response.data.token && response.data.user) {
        await SafeStorage.setItem("token", response.data.token);
        await SafeStorage.setItem("user", JSON.stringify(response.data.user));

        setTimeout(() => {
          onLogin(response.data.token, response.data.user);
        }, 1000);
      }
    } catch (e) {
      error("Помилка реєстрації:", e);
      let errorMsg = "Помилка реєстрації";

      if (e.code === "ECONNABORTED") {
        errorMsg = "Час очікування вийшов. Перевірте з'єднання.";
      } else if (e.message === "Network Error") {
        errorMsg = "Помилка мережі. Перевірте чи запущений сервер.";
      } else if (e.response) {
        errorMsg =
          e.response.data?.error ||
          e.response.data?.message ||
          "Помилка при реєстрації";
      } else if (e.request) {
        errorMsg =
          "Сервер не відповідає. Перевірте IP адресу та чи запущений backend.";
      }

      setErr(errorMsg);
      if (Platform.OS !== "web") {
        Alert.alert("Помилка реєстрації", errorMsg);
      }
    } finally {
      setLoading(false);
    }
  };

  if (!user) {
    return (
      <ScrollView
        style={s.screen}
        contentContainerStyle={{ padding: 20, paddingTop: Platform.OS === "ios" ? (IS_IPHONE_14_PRO_MAX ? 58 : 40) : 40 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={{ marginBottom: 30, alignItems: 'center' }}>
          <Text style={{ fontSize: 48, marginBottom: 12 }}>💪</Text>
          <Text style={[s.pageTitle, { textAlign: 'center', marginBottom: 8 }]}>
            {mode === "login" ? "ELITE FITNESS" : "Реєстрація"}
          </Text>
          <Text style={[s.pageSubtitle, { textAlign: 'center' }]}>
            {mode === "login"
              ? "Вхід до вашого кабінету"
              : "Створіть новий акаунт"}
          </Text>
        </View>
        <View style={s.loginCard}>
          {mode === "register" && (
            <>
              <Text style={s.loginLabel}>Ім'я</Text>
              <TextInput
                value={name}
                onChangeText={(text) => {
                  setName(text);
                  setErr("");
                }}
                style={s.input}
                placeholder="Ваше ім'я"
                placeholderTextColor={MUTED}
                autoCapitalize="words"
                editable={!loading}
              />
            </>
          )}
          <Text style={s.loginLabel}>Email</Text>
          <TextInput
            value={email}
            onChangeText={(text) => {
              setEmail(text);
              setErr("");
              // Real-time email validation
              if (text.length > 0) {
                setEmailValid(validateEmail(text));
              } else {
                setEmailValid(null);
              }
            }}
            style={[
              s.input,
              emailValid === false && { borderColor: '#ef4444', borderWidth: 1.5 },
              emailValid === true && { borderColor: PRIMARY, borderWidth: 1.5 },
            ]}
            placeholder="your@email.com"
            placeholderTextColor={MUTED}
            autoCapitalize="none"
            keyboardType="email-address"
            editable={!loading}
          />
          {emailValid === false && email.length > 0 && (
            <Text style={[s.errText, { fontSize: 11, marginTop: 2 }]}>⚠️ Невірний формат email</Text>
          )}
          {emailValid === true && (
            <Text style={[s.successText, { fontSize: 11, marginTop: 2 }]}>✓ Email валідний</Text>
          )}
          <Text style={s.loginLabel}>Пароль</Text>
          <TextInput
            value={password}
            onChangeText={(text) => {
              setPassword(text);
              setErr("");
              // Password strength calculation
              let strength = 0;
              if (text.length >= 6) strength++;
              if (text.length >= 10) strength++;
              if (/[A-Z]/.test(text) && /[0-9]/.test(text)) strength++;
              setPasswordStrength(strength);
              
              // Check if passwords match
              if (mode === "register" && confirmPassword) {
                setPasswordsMatch(text === confirmPassword);
              }
            }}
            style={s.input}
            placeholder="••••••••"
            placeholderTextColor={MUTED}
            secureTextEntry
            editable={!loading}
          />
          {mode === "register" && password.length > 0 && (
            <View style={s.strengthBar}>
              <View style={[s.strengthSegment, passwordStrength >= 1 && s.strengthWeak]} />
              <View style={[s.strengthSegment, passwordStrength >= 2 && s.strengthMedium]} />
              <View style={[s.strengthSegment, passwordStrength >= 3 && s.strengthStrong]} />
            </View>
          )}
          {mode === "register" && password.length > 0 && (
            <Text style={[s.hintText, { fontSize: 11, marginTop: 4 }]}>
              Сила пароля: {passwordStrength === 0 ? 'Дуже слабкий' : passwordStrength === 1 ? 'Слабкий' : passwordStrength === 2 ? 'Середній' : 'Сильний'}
            </Text>
          )}
          {mode === "register" && (
            <>
              <Text style={s.loginLabel}>Підтвердіть пароль</Text>
              <TextInput
                value={confirmPassword}
                onChangeText={(text) => {
                  setConfirmPassword(text);
                  setErr("");
                  setPasswordsMatch(password === text);
                }}
                style={[
                  s.input,
                  confirmPassword.length > 0 && passwordsMatch === false && { borderColor: '#ef4444', borderWidth: 1.5 },
                  confirmPassword.length > 0 && passwordsMatch === true && { borderColor: PRIMARY, borderWidth: 1.5 },
                ]}
                placeholder="••••••••"
                placeholderTextColor={MUTED}
                secureTextEntry
                editable={!loading}
              />
              {passwordsMatch === false && confirmPassword.length > 0 && (
                <Text style={[s.errText, { fontSize: 11, marginTop: 2 }]}>⚠️ Паролі не співпадають</Text>
              )}
              {passwordsMatch === true && confirmPassword.length > 0 && (
                <Text style={[s.successText, { fontSize: 11, marginTop: 2 }]}>✓ Паролі співпадають</Text>
              )}
            </>
          )}
          {err ? <Text style={s.errText}>❌ {err}</Text> : null}
          {success ? <Text style={s.successText}>✅ {success}</Text> : null}
          <TouchableOpacity
            style={[s.btnPrimary, loading && { opacity: 0.6 }]}
            onPress={mode === "login" ? login : register}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color={DARK} />
            ) : (
              <Text style={s.btnPrimaryText}>
                {mode === "login" ? "Увійти" : "Зареєструватись"}
              </Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={s.switchModeBtn}
            onPress={() => {
              setMode(mode === "login" ? "register" : "login");
              setErr("");
              setSuccess("");
              setName("");
              setConfirmPassword("");
              setEmailValid(null);
              setPasswordStrength(0);
              setPasswordsMatch(null);
            }}
            disabled={loading}
          >
            <Text style={s.switchModeText}>
              {mode === "login"
                ? "Немає акаунту? Зареєструватись"
                : "Вже є акаунт? Увійти"}
            </Text>
          </TouchableOpacity>

          {mode === "login" && (
            <View style={s.hintBox}>
              <Text style={s.hintText}>Акаунти для входу:</Text>
              <Text style={s.hintVal}>👤 Muha@gmail.com / password123</Text>
              <Text style={s.hintVal}>🛡️ admin@fitcenter.ua / password123</Text>
              <Text style={s.hintVal}>👥 user@fitcenter.ua / password123</Text>
            </View>
          )}
        </View>
      </ScrollView>
    );
  }

  const profileStats = [
    { label: "Відвідувань", value: "24" },
    { label: "Цього місяця", value: "6" },
    { label: "Серія днів", value: "5" },
  ];

  return (
    <ScrollView
      style={s.screen}
      contentContainerStyle={{ padding: 16, paddingTop: Platform.OS === "ios" ? 24 : 16, paddingBottom: 32, flexGrow: 1 }}
      showsVerticalScrollIndicator={false}
    >
      <View style={{ width: "100%", maxWidth: 420, alignSelf: "center" }}>
        <View style={s.profileHeader}>
          <View style={s.avatar}>
            <Text style={s.avatarText}>
              {(user.name || user.email || "U")[0].toUpperCase()}
            </Text>
          </View>
          <Text style={s.profileName}>{user.name || "Користувач"}</Text>
          <Text style={s.profileEmail}>{user.email}</Text>
          <View
            style={[
              s.levelBadge,
              { borderColor: PRIMARY, alignSelf: "center", marginTop: 8 },
            ]}
          >
            <Text style={[s.levelText, { color: PRIMARY }]}>
              {user.role === "ADMIN"
                ? "⭐ Адміністратор"
                : user.membershipType || "Базовий"}
            </Text>
          </View>
        </View>

        <View style={s.statsRow}>
          {profileStats.map((ps, i) => (
            <View key={i} style={s.statItem}>
              <Text style={s.statValue}>{ps.value}</Text>
              <Text style={s.statLabel}>{ps.label}</Text>
            </View>
          ))}
        </View>
      </View>

      <View style={{ marginTop: 20, width: "100%" }}>
        {[
          { icon: "👤", label: "Редагувати профіль", action: () => {
            setEditName(user?.name || "");
            setEditEmail(user?.email || "");
          setShowEditModal(true);
        }},
        { icon: "💳", label: "Абонемент", action: () => setShowMembershipModal(true) },
        { icon: "📡", label: "NFC Check-in", action: () => onNFCPress && onNFCPress() },
        { icon: "❓", label: "Підтримка", action: () => setShowSupportModal(true) },
      ].map((item, i) => (
        <TouchableOpacity 
          key={i} 
          style={s.menuItem}
          onPress={item.action}
        >
          <Text style={s.menuIcon}>{item.icon}</Text>
          <Text style={s.menuLabel}>{item.label}</Text>
          {item.right ? item.right : <Text style={s.menuArrow}>›</Text>}
        </TouchableOpacity>
      ))}

      <TouchableOpacity 
        style={s.logoutBtn} 
        onPress={onLogout}
      >
        <Text style={s.logoutText}>Вийти</Text>
      </TouchableOpacity>
      </View>
      
      {/* Модалка редагування профілю */}
      <Modal visible={showEditModal} transparent animationType="slide" onRequestClose={() => setShowEditModal(false)}>
        <TouchableOpacity style={s.modalOverlay} activeOpacity={1} onPress={() => setShowEditModal(false)}>
          <TouchableOpacity 
            style={s.modal} 
            activeOpacity={1} 
            onPress={(e) => e.stopPropagation()}
          >
            <View style={s.modalHeader}>
              <Text style={s.modalTitle}>Редагувати профіль</Text>
              <TouchableOpacity onPress={() => {
                setEditName(user?.name || "");
                setEditEmail(user?.email || "");
                setShowEditModal(false);
              }}>
                <Text style={s.modalClose}>✕</Text>
              </TouchableOpacity>
            </View>
            <Text style={s.loginLabel}>Ім'я</Text>
            <TextInput value={editName} onChangeText={setEditName} style={s.input} placeholder="Ваше ім'я" placeholderTextColor={MUTED} />
            <Text style={s.loginLabel}>Email</Text>
            <TextInput value={editEmail} onChangeText={setEditEmail} style={s.input} placeholder="Email" placeholderTextColor={MUTED} keyboardType="email-address" />
            <TouchableOpacity 
              style={s.btnPrimary} 
              onPress={async () => { 
                try {
                  const response = await axios.put(
                    `${currentAPI_BASE}/api/users/profile`,
                    {
                      name: editName,
                      email: editEmail,
                    },
                    {
                      headers: {
                        Authorization: `Bearer ${token}`,
                        'Content-Type': 'application/json',
                      },
                    }
                  );
                  
                  // Оновити локальні дані користувача
                  const updatedUser = { ...user, name: editName, email: editEmail };
                  await SafeStorage.setItem('user', JSON.stringify(updatedUser));
                  onLogin(token, updatedUser);
                  
                  setShowEditModal(false);
                  Alert.alert("Успіх", "Профіль оновлено");
                } catch (error) {
                  error('Profile update error:', error);
                  Alert.alert("Помилка", error.response?.data?.error || "Не вдалося оновити профіль");
                }
              }}
            >
              <Text style={s.btnPrimaryText}>Зберегти зміни</Text>
            </TouchableOpacity>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
      
      {/* Модалка цілей */}
      <Modal visible={showGoalsModal} transparent animationType="slide" onRequestClose={() => setShowGoalsModal(false)}>
        <TouchableOpacity style={s.modalOverlay} activeOpacity={1} onPress={() => setShowGoalsModal(false)}>
          <TouchableOpacity style={s.modal} activeOpacity={1} onPress={(e) => e.stopPropagation()}>
            <View style={s.modalHeader}>
              <Text style={s.modalTitle}>Мої цілі</Text>
              <TouchableOpacity onPress={() => setShowGoalsModal(false)}>
                <Text style={s.modalClose}>✕</Text>
              </TouchableOpacity>
            </View>
            <Text style={s.loginLabel}>Цільова вага (кг)</Text>
            <TextInput value={weightGoal} onChangeText={setWeightGoal} style={s.input} placeholder="70" placeholderTextColor={MUTED} keyboardType="numeric" />
            <Text style={s.loginLabel}>Тренувань на тиждень</Text>
            <View style={s.goalButtons}>
              {["2", "3", "4", "5", "6"].map(num => (
                <TouchableOpacity key={num} style={[s.goalBtn, workoutsPerWeek === num && s.goalBtnActive]} onPress={() => setWorkoutsPerWeek(num)}>
                  <Text style={[s.goalBtnText, workoutsPerWeek === num && s.goalBtnTextActive]}>{num}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <TouchableOpacity style={s.btnPrimary} onPress={() => { setShowGoalsModal(false); Alert.alert("Успіх", "Цілі встановлено"); }}>
              <Text style={s.btnPrimaryText}>Встановити цілі</Text>
            </TouchableOpacity>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
      
      {/* Модалка прогресу */}
      <Modal visible={showProgressModal} transparent animationType="slide" onRequestClose={() => setShowProgressModal(false)}>
        <TouchableOpacity style={s.modalOverlay} activeOpacity={1} onPress={() => setShowProgressModal(false)}>
          <TouchableOpacity style={[s.modal, {maxHeight: '80%'}]} activeOpacity={1} onPress={(e) => e.stopPropagation()}>
            <ScrollView showsVerticalScrollIndicator={false}>
              <View style={s.modalHeader}>
                <Text style={s.modalTitle}>Мій прогрес</Text>
                <TouchableOpacity onPress={() => setShowProgressModal(false)}>
                  <Text style={s.modalClose}>✕</Text>
                </TouchableOpacity>
              </View>
              <View style={s.progressCard}>
                <Text style={s.progressTitle}>📈 Статистика за місяць</Text>
                <View style={s.progressRow}>
                  <Text style={s.progressLabel}>Відвідувань:</Text>
                  <Text style={s.progressValue}>12 / 16</Text>
                </View>
                <View style={s.progressRow}>
                  <Text style={s.progressLabel}>Спалено калорій:</Text>
                  <Text style={s.progressValue}>~4,800</Text>
                </View>
                <View style={s.progressRow}>
                  <Text style={s.progressLabel}>Середня тривалість:</Text>
                  <Text style={s.progressValue}>65 хв</Text>
                </View>
              </View>
              <View style={s.progressCard}>
                <Text style={s.progressTitle}>🎯 Досягнення</Text>
                <Text style={s.achievementText}>🏆 10 відвідувань поспіль</Text>
                <Text style={s.achievementText}>💪 100+ тренувань</Text>
                <Text style={s.achievementText}>⭐ Перший місяць</Text>
              </View>
            </ScrollView>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
      
      {/* Об'єднана модалка абонементу/оплати */}
      {/* Модалка абонементу */}
      <Modal visible={showMembershipModal} transparent animationType="slide" onRequestClose={() => setShowMembershipModal(false)}>
        <TouchableOpacity style={s.modalOverlay} activeOpacity={1} onPress={() => setShowMembershipModal(false)}>
          <TouchableOpacity style={s.modal} activeOpacity={1} onPress={(e) => e.stopPropagation()}>
            <View style={s.modalHeader}>
              <Text style={s.modalTitle}>Мій абонемент</Text>
              <TouchableOpacity onPress={() => setShowMembershipModal(false)}>
                <Text style={s.modalClose}>✕</Text>
              </TouchableOpacity>
            </View>
            <View style={s.membershipCard}>
              <Text style={s.membershipType}>{user.membershipType || "Базовий"}</Text>
              <Text style={s.membershipStatus}>{membershipStatusText}</Text>
              <View style={s.membershipRow}>
                <Text style={s.membershipLabel}>Дійсний до:</Text>
                <Text style={s.membershipValue}>{membershipExpiryText}</Text>
              </View>
              <View style={s.membershipRow}>
                <Text style={s.membershipLabel}>Залишилось днів:</Text>
                <Text style={s.membershipValue}>{membershipDaysLeft === null ? '—' : membershipDaysLeft}</Text>
              </View>
            </View>
            <TouchableOpacity
              style={s.btnPrimary}
              onPress={() => {
                setShowMembershipModal(false);
                if (onRenewMembership) {
                  onRenewMembership();
                } else {
                  Alert.alert("Продовження", "Відкрийте оплату абонемента");
                }
              }}
            >
              <Text style={s.btnPrimaryText}>Продовжити абонемент</Text>
            </TouchableOpacity>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
      
      {/* Модалка підтримки */}
      <Modal visible={showSupportModal} transparent animationType="slide" onRequestClose={() => setShowSupportModal(false)}>
        <TouchableOpacity style={s.modalOverlay} activeOpacity={1} onPress={() => setShowSupportModal(false)}>
          <TouchableOpacity style={s.modal} activeOpacity={1} onPress={(e) => e.stopPropagation()}>
            <View style={s.modalHeader}>
              <Text style={s.modalTitle}>Підтримка</Text>
              <TouchableOpacity onPress={() => setShowSupportModal(false)}>
                <Text style={s.modalClose}>✕</Text>
              </TouchableOpacity>
            </View>
            <View style={s.supportCard}>
              <Text style={s.supportTitle}>📞 Контакти</Text>
              <Text style={s.supportText}>Телефон: +380 67 123 4567</Text>
              <Text style={s.supportText}>Email: support@fitcenter.ua</Text>
              <Text style={s.supportText}>Години роботи: 6:00 - 23:00</Text>
            </View>
            <View style={s.supportCard}>
              <Text style={s.supportTitle}>❓ Часті питання</Text>
              <Text style={s.supportText}>• Як змінити абонемент?</Text>
              <Text style={s.supportText}>• Як записатись на тренування?</Text>
              <Text style={s.supportText}>• Правила відвідування</Text>
            </View>
            <TouchableOpacity style={s.btnPrimary} onPress={() => setShowSupportModal(false)}>
              <Text style={s.btnPrimaryText}>Закрити</Text>
            </TouchableOpacity>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

    </ScrollView>
  );
}

// ── BJU Database ──────────────────────────────────────────
const BJU_FOODS = [
  { name: "🍗 Куряча грудка", per100: { kcal: 165, protein: 31, fat: 3.6, carbs: 0 } },
  { name: "🥚 Яйце варене", per100: { kcal: 155, protein: 13, fat: 11, carbs: 1.1 } },
  { name: "🥛 Сир кисломолочний", per100: { kcal: 120, protein: 18, fat: 5, carbs: 3.5 } },
  { name: "🐟 Лосось", per100: { kcal: 208, protein: 20, fat: 13, carbs: 0 } },
  { name: "🥣 Вівсянка", per100: { kcal: 372, protein: 13, fat: 6.9, carbs: 67 } },
  { name: "🍚 Рис варений", per100: { kcal: 130, protein: 2.7, fat: 0.3, carbs: 28 } },
  { name: "🥦 Броколі", per100: { kcal: 34, protein: 2.8, fat: 0.4, carbs: 7 } },
  { name: "🍌 Банан", per100: { kcal: 89, protein: 1.1, fat: 0.3, carbs: 23 } },
  { name: "🥑 Авокадо", per100: { kcal: 160, protein: 2, fat: 15, carbs: 9 } },
  { name: "🍞 Хліб цільнозерновий", per100: { kcal: 246, protein: 9, fat: 3.4, carbs: 47 } },
  { name: "🥜 Арахісова паста", per100: { kcal: 588, protein: 25, fat: 50, carbs: 20 } },
  { name: "🥩 Яловичина", per100: { kcal: 250, protein: 26, fat: 17, carbs: 0 } },
  { name: "🧀 Сир твердий", per100: { kcal: 402, protein: 25, fat: 33, carbs: 1.3 } },
  { name: "🍳 Омлет 2 яйця", per100: { kcal: 154, protein: 11, fat: 11, carbs: 2 } },
  { name: "🫐 Чорниця", per100: { kcal: 57, protein: 0.7, fat: 0.3, carbs: 14 } },
  { name: "🍫 Чорний шоколад", per100: { kcal: 546, protein: 5, fat: 31, carbs: 60 } },
];

function BJUCalculatorPanel({ onClose, onSendToAI }) {
  const [searchText, setSearchText] = useState("");
  const [selectedFood, setSelectedFood] = useState(null);
  const [grams, setGrams] = useState("100");
  const [scanLoading, setScanLoading] = useState(false);
  const [scanned, setScanned] = useState(false);
  const [scanRecommendation, setScanRecommendation] = useState("");

  const filtered = BJU_FOODS.filter(f =>
    f.name.toLowerCase().includes(searchText.toLowerCase())
  );

  const calc = selectedFood && grams
    ? {
        kcal: ((selectedFood.per100.kcal * Number(grams)) / 100).toFixed(0),
        protein: ((selectedFood.per100.protein * Number(grams)) / 100).toFixed(1),
        fat: ((selectedFood.per100.fat * Number(grams)) / 100).toFixed(1),
        carbs: ((selectedFood.per100.carbs * Number(grams)) / 100).toFixed(1),
      }
    : null;

  const totalMacros = calc ? (Number(calc.protein) + Number(calc.fat) + Number(calc.carbs)) || 1 : 1;

  const simulateScan = async () => {
    // Ask camera or library permission
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("Дозвіл", "Потрібен доступ до камери");
      return;
    }
    const picked = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      quality: 0.8,
    });
    if (picked.canceled || !picked.assets?.[0]) return;

    setScanLoading(true);
    setScanned(false);
    try {
      const asset = picked.assets[0];
      const filename = asset.uri.split("/").pop() || "food.jpg";
      const ext = filename.split(".").pop()?.toLowerCase() || "jpg";
      const mimeMap = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp" };

      const formData = new FormData();
      formData.append("image", {
        uri: Platform.OS === "android" ? asset.uri : asset.uri.replace("file://", ""),
        name: filename,
        type: mimeMap[ext] || "image/jpeg",
      });

      const res = await fetch(`${currentAPI_BASE}/api/nutrition/analyze`, {
        method: "POST",
        body: formData,
      });
      const data = await res.json();

      // Map LogMeal result to selectedFood format
      const name = data.foods?.[0]?.name || "Страва";
      const totals = data.totals || {};
      const per100 = {
        kcal: Math.round(totals.calories || 0),
        protein: parseFloat((totals.protein || 0).toFixed(1)),
        fat: parseFloat((totals.fat || 0).toFixed(1)),
        carbs: parseFloat((totals.carbohydrates || 0).toFixed(1)),
      };
      setSelectedFood({ name, per100 });
      setSearchText(name);
      setGrams("100");
      setScanned(true);

      // Save AI recommendations to show
      if (data.recommendations) {
        const simple = data.recommendations.simple || [];
        const ai = data.recommendations.ai || "";
        setScanRecommendation(ai || simple.join("\n"));
      }
    } catch (e) {
      Alert.alert("Помилка", "Не вдалося розпізнати страву. Спробуй ще раз.");
    } finally {
      setScanLoading(false);
    }
  };

  const MacroBar = ({ label, value, total, color }) => {
    const pct = Math.round((value / total) * 100);
    return (
      <View style={{ marginBottom: 8 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 3 }}>
          <Text style={{ color: WHITE, fontSize: 12, fontWeight: "600" }}>{label}</Text>
          <Text style={{ color, fontSize: 12, fontWeight: "700" }}>{value}г · {pct}%</Text>
        </View>
        <View style={{ height: 7, backgroundColor: "rgba(255,255,255,0.07)", borderRadius: 4 }}>
          <View style={{ height: 7, width: `${pct}%`, backgroundColor: color, borderRadius: 4 }} />
        </View>
      </View>
    );
  };

  return (
    <View style={s.bjuPanel}>
      <View style={[s.modalHeader, { marginBottom: 12 }]}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <Text style={{ fontSize: 20 }}>📸</Text>
          <Text style={s.modalTitle}>Калькулятор БЖУ</Text>
        </View>
        <TouchableOpacity onPress={onClose}><Text style={s.modalClose}>✕</Text></TouchableOpacity>
      </View>

      {/* Scan button */}
      <TouchableOpacity
        style={[s.bjuScanBtn, scanLoading && { opacity: 0.7 }]}
        onPress={simulateScan}
        disabled={scanLoading}
      >
        {scanLoading ? (
          <><ActivityIndicator color={DARK} size="small" /><Text style={s.bjuScanText}>  Розпізнаю страву AI...</Text></>
        ) : (
          <><Text style={{ fontSize: 18 }}>📷</Text><Text style={s.bjuScanText}>{scanned ? "Сканувати знову" : "Сфотографувати страву (LogMeal AI)"}</Text></>
        )}
      </TouchableOpacity>

      {scanned && (
        <View style={s.bjuScannedBadge}>
          <Text style={{ color: PRIMARY, fontSize: 12, fontWeight: "700" }}>✅ Страву розпізнано!</Text>
        </View>
      )}

      {/* Divider */}
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginVertical: 8 }}>
        <View style={{ flex: 1, height: 1, backgroundColor: BORDER }} />
        <Text style={{ color: MUTED, fontSize: 11 }}>або введіть вручну</Text>
        <View style={{ flex: 1, height: 1, backgroundColor: BORDER }} />
      </View>

      {/* Search */}
      <TextInput
        value={searchText}
        onChangeText={t => { setSearchText(t); setSelectedFood(null); }}
        style={[s.input, { marginBottom: 8 }]}
        placeholder="🔍  Пошук продукту..."
        placeholderTextColor={MUTED}
      />

      {/* Food list */}
      {searchText.length > 0 && !selectedFood && (
        <ScrollView style={{ maxHeight: 130, marginBottom: 8 }} showsVerticalScrollIndicator={false}>
          {filtered.map((f, i) => (
            <TouchableOpacity
              key={i}
              style={s.bjuFoodItem}
              onPress={() => { setSelectedFood(f); setSearchText(f.name); }}
            >
              <Text style={{ color: WHITE, fontSize: 13 }}>{f.name}</Text>
              <Text style={{ color: MUTED, fontSize: 11 }}>{f.per100.kcal} ккал/100г</Text>
            </TouchableOpacity>
          ))}
          {filtered.length === 0 && (
            <Text style={{ color: MUTED, fontSize: 12, padding: 8, textAlign: "center" }}>Не знайдено</Text>
          )}
        </ScrollView>
      )}

      {/* Portion */}
      {selectedFood && (
        <>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 12 }}>
            <Text style={{ color: WHITE, fontSize: 13, flex: 1 }}>Порція (г):</Text>
            <View style={{ flexDirection: "row", gap: 6 }}>
              {["50", "100", "150", "200", "300"].map(g => (
                <TouchableOpacity
                  key={g}
                  style={[s.bjuGramBtn, grams === g && s.bjuGramBtnActive]}
                  onPress={() => setGrams(g)}
                >
                  <Text style={[{ color: MUTED, fontSize: 11, fontWeight: "600" }, grams === g && { color: DARK }]}>{g}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Results */}
          {calc && (
            <View style={s.bjuResult}>
              <View style={[s.bjuKcalRow]}>
                <Text style={{ color: MUTED, fontSize: 12 }}>{selectedFood.name}</Text>
                <View style={s.bjuKcalBadge}>
                  <Text style={s.bjuKcalNum}>🔥 {calc.kcal}</Text>
                  <Text style={{ color: MUTED, fontSize: 10 }}> ккал</Text>
                </View>
              </View>
              <MacroBar label="🥩 Білки" value={Number(calc.protein)} total={totalMacros} color="#34C759" />
              <MacroBar label="🧈 Жири" value={Number(calc.fat)} total={totalMacros} color="#FF9F0A" />
              <MacroBar label="🌾 Вуглеводи" value={Number(calc.carbs)} total={totalMacros} color="#0A84FF" />

              {/* AI Recommendations from LogMeal */}
              {scanRecommendation ? (
                <View style={{ marginTop: 10, padding: 10, backgroundColor: "rgba(0,255,135,0.07)", borderRadius: 10, borderWidth: 1, borderColor: "rgba(0,255,135,0.2)" }}>
                  <Text style={{ color: PRIMARY, fontSize: 11, fontWeight: "700", marginBottom: 4 }}>🧠 AI Рекомендація</Text>
                  <Text style={{ color: WHITE, fontSize: 12, lineHeight: 18 }}>{scanRecommendation}</Text>
                </View>
              ) : null}

              <TouchableOpacity
                style={[s.btnPrimary, { marginTop: 10 }]}
                onPress={() => {
                  const msg = `Проаналізуй мій прийом їжі: ${selectedFood.name} ${grams}г. БЖУ: білки ${calc.protein}г, жири ${calc.fat}г, вуглеводи ${calc.carbs}г, калорії ${calc.kcal} ккал. Чи підходить це для мого раціону?`;
                  onSendToAI(msg);
                  onClose();
                }}
              >
                <Text style={s.btnPrimaryText}>🤖 Спитати AI про цей прийом</Text>
              </TouchableOpacity>
            </View>
          )}
        </>
      )}
    </View>
  );
}

function AIChatScreen({ token }) {
  const [messages, setMessages] = useState([
    {
      id: "1",
      sender: "ai",
      text: "Привіт! 🤖 Я твій AI-тренер Elite Fitness.\n\nМожу допомогти з:\n• Планами тренувань\n• Порадами по харчуванню\n• Вибором класів\n• Відповідями про фітнес\n• Аналізом БЖУ ваших страв 📸\n\nЗ чого почнемо?",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [showBJU, setShowBJU] = useState(false);
  const scrollRef = useRef(null);

  const quick = [
    "🔥 Схуднення",
    "📅 Розклад",
    "🥗 Харчування",
  ];

  const send = async (text) => {
    const rawText = text || input;
    const msg = typeof rawText === "string" && rawText.startsWith("Проаналізуй")
      ? rawText.trim()
      : rawText.replace(/^.{2}\s?/, "").trim();
    if (!msg || loading) return;

    setInput("");
    setMessages((prev) => [
      ...prev,
      { id: Date.now().toString(), sender: "user", text: msg },
    ]);
    setLoading(true);
    try {
      const response = await axios.post(
        `${currentAPI_BASE}/api/ai/chat`,
        { message: msg },
        { headers: token ? { Authorization: `Bearer ${token}` } : {} },
      );
      setMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          sender: "ai",
          text:
            response.data?.response ||
            "Вибачте, виникла помилка. Спробуйте ще раз.",
        },
      ]);
    } catch (e) {
      setMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          sender: "ai",
          text:
            e.response?.data?.error || "Не вдалося підключитися до сервера.",
        },
      ]);
    }
    setLoading(false);
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
  };

  return (
    <View style={[s.screen, { flex: 1 }]}>
      <View style={s.aiHeader}>
        <View style={s.aiBotIcon}>
          <Text style={{ fontSize: 18 }}>🤖</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={s.aiHeaderTitle}>AI Тренер</Text>
          <Text style={s.aiHeaderSub}>🟢 Онлайн · Elite Fitness</Text>
        </View>
        <TouchableOpacity
          style={s.bjuHeaderBtn}
          onPress={() => setShowBJU((v) => !v)}
        >
          <Text style={{ fontSize: 18 }}>📸</Text>
          <Text style={s.bjuHeaderBtnText}>БЖУ</Text>
        </TouchableOpacity>
      </View>

      {showBJU && (
        <BJUCalculatorPanel
          onClose={() => setShowBJU(false)}
          onSendToAI={(msg) => { setShowBJU(false); send(msg); }}
        />
      )}

      <ScrollView
        ref={scrollRef}
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: 14, gap: 12 }}
        showsVerticalScrollIndicator={false}
      >
        {messages.map((m) => (
          <View
            key={m.id}
            style={[
              s.msgRow,
              m.sender === "user" && { justifyContent: "flex-end" },
            ]}
          >
            {m.sender === "ai" && (
              <View style={s.aiBotSmall}>
                <Text style={{ fontSize: 12 }}>🤖</Text>
              </View>
            )}
            <View
              style={[s.msgBubble, m.sender === "user" ? s.msgUser : s.msgAi]}
            >
              <Text
                style={[
                  s.msgText,
                  m.sender === "user" && { color: DARK, fontWeight: "600" },
                ]}
              >
                {m.text}
              </Text>
            </View>
          </View>
        ))}
        {loading && (
          <View style={s.msgRow}>
            <View style={s.aiBotSmall}>
              <Text style={{ fontSize: 12 }}>🤖</Text>
            </View>
            <View style={s.msgAi}>
              <Text style={[s.msgText, { color: MUTED }]}>AI думає...</Text>
            </View>
          </View>
        )}
      </ScrollView>

      <View style={s.quickRow}>
        {quick.map((q, i) => (
          <TouchableOpacity 
            key={i} 
            style={s.quickChip} 
            onPress={() => send(q)}
          >
            <Text style={s.quickText}>{q}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={s.inputRow}>
        <TouchableOpacity
          style={[s.bjuInputBtn, showBJU && { backgroundColor: PRIMARY }]}
          onPress={() => setShowBJU((v) => !v)}
        >
          <Text style={{ fontSize: 16 }}>📷</Text>
        </TouchableOpacity>
        <TextInput
          value={input}
          onChangeText={setInput}
          style={s.chatInput}
          placeholder="Запитай AI-тренера..."
          placeholderTextColor={MUTED}
          onSubmitEditing={() => send()}
          returnKeyType="send"
        />
        <TouchableOpacity
          style={[s.sendBtn, (!input.trim() || loading) && { opacity: 0.4 }]}
          onPress={() => send()}
          disabled={!input.trim() || loading}
        >
          <Text style={s.sendIcon}>➤</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

function AIAndNutritionScreen({ token }) {
  const [mode, setMode] = useState("ai");

  return (
    <View style={{ flex: 1, backgroundColor: DARK }}>
      <View
        style={{
          flexDirection: "row",
          marginHorizontal: 16,
          marginTop: Platform.OS === "ios" ? IOS_AI_HEADER_TOP : 16,
          marginBottom: 10,
          borderRadius: 12,
          borderWidth: 1,
          borderColor: BORDER,
          overflow: "hidden",
          backgroundColor: CARD,
        }}
      >
        <TouchableOpacity
          style={{
            flex: 1,
            paddingVertical: 10,
            alignItems: "center",
            backgroundColor: mode === "ai" ? "rgba(0,255,135,0.15)" : "transparent",
          }}
          onPress={() => setMode("ai")}
        >
          <Text style={{ color: mode === "ai" ? PRIMARY : WHITE, fontWeight: "700" }}>🤖 AI тренер</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={{
            flex: 1,
            paddingVertical: 10,
            alignItems: "center",
            backgroundColor: mode === "nutrition" ? "rgba(0,255,135,0.15)" : "transparent",
          }}
          onPress={() => setMode("nutrition")}
        >
          <Text style={{ color: mode === "nutrition" ? PRIMARY : WHITE, fontWeight: "700" }}>🥗 Харчування</Text>
        </TouchableOpacity>
      </View>

      <View style={{ flex: 1 }}>
        {mode === "ai" ? <AIChatScreen token={token} /> : <NutritionScannerScreen token={token} />}
      </View>
    </View>
  );
}

// ─── ROOT APP ───────────────────────────────────────────────

const TABS = [
  { key: "home",      label: "Головна",   icon: "🏠" },
  { key: "classes",   label: "Заняття",   icon: "📅" },
  { key: "fitness",   label: "Фітнес",    icon: "📊" },
  { key: "workout",   label: "Програма",  icon: "🏋️" },
  { key: "ai",        label: "AI+Харч",   icon: "🤖" },
  { key: "progress",  label: "Прогрес",   icon: "📈" },
  { key: "trainer",   label: "Тренер",    icon: "🎓" },
  { key: "profile",   label: "Профіль",   icon: "👤" },
];

function App() {
  const [tab, setTab] = useState("home");
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [showBookModal, setShowBookModal] = useState(false);
  const [bookName, setBookName] = useState("");
  const [bookClass, setBookClass] = useState("Йога для початківців");
  const [bookDate, setBookDate] = useState("");
  const [bookDone, setBookDone] = useState(false);
  const [loading, setLoading] = useState(true);
  const [bookingLoading, setBookingLoading] = useState(false);
  const [bookingError, setBookingError] = useState("");

  // ── Theme & Language ──────────────────────────────────
  const [isDark, setIsDark] = useState(true);
  const [lang, setLang] = useState("uk");

  const toggleTheme = async () => {
    const next = !isDark;
    setIsDark(next);
    if (Platform.OS === "web") {
      await setStorageItem("theme", next ? "dark" : "light");
    } else {
      await SafeStorage.setItem("theme", next ? "dark" : "light");
    }
  };
  const toggleLang = async () => {
    const next = lang === "uk" ? "en" : "uk";
    setLang(next);
    if (Platform.OS === "web") {
      await setStorageItem("lang", next);
    } else {
      await SafeStorage.setItem("lang", next);
    }
  };

  // Dynamic colors based on theme
  const BG = isDark ? DARK : "#f0f4f8";
  const SURFACE = isDark ? CARD : "#ffffff";
  const TEXT = isDark ? WHITE : "#1a1a2e";
  const TEXT2 = isDark ? MUTED : "#64748b";

  // ── Plan selection modal state ──────────────────────────
  const [showPlanModal, setShowPlanModal] = useState(false);
  const [selectedPlanId, setSelectedPlanId] = useState(null);
  const [selectedDuration, setSelectedDuration] = useState(1);
  const [selectedPrice, setSelectedPrice] = useState(0);
  const [planStep, setPlanStep] = useState("auth"); // "auth" | "payment"
  const [pendingPremiumTab, setPendingPremiumTab] = useState(null);
  const [planAuthMode, setPlanAuthMode] = useState("login");
  const [planName, setPlanName] = useState("");
  const [planEmail, setPlanEmail] = useState("");
  const [planPassword, setPlanPassword] = useState("");
  const [planConfirmPassword, setPlanConfirmPassword] = useState("");
  const [planAuthLoading, setPlanAuthLoading] = useState(false);
  const [planAuthError, setPlanAuthError] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("card"); // card | apple | google
  const [cardNumber, setCardNumber] = useState("");
  const [cardExpiry, setCardExpiry] = useState("");
  const [cardCvv, setCardCvv] = useState("");
  const [cardHolder, setCardHolder] = useState("");
  const [paymentError, setPaymentError] = useState("");
  const [paymentLoading, setPaymentLoading] = useState(false);

  const PLAN_NAMES = { basic: "Базовий", premium: "Преміум", vip: "VIP" };
  const PLAN_COLORS = { basic: "#64748b", premium: PRIMARY, vip: "#f59e0b" };
  const PLAN_BASE_PRICES = { basic: 1200, premium: 2000, vip: 3500 };

  const isPremium = (u) => {
    const mt = (u?.membershipType || "").toLowerCase();
    return mt === "premium" || mt === "преміум" || mt === "vip";
  };

  const handleRenewMembership = () => {
    const mt = (user?.membershipType || '').toString().toLowerCase();
    let planId = 'basic';
    if (mt.includes('vip')) {
      planId = 'vip';
    } else if (mt.includes('premium') || mt.includes('прем')) {
      planId = 'premium';
    }
    handleSelectPlan(planId, 1, PLAN_BASE_PRICES[planId], 'profile');
  };

  const handleSelectPlan = (planId, duration = 1, price = 0, fromTab = null) => {
    setSelectedPlanId(planId || "premium");
    setSelectedDuration(duration);
    setSelectedPrice(price > 0 ? price : PLAN_BASE_PRICES[planId] || PLAN_BASE_PRICES.premium);
    setPlanStep(user ? "payment" : "auth");
    setPlanAuthMode("login");
    setPlanAuthError("");
    setPlanName("");
    setPlanEmail("");
    setPlanPassword("");
    setPlanConfirmPassword("");
    setPaymentMethod("card");
    setCardNumber("");
    setCardExpiry("");
    setCardCvv("");
    setCardHolder("");
    setPaymentError("");
    setPaymentLoading(false);
    if (fromTab) setPendingPremiumTab(fromTab);
    setShowPlanModal(true);
  };

  const formatCardNumber = (value) => {
    const digits = value.replace(/\D/g, "").slice(0, 16);
    return digits.replace(/(\d{4})(?=\d)/g, "$1 ");
  };

  const formatCardExpiry = (value) => {
    const digits = value.replace(/\D/g, "").slice(0, 4);
    if (digits.length <= 2) return digits;
    return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  };

  const isCardValid = () => {
    const digits = cardNumber.replace(/\s/g, "");
    if (digits.length !== 16) return false;

    const [mm, yy] = cardExpiry.split("/");
    if (!mm || !yy || mm.length !== 2 || yy.length !== 2) return false;
    const month = Number(mm);
    if (Number.isNaN(month) || month < 1 || month > 12) return false;

    if (!/^\d{3}$/.test(cardCvv)) return false;
    if (!cardHolder.trim() || cardHolder.trim().length < 3) return false;

    return true;
  };

  const handlePlanAuth = async () => {
    setPlanAuthError("");
    setPlanAuthLoading(true);
    try {
      const url = planAuthMode === "login" ? `${currentAPI_BASE}/api/auth/login` : `${currentAPI_BASE}/api/auth/register`;
      const body = planAuthMode === "login"
        ? { email: planEmail.trim().toLowerCase(), password: planPassword }
        : { name: planName.trim(), email: planEmail.trim().toLowerCase(), password: planPassword };

      if (planAuthMode === "register" && planPassword !== planConfirmPassword) {
        setPlanAuthError("Паролі не співпадають");
        setPlanAuthLoading(false);
        return;
      }
      if (planAuthMode === "register" && planPassword.length < 6) {
        setPlanAuthLoading(false);
        return;
      }

      const response = await axios.post(url, body, { headers: { "Content-Type": "application/json" }, timeout: 30000 });
      if (response.data.token && response.data.user) {
        await SafeStorage.setItem("token", response.data.token);
        await SafeStorage.setItem("user", JSON.stringify(response.data.user));
        setToken(response.data.token);
        setUser(response.data.user);
        setPlanStep("payment");
      }
    } catch (e) {
      setPlanAuthError(e.response?.data?.error || e.response?.data?.message || "Помилка. Перевірте дані.");
    } finally {
      setPlanAuthLoading(false);
    }
  };

  const handlePlanPayment = () => {
    setPaymentError("");

    if (paymentMethod === "card" && !isCardValid()) {
      setPaymentError("Перевірте дані картки: номер, термін дії, CVV та ім'я власника.");
      return;
    }

    const planName2 = PLAN_NAMES[selectedPlanId] || "Преміум";
    const baseExpiry = user?.membershipExpiresAt ? new Date(user.membershipExpiresAt) : null;
    const now = new Date();
    const startDate = baseExpiry && !Number.isNaN(baseExpiry.getTime()) && baseExpiry > now ? baseExpiry : now;
    const endDate = new Date(startDate);
    endDate.setMonth(endDate.getMonth() + selectedDuration);

    const updatedUser = {
      ...user,
      membershipType: planName2,
      membershipExpiresAt: endDate.toISOString(),
    };
    SafeStorage.setItem("user", JSON.stringify(updatedUser));
    setUser(updatedUser);
    setShowPlanModal(false);
    const goTab = pendingPremiumTab;
    setPendingPremiumTab(null);
    Alert.alert(
      "✅ Оплата успішна!",
      `Абонемент «${planName2}» активований до ${endDate.toLocaleDateString("uk-UA", { day: "numeric", month: "long", year: "numeric" })}`,
      [{ text: "Чудово!", onPress: () => { if (goTab) setTab(goTab); } }]
    );
    setPaymentLoading(false);
  };

  // ── Premium gate screen ───────────────────────────────────
  const PremiumGate = ({ onUpgrade, currentTab }) => (
    <View style={{ flex: 1, backgroundColor: DARK, alignItems: "center", justifyContent: "center", padding: 28 }}>
      <View style={{ width: 80, height: 80, borderRadius: 40, backgroundColor: "rgba(0,255,135,0.1)", alignItems: "center", justifyContent: "center", marginBottom: 20, borderWidth: 1, borderColor: "rgba(0,255,135,0.25)" }}>
        <Text style={{ fontSize: 36 }}>⭐</Text>
      </View>
      <Text style={{ color: WHITE, fontSize: 22, fontWeight: "800", textAlign: "center", marginBottom: 8 }}>Преміум функція</Text>
      <Text style={{ color: MUTED, fontSize: 14, textAlign: "center", lineHeight: 22, marginBottom: 28 }}>
        Ця функція доступна тільки для учасників{"\n"}
        <Text style={{ color: PRIMARY, fontWeight: "700" }}>Преміум</Text> та <Text style={{ color: "#f59e0b", fontWeight: "700" }}>VIP</Text> абонементів
      </Text>
      <View style={{ gap: 10, width: "100%" }}>
        <TouchableOpacity
          style={s.btnPrimary}
          onPress={() => onUpgrade("premium", 1, PLAN_BASE_PRICES.premium, currentTab)}
        >
          <Text style={s.btnPrimaryText}>⭐ Преміум — {PLAN_BASE_PRICES.premium.toLocaleString()}₴/міс</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={{ padding: 13, borderRadius: 12, alignItems: "center", borderWidth: 1, borderColor: "rgba(245,158,11,0.4)", backgroundColor: "rgba(245,158,11,0.06)" }}
          onPress={() => onUpgrade("vip", 1, PLAN_BASE_PRICES.vip, currentTab)}
        >
          <Text style={{ color: "#f59e0b", fontWeight: "700", fontSize: 14 }}>👑 VIP — {PLAN_BASE_PRICES.vip.toLocaleString()}₴/міс</Text>
        </TouchableOpacity>
        <TouchableOpacity style={{ padding: 10, alignItems: "center" }} onPress={() => setTab("home")}>
          <Text style={{ color: MUTED, fontSize: 13 }}>Назад на головну</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  useEffect(() => {
    // Initialize API configuration first (gets machine IP if iOS)
    initializeAPI().then((apiBase) => {
      currentAPI_BASE = apiBase;
      log(`[App] API Base initialized: ${currentAPI_BASE}`);
      loadStoredAuth();
      setupNotifications();
      // Load saved theme & lang
      SafeStorage.getItem("theme").then((v) => { if (v) setIsDark(v === "dark"); });
      SafeStorage.getItem("lang").then((v) => { if (v) setLang(v); });
    }).catch(err => {
      error("[App] Failed to initialize API:", err);
      loadStoredAuth();
    });
  }, []);

  const setupNotifications = async () => {
    if (Platform.OS === "web") return;
    try {
      const { status: existing } = await Notifications.getPermissionsAsync();
      if (existing !== "granted") {
        await Notifications.requestPermissionsAsync();
      }
    } catch (e) {}
  };

  const scheduleBookingNotification = async (className, dateStr) => {
    if (Platform.OS === "web") return;
    try {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: "✅ Записано на заняття!",
          body: `${className} · ${dateStr}`,
          sound: true,
        },
        trigger: null,
      });
    } catch (e) {}
  };

  useEffect(() => {
    if (showBookModal) {
      setBookingError("");
    }
  }, [showBookModal]);

  const handleBooking = async () => {
    if (!bookName.trim() || !bookDate) return;
    
    setBookingLoading(true);
    setBookingError("");
    
    try {
      if (!token || !user) {
        setBookDone(true);
        setBookingLoading(false);
        return;
      }
      
      const classesResponse = await axios.get(`${currentAPI_BASE}/api/classes`);
      const foundClass = classesResponse.data.classes?.find(
        (c) => c.name === bookClass
      );
      
      if (!foundClass) {
        setBookingError("Клас не знайдено");
        setBookingLoading(false);
        return;
      }
      
      await axios.post(
        `${currentAPI_BASE}/api/bookings`,
        { classId: foundClass.id, date: bookDate },
        { headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" } }
      );

      scheduleBookingNotification(bookClass, bookDate);
      Alert.alert("✅ Записано!", `Ти записаний на ${bookClass}. Чекаємо тебе!`);
    } catch (error) {
      let errorMsg = error.response?.data?.error || error.response?.data?.message || "Помилка бронювання";
      setBookingError(errorMsg);
      if (Platform.OS !== "web") Alert.alert("Помилка", errorMsg);
    } finally {
      setBookingLoading(false);
    }
  };

  const quickBook = async (className, classId, selectedDayArg) => {
    if (!token || !user) {
      Alert.alert("Потрібен вхід", "Увійдіть в акаунт щоб записатись на заняття", [
        { text: "Скасувати", style: "cancel" },
        { text: "Увійти", onPress: () => setTab("profile") },
      ]);
      return;
    }

    try {
      let bookingClassId = classId;
      let classSchedule = "";
      if (!bookingClassId) {
        const classesResponse = await axios.get(`${currentAPI_BASE}/api/classes`);
        const normalize = (s) => s.toLowerCase().trim();
        const foundClass = classesResponse.data.classes?.find(
          (c) => normalize(c.name) === normalize(className) || normalize(c.name).includes(normalize(className)) || normalize(className).includes(normalize(c.name))
        );
        bookingClassId = foundClass?.id || classesResponse.data.classes?.[0]?.id;
        classSchedule = foundClass?.schedule || "";
      } else {
        const classesResponse = await axios.get(`${currentAPI_BASE}/api/classes`);
        const foundById = classesResponse.data.classes?.find((c) => c.id === bookingClassId);
        classSchedule = foundById?.schedule || "";
      }

      if (!bookingClassId) { Alert.alert("Помилка", "Немає доступних занять"); return; }

      const dayMap = { "Пн": 1, "Вт": 2, "Ср": 3, "Чт": 4, "Пт": 5, "Сб": 6, "Нд": 0 };
      const scheduledDays = (classSchedule.match(/Пн|Вт|Ср|Чт|Пт|Сб|Нд/g) || []).map((d) => dayMap[d]);

      const now = new Date();
      const baseDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12, 0, 0, 0);

      let targetDate = new Date(baseDate);
      
      // If a specific day was selected, try to book on that day
      if (selectedDayArg) {
        const selectedDayNum = dayMap[selectedDayArg];
        if (scheduledDays.includes(selectedDayNum)) {
          // Find the next occurrence of that day
          for (let i = 0; i <= 14; i++) {
            const candidate = new Date(baseDate);
            candidate.setDate(baseDate.getDate() + i);
            if (candidate.getDay() === selectedDayNum) {
              targetDate = candidate;
              break;
            }
          }
        }
      } else if (scheduledDays.length > 0) {
        // Default: book on first available day
        for (let i = 1; i <= 14; i++) {
          const candidate = new Date(baseDate);
          candidate.setDate(baseDate.getDate() + i);
          if (scheduledDays.includes(candidate.getDay())) {
            targetDate = candidate;
            break;
          }
        }
      }

      const dateStr = `${targetDate.getFullYear()}-${String(targetDate.getMonth()+1).padStart(2,"0")}-${String(targetDate.getDate()).padStart(2,"0")}`;

      await axios.post(
        `${currentAPI_BASE}/api/bookings`,
        { classId: bookingClassId, date: dateStr },
        { headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" } }
      );

      Alert.alert(
        "✅ Записано!",
        `Ти записаний на ${className} (${targetDate.toLocaleDateString("uk-UA", { weekday: "long", day: "numeric", month: "long" })}). Чекаємо тебе!`,
        [{ text: "Чудово!" }]
      );
    } catch (error) {
      Alert.alert("Помилка", error.response?.data?.error || error.response?.data?.message || "Помилка бронювання");
    }
  };

  const loadStoredAuth = async () => {
    try {
      const storedToken = await SafeStorage.getItem("token");
      const storedUser = await SafeStorage.getItem("user");
      if (storedToken && storedUser) {
        try {
          await axios.get(`${currentAPI_BASE}/api/auth/me`, { headers: { Authorization: `Bearer ${storedToken}` }, timeout: 5000 });
          setToken(storedToken);
          setUser(JSON.parse(storedUser));
        } catch (tokenErr) {
          await SafeStorage.removeItem("token");
          await SafeStorage.removeItem("user");
        }
      }
    } catch (e) {
      error("Помилка завантаження даних:", e);
    }
    setLoading(false);
  };

  const handleLogin = (t, u) => {
    setToken(t);
    setUser(u);
    setTab("classes");
  };
  const handleLogout = async () => {
    try {
      await SafeStorage.removeItem("token");
      await SafeStorage.removeItem("user");
    } catch (e) {}
    setToken(null);
    setUser(null);
    setTab("home");
  };

  const renderScreen = () => {
    if (loading) {
      return (
        <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
          <Text style={{ color: PRIMARY, fontSize: 16 }}>Завантаження...</Text>
        </View>
      );
    }
    switch (tab) {
      case "home":
        return (
          <HomeScreen
            user={user}
            onBookPress={(cls) => { setBookClass(cls || "Загальне"); setShowBookModal(true); }}
            onSelectPlan={handleSelectPlan}
          />
        );
      case "classes":
        return <ClassesBookingsScreen token={token} apiBase={currentAPI_BASE} onBook={(cls, clsId, selectedDay) => quickBook(cls, clsId, selectedDay)} />;
      case "fitness":
        return <FitnessScreen user={user} />;
      case "workout":
        return <WorkoutPlanScreen token={token} apiBase={currentAPI_BASE} />;
      case "nutrition":
        if (!user) return <PremiumGate onUpgrade={handleSelectPlan} currentTab="ai" />;
        if (!isPremium(user)) return <PremiumGate onUpgrade={handleSelectPlan} currentTab="ai" />;
        return <AIAndNutritionScreen token={token} />;
      case "trainer":
        if (!user) return <PremiumGate onUpgrade={handleSelectPlan} currentTab="trainer" />;
        if (user.role !== "TRAINER") return <PremiumGate onUpgrade={handleSelectPlan} currentTab="trainer" />;
        return <TrainerScreen token={token} apiBase={currentAPI_BASE} />;
      case "nfc":
        return (
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: "row", alignItems: "center", backgroundColor: "#0d0d0d", paddingHorizontal: 16, paddingTop: Platform.OS === "ios" ? IOS_NFC_TOP : 10, paddingBottom: 10, borderBottomWidth: 1, borderBottomColor: BORDER }}>
              <TouchableOpacity onPress={() => setTab("profile")} style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                <Text style={{ color: PRIMARY, fontSize: 18, fontWeight: "700" }}>‹</Text>
                <Text style={{ color: PRIMARY, fontSize: 14, fontWeight: "700" }}>Назад</Text>
              </TouchableOpacity>
              <Text style={{ color: WHITE, fontSize: 16, fontWeight: "800", marginLeft: 12 }}>📡 NFC Check-in</Text>
            </View>
            <NFCCheckInScreen user={user} token={token} apiBase={currentAPI_BASE} />
          </View>
        );
      case "bookings":
        return <BookingsScreen user={user} token={token} />;
      case "ai":
        if (!user) return <PremiumGate onUpgrade={handleSelectPlan} currentTab="ai" />;
        if (!isPremium(user)) return <PremiumGate onUpgrade={handleSelectPlan} currentTab="ai" />;
        return <AIAndNutritionScreen token={token} />;
      case "progress":
        return <ProgressScreen user={user} token={token} lang={lang} />;
      case "profile":
        return (
          <ProfileScreen
            user={user}
            token={token}
            onLogin={handleLogin}
            onLogout={handleLogout}
            onNFCPress={() => setTab("nfc")}
            onRenewMembership={handleRenewMembership}
          />
        );
      default:
        return null;
    }
  };

  // Visible tabs based on auth state
  const visibleTabs = TABS.filter((t2) => {
    if (!user) return t2.key === "home" || t2.key === "profile";
    if (t2.key === "home") return false; // logged-in → no home tab
    if (t2.key === "trainer" && user.role !== "TRAINER") return false;
    if (user.role === "TRAINER" && (t2.key === "ai" || t2.key === "progress")) return false;
    return true;
  });

  return (
    <AppCtx.Provider value={{ isDark, lang, toggleTheme, toggleLang }}>
      <View style={[s.root, { backgroundColor: BG }]}>
        <StatusBar barStyle={isDark ? "light-content" : "dark-content"} backgroundColor={BG} />

        <View style={{ flex: 1 }}>{renderScreen()}</View>

        {/* Bottom Tab Bar */}
        <View style={s.tabBar}>
        {visibleTabs.map((t2) => (
          <TouchableOpacity
            key={t2.key}
            style={s.tabItem}
            onPress={() => setTab(t2.key)}
          >
            <Text style={[s.tabIcon, tab === t2.key && { transform: [{ scale: 1.15 }] }]}>
              {t2.icon}
            </Text>
            <Text style={[s.tabLabel, tab === t2.key && s.tabLabelActive]}>
              {t2.label}
            </Text>
            {tab === t2.key && <View style={s.tabDot} />}
          </TouchableOpacity>
        ))}
      </View>

      {/* Booking Modal */}
      <Modal visible={showBookModal} transparent animationType="slide" onRequestClose={() => setShowBookModal(false)}>
        <TouchableOpacity style={s.modalOverlay} activeOpacity={1} onPress={() => setShowBookModal(false)}>
          <TouchableOpacity style={[s.modal, { maxHeight: "90%" }]} activeOpacity={1} onPress={(e) => {}}>
            {bookDone ? (
              <View style={{ gap: 12 }}>
                <Text style={s.modalDoneIcon}>✅</Text>
                <Text style={s.modalDoneTitle}>Записано!</Text>
                <Text style={s.modalDoneText}>Чекаємо тебе на занятті. Успіхів!</Text>
                <TouchableOpacity
                  style={{ backgroundColor: "#1a1a2e", borderRadius: 12, padding: 13, alignItems: "center", borderWidth: 1, borderColor: "rgba(59,130,246,0.4)" }}
                  onPress={() => {
                    const title = encodeURIComponent(`Заняття: ${bookClass}`);
                    const parts = bookDate.split(".");
                    if (parts.length === 3) {
                      const dateStr = `${parts[2]}${parts[1]}${parts[0]}`;
                      Linking.openURL(`https://calendar.google.com/calendar/r/eventedit?text=${title}&dates=${dateStr}/${dateStr}&details=Elite+Fitness+Center`);
                    }
                  }}
                >
                  <Text style={{ color: "#3b82f6", fontWeight: "700", fontSize: 14 }}>📅 Додати до Google Calendar</Text>
                </TouchableOpacity>
                <TouchableOpacity style={s.btnPrimary} onPress={() => { setShowBookModal(false); setBookDone(false); setBookName(""); setBookDate(""); setBookingError(""); }}>
                  <Text style={s.btnPrimaryText}>Чудово!</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingBottom: 8 }} keyboardShouldPersistTaps="handled">
                <View style={s.modalHeader}>
                  <Text style={s.modalTitle}>Записатись на заняття</Text>
                  <TouchableOpacity onPress={() => setShowBookModal(false)}>
                    <Text style={s.modalClose}>✕</Text>
                  </TouchableOpacity>
                </View>
                <Text style={s.loginLabel}>Ваше ім'я</Text>
                <TextInput value={bookName} onChangeText={setBookName} style={s.input} placeholder="Ім'я та прізвище" placeholderTextColor={MUTED} />
                <Text style={s.loginLabel}>Заняття</Text>
                <View style={[s.input, { justifyContent: "center" }]}>
                  <Text style={{ color: WHITE }}>{bookClass}</Text>
                </View>
                <Text style={s.loginLabel}>Дата заняття</Text>
                <MiniCalendar selectedDate={bookDate} onSelect={setBookDate} />
                {bookingError ? <Text style={s.errText}>❌ {bookingError}</Text> : null}
                <TouchableOpacity
                  style={[s.btnPrimary, { marginTop: 4 }, ((!bookName.trim() || !bookDate) || bookingLoading) && { opacity: 0.45 }]}
                  onPress={handleBooking}
                  disabled={!bookName.trim() || !bookDate || bookingLoading}
                >
                  {bookingLoading ? <ActivityIndicator color={DARK} /> : <Text style={s.btnPrimaryText}>Підтвердити запис</Text>}
                </TouchableOpacity>
              </ScrollView>
            )}
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

      {/* Plan Selection Modal */}
      <Modal visible={showPlanModal} transparent animationType="slide" onRequestClose={() => setShowPlanModal(false)}>
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }} keyboardVerticalOffset={0}>
          <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.75)", justifyContent: "flex-end" }}>
          <View style={[s.modal, { maxHeight: "92%" }]}>
            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              {/* Header */}
              <View style={s.modalHeader}>
                <View>
                  <Text style={s.modalTitle}>
                    {planStep === "auth" ? (planAuthMode === "login" ? "Увійдіть" : "Реєстрація") : "Оплата"}
                  </Text>
                  {selectedPlanId && (
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: 2 }}>
                      <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: PLAN_COLORS[selectedPlanId] }} />
                      <Text style={{ color: MUTED, fontSize: 12 }}>
                        {PLAN_NAMES[selectedPlanId]} · {selectedDuration} міс · {(selectedPrice * selectedDuration).toLocaleString()}₴
                      </Text>
                    </View>
                  )}
                </View>
                <TouchableOpacity onPress={() => setShowPlanModal(false)}>
                  <Text style={s.modalClose}>✕</Text>
                </TouchableOpacity>
              </View>

              {/* Steps indicator */}
              <View style={{ flexDirection: "row", gap: 8, marginBottom: 20 }}>
                {["auth", "payment"].map((step, i) => (
                  <View key={step} style={{ flex: 1, height: 3, borderRadius: 2, backgroundColor: planStep === step || (i === 1 && planStep === "payment") ? (PLAN_COLORS[selectedPlanId] || PRIMARY) : "#222" }} />
                ))}
              </View>

              {planStep === "auth" && (
                <>
                  {/* Auth mode toggle */}
                  <View style={{ flexDirection: "row", backgroundColor: "#1a1a1a", borderRadius: 10, padding: 3, marginBottom: 18 }}>
                    {[{ k: "login", l: "Вхід" }, { k: "register", l: "Реєстрація" }].map(({ k, l }) => (
                      <TouchableOpacity key={k} onPress={() => { setPlanAuthMode(k); setPlanAuthError(""); }}
                        style={{ flex: 1, paddingVertical: 9, borderRadius: 8, alignItems: "center", backgroundColor: planAuthMode === k ? (PLAN_COLORS[selectedPlanId] || PRIMARY) : "transparent" }}>
                        <Text style={{ color: planAuthMode === k ? DARK : MUTED, fontWeight: "700", fontSize: 14 }}>{l}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>

                  {planAuthMode === "register" && (
                    <>
                      <Text style={s.loginLabel}>Ім'я</Text>
                      <TextInput value={planName} onChangeText={setPlanName} style={[s.input, { marginBottom: 10 }]} placeholder="Ваше ім'я" placeholderTextColor={MUTED} autoCapitalize="words" />
                    </>
                  )}
                  <Text style={s.loginLabel}>Email</Text>
                  <TextInput value={planEmail} onChangeText={setPlanEmail} style={[s.input, { marginBottom: 10 }]} placeholder="your@email.com" placeholderTextColor={MUTED} autoCapitalize="none" keyboardType="email-address" />
                  <Text style={s.loginLabel}>Пароль</Text>
                  <TextInput value={planPassword} onChangeText={setPlanPassword} style={[s.input, { marginBottom: planAuthMode === "register" ? 10 : 0 }]} placeholder="••••••••" placeholderTextColor={MUTED} secureTextEntry />
                  {planAuthMode === "register" && (
                    <>
                      <Text style={s.loginLabel}>Підтвердіть пароль</Text>
                      <TextInput value={planConfirmPassword} onChangeText={setPlanConfirmPassword} style={s.input} placeholder="••••••••" placeholderTextColor={MUTED} secureTextEntry />
                    </>
                  )}
                  {planAuthError ? <Text style={[s.errText, { marginTop: 8 }]}>❌ {planAuthError}</Text> : null}
                  <TouchableOpacity
                    style={[s.btnPrimary, { marginTop: 16, backgroundColor: PLAN_COLORS[selectedPlanId] || PRIMARY }, planAuthLoading && { opacity: 0.6 }]}
                    onPress={handlePlanAuth}
                    disabled={planAuthLoading}
                  >
                    {planAuthLoading ? <ActivityIndicator color={DARK} /> : (
                      <Text style={s.btnPrimaryText}>
                        {planAuthMode === "login" ? "Увійти та продовжити" : "Зареєструватись та продовжити"} →
                      </Text>
                    )}
                  </TouchableOpacity>
                </>
              )}

              {planStep === "payment" && selectedPlanId && (
                <>
                  {/* Order summary */}
                  <View style={{ backgroundColor: "#111", borderRadius: 14, padding: 16, marginBottom: 16, borderWidth: 1, borderColor: "rgba(255,255,255,0.06)" }}>
                    <Text style={{ color: MUTED, fontSize: 12, marginBottom: 10, textTransform: "uppercase", letterSpacing: 1 }}>Ваше замовлення</Text>
                    <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 6 }}>
                      <Text style={{ color: WHITE, fontSize: 15, fontWeight: "600" }}>Абонемент «{PLAN_NAMES[selectedPlanId]}»</Text>
                    </View>
                    <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 6 }}>
                      <Text style={{ color: MUTED, fontSize: 13 }}>Тривалість</Text>
                      <Text style={{ color: WHITE, fontSize: 13 }}>{selectedDuration} міс</Text>
                    </View>
                    <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 6 }}>
                      <Text style={{ color: MUTED, fontSize: 13 }}>Ціна/міс</Text>
                      <Text style={{ color: WHITE, fontSize: 13 }}>{selectedPrice.toLocaleString()}₴</Text>
                    </View>
                    <View style={{ height: 1, backgroundColor: "#222", marginVertical: 10 }} />
                    <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                      <Text style={{ color: WHITE, fontSize: 16, fontWeight: "700" }}>До сплати</Text>
                      <Text style={{ color: PLAN_COLORS[selectedPlanId], fontSize: 20, fontWeight: "900" }}>{(selectedPrice * selectedDuration).toLocaleString()}₴</Text>
                    </View>
                  </View>

                  {/* Payment methods */}
                  <View style={{ backgroundColor: "#111", borderRadius: 14, padding: 16, marginBottom: 16, borderWidth: 1, borderColor: "rgba(255,255,255,0.06)" }}>
                    <Text style={{ color: MUTED, fontSize: 12, marginBottom: 12, textTransform: "uppercase", letterSpacing: 1 }}>Спосіб оплати</Text>
                    {/* Apple Pay / Google Pay */}
                    <View style={{ flexDirection: "row", gap: 10, marginBottom: 12 }}>
                      <TouchableOpacity
                        style={{
                          flex: 1,
                          backgroundColor: paymentMethod === "apple" ? "rgba(0,255,135,0.12)" : "#1a1a1a",
                          borderRadius: 10,
                          padding: 14,
                          alignItems: "center",
                          borderWidth: 1,
                          borderColor: paymentMethod === "apple" ? PRIMARY : "#333",
                          flexDirection: "row",
                          justifyContent: "center",
                          gap: 6,
                        }}
                        onPress={() => {
                          setPaymentMethod("apple");
                          setPaymentError("");
                        }}
                      >
                        <Text style={{ color: WHITE, fontSize: 15, fontWeight: "700" }}>🍎</Text>
                        <Text style={{ color: WHITE, fontSize: 13, fontWeight: "700" }}>Apple Pay</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={{
                          flex: 1,
                          backgroundColor: paymentMethod === "google" ? "rgba(0,255,135,0.12)" : "#1a1a1a",
                          borderRadius: 10,
                          padding: 14,
                          alignItems: "center",
                          borderWidth: 1,
                          borderColor: paymentMethod === "google" ? PRIMARY : "#333",
                          flexDirection: "row",
                          justifyContent: "center",
                          gap: 6,
                        }}
                        onPress={() => {
                          setPaymentMethod("google");
                          setPaymentError("");
                        }}
                      >
                        <Text style={{ color: "#4285f4", fontSize: 13, fontWeight: "700" }}>G</Text>
                        <Text style={{ color: WHITE, fontSize: 13, fontWeight: "700" }}>Google Pay</Text>
                      </TouchableOpacity>
                    </View>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 14 }}>
                      <View style={{ flex: 1, height: 1, backgroundColor: "#222" }} />
                      <Text style={{ color: MUTED, fontSize: 11 }}>або картка</Text>
                      <View style={{ flex: 1, height: 1, backgroundColor: "#222" }} />
                    </View>
                    <TouchableOpacity
                      style={{
                        marginBottom: 10,
                        borderRadius: 10,
                        borderWidth: 1,
                        borderColor: paymentMethod === "card" ? PRIMARY : "#333",
                        backgroundColor: paymentMethod === "card" ? "rgba(0,255,135,0.05)" : "transparent",
                        paddingVertical: 10,
                        alignItems: "center",
                      }}
                      onPress={() => {
                        setPaymentMethod("card");
                        setPaymentError("");
                      }}
                    >
                      <Text style={{ color: paymentMethod === "card" ? PRIMARY : MUTED, fontSize: 12, fontWeight: "700" }}>
                        💳 Оплата банківською карткою
                      </Text>
                    </TouchableOpacity>

                    <TextInput
                      style={[s.input, { marginBottom: 10, opacity: paymentMethod === "card" ? 1 : 0.55 }]}
                      placeholder="0000 0000 0000 0000"
                      placeholderTextColor={MUTED}
                      keyboardType="number-pad"
                      maxLength={19}
                      value={cardNumber}
                      editable={paymentMethod === "card"}
                      onChangeText={(value) => {
                        setCardNumber(formatCardNumber(value));
                        if (paymentError) setPaymentError("");
                      }}
                    />
                    <View style={{ flexDirection: "row", gap: 10 }}>
                      <TextInput
                        style={[s.input, { flex: 1, opacity: paymentMethod === "card" ? 1 : 0.55 }]}
                        placeholder="MM/YY"
                        placeholderTextColor={MUTED}
                        keyboardType="number-pad"
                        maxLength={5}
                        value={cardExpiry}
                        editable={paymentMethod === "card"}
                        onChangeText={(value) => {
                          setCardExpiry(formatCardExpiry(value));
                          if (paymentError) setPaymentError("");
                        }}
                      />
                      <TextInput
                        style={[s.input, { flex: 1, opacity: paymentMethod === "card" ? 1 : 0.55 }]}
                        placeholder="CVV"
                        placeholderTextColor={MUTED}
                        keyboardType="number-pad"
                        secureTextEntry
                        maxLength={3}
                        value={cardCvv}
                        editable={paymentMethod === "card"}
                        onChangeText={(value) => {
                          setCardCvv(value.replace(/\D/g, "").slice(0, 3));
                          if (paymentError) setPaymentError("");
                        }}
                      />
                    </View>
                    <TextInput
                      style={[s.input, { marginTop: 10, marginBottom: 0, opacity: paymentMethod === "card" ? 1 : 0.55 }]}
                      placeholder="Ім'я та прізвище власника картки"
                      placeholderTextColor={MUTED}
                      autoCapitalize="words"
                      value={cardHolder}
                      editable={paymentMethod === "card"}
                      onChangeText={(value) => {
                        setCardHolder(value);
                        if (paymentError) setPaymentError("");
                      }}
                    />
                  </View>

                  {paymentError ? (
                    <Text style={[s.errText, { marginTop: -6, marginBottom: 10 }]}>❌ {paymentError}</Text>
                  ) : null}

                  <TouchableOpacity
                    style={[
                      s.btnPrimary,
                      { backgroundColor: PLAN_COLORS[selectedPlanId] || PRIMARY, paddingVertical: 16 },
                      paymentLoading && { opacity: 0.7 },
                    ]}
                    onPress={handlePlanPayment}
                    disabled={paymentLoading}
                  >
                    {paymentLoading ? (
                      <ActivityIndicator color={DARK} />
                    ) : (
                      <Text style={[s.btnPrimaryText, { fontSize: 16 }]}>
                        🔒 Оплатити {(selectedPrice * selectedDuration).toLocaleString()}₴
                      </Text>
                    )}
                  </TouchableOpacity>
                  <Text style={{ color: MUTED, fontSize: 11, textAlign: "center", marginTop: 10 }}>
                    🔐 Захищено SSL-шифруванням · Без прихованих комісій
                  </Text>
                </>
              )}
            </ScrollView>
          </View>
        </View>
        </KeyboardAvoidingView>
      </Modal>

      </View>
    </AppCtx.Provider>
  );
}

// ─── STYLES ─────────────────────────────────────────────────


const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: DARK, position: "relative" },
  screen: { flex: 1, backgroundColor: DARK },

  // Hero
  hero: {
    backgroundColor: "#0f0f0f",
    padding: 28,
    paddingTop: Platform.OS === "ios" ? IOS_HERO_TOP : 48,
    minHeight: 320,
    justifyContent: "center",
    borderBottomWidth: 1,
    borderBottomColor: BORDER,
  },
  heroOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0,255,135,0.03)",
  },
  heroSub: {
    color: PRIMARY,
    fontSize: 12,
    fontWeight: "600",
    letterSpacing: 2,
    textTransform: "uppercase",
    marginBottom: 10,
  },
  heroTitle: {
    color: WHITE,
    fontSize: 44,
    fontWeight: "900",
    letterSpacing: -1,
    lineHeight: 50,
    marginBottom: 14,
  },
  heroDesc: { color: MUTED, fontSize: 14, lineHeight: 22, marginBottom: 24 },
  heroButtons: { flexDirection: "row", gap: 12 },
  heroBadge: {
    marginTop: 20,
    backgroundColor: "rgba(0,255,135,0.1)",
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: "rgba(0,255,135,0.2)",
  },
  heroBadgeText: { color: PRIMARY, fontSize: 13, fontWeight: "600" },

  // Buttons
  btnPrimary: {
    backgroundColor: PRIMARY,
    padding: 16,
    borderRadius: 14,
    alignItems: "center",
    marginTop: 6,
  },
  btnPrimaryText: { color: DARK, fontWeight: "800", fontSize: 16 },
  btnOutline: {
    borderWidth: 2,
    borderColor: PRIMARY,
    padding: 14,
    borderRadius: 14,
    alignItems: "center",
    paddingHorizontal: 20,
  },
  btnOutlineText: { color: PRIMARY, fontWeight: "700", fontSize: 15 },
  btnBook: {
    backgroundColor: "rgba(0,255,135,0.12)",
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: "rgba(0,255,135,0.25)",
    marginTop: 6,
  },
  btnBookText: { color: PRIMARY, fontSize: 11, fontWeight: "600" },
  btnSmall: {
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
    alignItems: "center",
  },
  btnSmallText: { color: DARK, fontSize: 12, fontWeight: "700" },

  // Stats
  statsRow: {
    flexDirection: "row",
    backgroundColor: "#111",
    borderBottomWidth: 1,
    borderBottomColor: BORDER,
  },
  statItem: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 18,
    borderRightWidth: 1,
    borderRightColor: BORDER,
  },
  statValue: { color: PRIMARY, fontSize: 20, fontWeight: "800" },
  statLabel: { color: MUTED, fontSize: 10, marginTop: 2 },

  // Sections
  section: { padding: 20 },
  sectionSub: {
    color: PRIMARY,
    fontSize: 11,
    fontWeight: "600",
    letterSpacing: 2,
    textTransform: "uppercase",
    marginBottom: 6,
  },
  sectionTitle: {
    color: WHITE,
    fontSize: 24,
    fontWeight: "800",
    marginBottom: 18,
  },

  // Features
  featuresGrid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  featureCard: {
    width: (width - 52) / 2,
    backgroundColor: CARD,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: BORDER,
  },
  featureIcon: { fontSize: 24, marginBottom: 8 },
  featureTitle: {
    color: WHITE,
    fontSize: 13,
    fontWeight: "700",
    marginBottom: 4,
  },
  featureDesc: { color: MUTED, fontSize: 11, lineHeight: 16 },

  // Schedule
  scheduleCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: CARD,
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: BORDER,
    gap: 12,
  },
  scheduleTime: { alignItems: "center", minWidth: 44 },
  scheduleHour: { color: PRIMARY, fontSize: 15, fontWeight: "800" },
  scheduleDay: { color: MUTED, fontSize: 10 },
  scheduleTitle: { color: WHITE, fontSize: 14, fontWeight: "700" },
  scheduleTrainer: { color: MUTED, fontSize: 12, marginTop: 2 },
  scheduleSpots: { color: MUTED, fontSize: 11 },

  // Membership
  memberCard: {
    backgroundColor: CARD,
    borderRadius: 16,
    padding: 20,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: BORDER,
  },
  memberCardFeatured: { backgroundColor: PRIMARY, borderColor: PRIMARY },
  memberBadge: {
    position: "absolute",
    top: -10,
    right: 16,
    backgroundColor: DARK,
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: PRIMARY,
  },
  memberBadgeText: { color: PRIMARY, fontSize: 10, fontWeight: "700" },
  memberTitle: {
    color: WHITE,
    fontSize: 20,
    fontWeight: "800",
    marginBottom: 4,
  },
  memberPrice: {
    color: PRIMARY,
    fontSize: 32,
    fontWeight: "900",
    marginBottom: 14,
  },
  memberPeriod: { color: MUTED, fontSize: 14 },
  memberFeature: { color: MUTED, fontSize: 13, marginBottom: 6 },
  memberBtn: {
    backgroundColor: "rgba(0,255,135,0.1)",
    borderRadius: 10,
    padding: 12,
    alignItems: "center",
    marginTop: 10,
    borderWidth: 1,
    borderColor: "rgba(0,255,135,0.3)",
  },
  memberBtnFeatured: { backgroundColor: DARK },
  memberBtnText: { color: WHITE, fontWeight: "700" },

  // Classes screen
  pageTitle: { color: WHITE, fontSize: 26, fontWeight: "900", marginBottom: 4 },
  pageSubtitle: { color: MUTED, fontSize: 13, marginBottom: 16 },
  classCard: {
    backgroundColor: CARD,
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: BORDER,
    flexDirection: "row",
    gap: 14,
  },
  classAccent: { width: 4, borderRadius: 4 },
  classHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  className: { color: WHITE, fontSize: 15, fontWeight: "700", flex: 1 },
  classInstructor: { color: MUTED, fontSize: 12, marginBottom: 2 },
  classSchedule: { color: MUTED, fontSize: 12, marginBottom: 8 },
  classFooter: { flexDirection: "row", alignItems: "center", gap: 8 },
  spotsBar: {
    flex: 1,
    height: 4,
    backgroundColor: "rgba(255,255,255,0.08)",
    borderRadius: 4,
    overflow: "hidden",
  },
  spotsBarFill: { height: 4, borderRadius: 4 },
  spotsText: { color: MUTED, fontSize: 10 },
  levelBadge: {
    borderRadius: 6,
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  levelText: { fontSize: 10, fontWeight: "700" },

  // Bookings
  bookingCard: {
    backgroundColor: CARD,
    borderRadius: 14,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: BORDER,
    flexDirection: "row",
    alignItems: "center",
  },
  bookingLeft: {
    alignItems: "center",
    backgroundColor: "rgba(0,255,135,0.08)",
    borderRadius: 10,
    padding: 10,
    minWidth: 56,
    borderWidth: 1,
    borderColor: "rgba(0,255,135,0.15)",
  },
  bookingDate: { color: PRIMARY, fontSize: 12, fontWeight: "700" },
  bookingTime: { color: WHITE, fontSize: 16, fontWeight: "800" },
  bookingClass: {
    color: WHITE,
    fontSize: 14,
    fontWeight: "700",
    marginBottom: 2,
  },
  bookingTrainer: { color: MUTED, fontSize: 12, marginBottom: 6 },
  statusBadge: {
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
    alignSelf: "flex-start",
  },
  statusConfirmed: { backgroundColor: "rgba(0,255,135,0.1)" },
  statusPending: { backgroundColor: "rgba(245,158,11,0.1)" },
  statusText: { fontSize: 11, fontWeight: "600" },
  cancelBtn: { padding: 8 },
  cancelText: { color: "#475569", fontSize: 16 },

  // Profile
  loginCard: {
    backgroundColor: DARKER,
    borderRadius: 20,
    padding: 24,
    borderWidth: 1,
    borderColor: BORDER,
    gap: 14,
  },
  loginLabel: {
    color: WHITE,
    fontSize: 14,
    fontWeight: "700",
    marginTop: 8,
  },
  input: {
    backgroundColor: CARD,
    borderRadius: 12,
    padding: 16,
    color: WHITE,
    borderWidth: 1,
    borderColor: BORDER,
    fontSize: 15,
  },
  errText: { color: "#ef4444", fontSize: 13, marginTop: 6 },
  successText: { color: PRIMARY, fontSize: 13, marginTop: 6 },
  switchModeBtn: { marginTop: 16, padding: 12, alignItems: "center" },
  switchModeText: { color: PRIMARY, fontSize: 14, fontWeight: "700" },
  hintBox: {
    backgroundColor: "rgba(0,255,135,0.08)",
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: "rgba(0,255,135,0.2)",
    marginTop: 16,
  },
  hintText: { color: MUTED, fontSize: 13, fontWeight: "600" },
  hintVal: { color: PRIMARY, fontSize: 13, fontWeight: "700", marginTop: 4 },
  
  // Password strength bar
  strengthBar: {
    flexDirection: 'row',
    gap: 4,
    marginTop: 8,
  },
  strengthSegment: {
    flex: 1,
    height: 3,
    backgroundColor: '#222',
    borderRadius: 2,
  },
  strengthWeak: {
    backgroundColor: '#ef4444',
  },
  strengthMedium: {
    backgroundColor: '#f59e0b',
  },
  strengthStrong: {
    backgroundColor: PRIMARY,
  },
  
  // Filter chips
  filterRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
    flexWrap: 'wrap',
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#1a1a1a',
    borderWidth: 1,
    borderColor: BORDER,
  },
  filterChipActive: {
    backgroundColor: PRIMARY,
    borderColor: PRIMARY,
  },
  filterText: {
    color: MUTED,
    fontSize: 12,
    fontWeight: '600',
  },
  filterTextActive: {
    color: DARK,
    fontWeight: '700',
  },
  
  profileHeader: {
    backgroundColor: CARD,
    borderRadius: 16,
    padding: 24,
    alignItems: "center",
    marginBottom: 16,
    borderWidth: 1,
    borderColor: BORDER,
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: PRIMARY,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  avatarText: { color: DARK, fontSize: 28, fontWeight: "800" },
  profileName: { color: WHITE, fontSize: 20, fontWeight: "800" },
  profileEmail: { color: MUTED, fontSize: 13, marginTop: 2 },
  menuItem: {
    backgroundColor: CARD,
    borderRadius: 12,
    padding: 15,
    marginBottom: 8,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: BORDER,
  },
  menuIcon: { fontSize: 18, marginRight: 12 },
  menuLabel: { color: WHITE, fontSize: 14, flex: 1 },
  menuArrow: { color: MUTED, fontSize: 20 },
  logoutBtn: {
    backgroundColor: "rgba(239,68,68,0.1)",
    borderRadius: 12,
    padding: 14,
    alignItems: "center",
    marginTop: 8,
    borderWidth: 1,
    borderColor: "rgba(239,68,68,0.2)",
  },
  logoutText: { color: "#ef4444", fontWeight: "700" },
  
  // Notification toggle styles
  notifItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: BORDER,
  },
  notifLabel: { color: WHITE, fontSize: 14 },
  toggle: {
    width: 44,
    height: 24,
    borderRadius: 12,
    backgroundColor: "#333",
    padding: 2,
    justifyContent: "center",
  },
  toggleActive: { backgroundColor: PRIMARY },
  toggleThumb: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: "#666",
  },
  toggleThumbActive: {
    backgroundColor: DARK,
    alignSelf: "flex-end",
  },
  
  // Goals styles
  goalButtons: {
    flexDirection: "row",
    gap: 8,
    marginTop: 8,
    marginBottom: 16,
  },
  goalBtn: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    backgroundColor: "#1a1a1a",
    borderWidth: 1,
    borderColor: BORDER,
    alignItems: "center",
  },
  goalBtnActive: {
    backgroundColor: PRIMARY,
    borderColor: PRIMARY,
  },
  goalBtnText: { color: MUTED, fontSize: 14, fontWeight: "600" },
  goalBtnTextActive: { color: DARK },
  
  // Progress styles
  progressCard: {
    backgroundColor: CARD,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: BORDER,
  },
  progressTitle: {
    color: WHITE,
    fontSize: 16,
    fontWeight: "700",
    marginBottom: 12,
  },
  progressRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  progressLabel: { color: MUTED, fontSize: 13 },
  progressValue: { color: PRIMARY, fontSize: 13, fontWeight: "600" },
  achievementText: {
    color: WHITE,
    fontSize: 13,
    marginBottom: 6,
    paddingLeft: 8,
  },
  
  // Membership styles
  membershipCard: {
    backgroundColor: CARD,
    borderRadius: 12,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: BORDER,
  },
  membershipType: {
    color: PRIMARY,
    fontSize: 24,
    fontWeight: "800",
    marginBottom: 8,
  },
  membershipStatus: {
    color: "#10b981",
    fontSize: 14,
    marginBottom: 16,
  },
  membershipRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  membershipLabel: { color: MUTED, fontSize: 13 },
  membershipValue: { color: WHITE, fontSize: 13, fontWeight: "600" },
  
  // Support styles
  supportCard: {
    backgroundColor: CARD,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: BORDER,
  },
  supportTitle: {
    color: WHITE,
    fontSize: 16,
    fontWeight: "700",
    marginBottom: 12,
  },
  supportText: {
    color: MUTED,
    fontSize: 13,
    marginBottom: 6,
    lineHeight: 20,
  },

  // BJU Calculator
  bjuPanel: {
    backgroundColor: "#0f0f0f",
    borderBottomWidth: 1,
    borderBottomColor: BORDER,
    padding: 14,
    maxHeight: 460,
  },
  bjuScanBtn: {
    backgroundColor: PRIMARY,
    borderRadius: 12,
    padding: 13,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  bjuScanText: { color: DARK, fontWeight: "700", fontSize: 14 },
  bjuScannedBadge: {
    backgroundColor: "rgba(0,255,135,0.08)",
    borderRadius: 8,
    padding: 8,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(0,255,135,0.2)",
    marginTop: 6,
  },
  bjuFoodItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 9,
    paddingHorizontal: 10,
    borderBottomWidth: 1,
    borderBottomColor: BORDER,
    backgroundColor: CARD,
    borderRadius: 8,
    marginBottom: 2,
  },
  bjuGramBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: "#1a1a1a",
    borderWidth: 1,
    borderColor: BORDER,
  },
  bjuGramBtnActive: { backgroundColor: PRIMARY, borderColor: PRIMARY },
  bjuResult: {
    backgroundColor: CARD,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: BORDER,
  },
  bjuKcalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: BORDER,
  },
  bjuKcalBadge: { flexDirection: "row", alignItems: "baseline" },
  bjuKcalNum: { color: PRIMARY, fontSize: 22, fontWeight: "900" },
  bjuHeaderBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(0,255,135,0.1)",
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: "rgba(0,255,135,0.25)",
  },
  bjuHeaderBtnText: { color: PRIMARY, fontSize: 12, fontWeight: "700" },
  bjuInputBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: "rgba(0,255,135,0.1)",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(0,255,135,0.2)",
  },

  // AI Chat
  aiHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    paddingTop: Platform.OS === "ios" ? IOS_AI_HEADER_TOP : 14,
    backgroundColor: CARD,
    borderBottomWidth: 1,
    borderBottomColor: BORDER,
  },
  aiBotIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: PRIMARY,
    alignItems: "center",
    justifyContent: "center",
  },
  aiHeaderTitle: { color: WHITE, fontSize: 15, fontWeight: "700" },
  aiHeaderSub: { color: PRIMARY, fontSize: 11, marginTop: 1 },
  msgRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 8,
    marginBottom: 4,
  },
  aiBotSmall: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: PRIMARY,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  msgBubble: { maxWidth: "78%", padding: 11, borderRadius: 14 },
  msgUser: {
    backgroundColor: PRIMARY,
    borderBottomRightRadius: 4,
    alignSelf: "flex-end",
  },
  msgAi: {
    backgroundColor: "rgba(255,255,255,0.06)",
    borderWidth: 1,
    borderColor: BORDER,
    borderBottomLeftRadius: 4,
  },
  msgText: { color: WHITE, fontSize: 13, lineHeight: 20 },
  quickRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    padding: 10,
    borderTopWidth: 1,
    borderTopColor: BORDER,
  },
  quickChip: {
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(0,255,135,0.25)",
    backgroundColor: "rgba(0,255,135,0.06)",
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  quickText: { color: PRIMARY, fontSize: 11, fontWeight: "600" },
  inputRow: {
    flexDirection: "row",
    padding: 10,
    gap: 8,
    borderTopWidth: 1,
    borderTopColor: BORDER,
    backgroundColor: DARKER,
  },
  chatInput: {
    flex: 1,
    backgroundColor: "#0d0d0d",
    borderRadius: 12,
    padding: 12,
    color: WHITE,
    borderWidth: 1,
    borderColor: BORDER,
    fontSize: 13,
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: PRIMARY,
    alignItems: "center",
    justifyContent: "center",
  },
  sendIcon: { color: DARK, fontSize: 18, fontWeight: "800" },

  // Wellness Widget
  wellnessRow: {
    flexDirection: "row",
    gap: 10,
    padding: 14,
    paddingBottom: 4,
    backgroundColor: DARK,
    borderBottomWidth: 1,
    borderBottomColor: BORDER,
  },
  wellnessCard: {
    flex: 1,
    backgroundColor: CARD,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: BORDER,
    alignItems: "center",
    gap: 3,
    minHeight: 92,
  },
  wellnessValue: {
    color: WHITE,
    fontSize: 22,
    fontWeight: "800",
    lineHeight: 28,
    marginTop: 2,
  },
  wellnessSub: {
    color: MUTED,
    fontSize: 13,
    fontWeight: "500",
  },
  wellnessLabel: {
    color: MUTED,
    fontSize: 10,
    textAlign: "center",
    lineHeight: 14,
  },
  waterAddBtn: {
    width: 24,
    height: 24,
    borderRadius: 7,
    backgroundColor: PRIMARY,
    alignItems: "center",
    justifyContent: "center",
  },

  // Motivational Quote
  quoteBadge: {
    backgroundColor: "rgba(255,255,255,0.04)",
    borderRadius: 12,
    padding: 12,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
  quoteText: {
    color: WHITE,
    fontSize: 13,
    fontStyle: "italic",
    lineHeight: 20,
    marginBottom: 4,
  },
  quoteAuthor: {
    color: PRIMARY,
    fontSize: 11,
    fontWeight: "600",
  },

  // Search
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: CARD,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: BORDER,
    paddingHorizontal: 12,
    paddingVertical: 2,
    marginBottom: 14,
    gap: 8,
  },
  searchIcon: { fontSize: 14 },
  searchInput: {
    flex: 1,
    color: WHITE,
    fontSize: 14,
    paddingVertical: 10,
  },

  // Tab bar
  tabBar: {
    flexDirection: "row",
    backgroundColor: "#0d0d0d",
    borderTopWidth: 1,
    borderTopColor: BORDER,
    paddingBottom: 4,
  },
  tabItem: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 8,
    position: "relative",
  },
  tabIcon: { fontSize: 18 },
  tabLabel: { color: MUTED, fontSize: 9, marginTop: 1, fontWeight: "500" },
  tabLabelActive: { color: PRIMARY, fontWeight: "700" },
  tabDot: {
    position: "absolute",
    bottom: 2,
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: PRIMARY,
  },

  // Modal
  modalOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0,0,0,0.75)",
    justifyContent: "flex-end",
    zIndex: 9999,
  },
  modal: {
    backgroundColor: "#141414",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    gap: 12,
    borderTopWidth: 1,
    borderColor: BORDER,
    zIndex: 10000,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 4,
  },
  modalTitle: { color: WHITE, fontSize: 18, fontWeight: "800" },
  modalClose: { color: MUTED, fontSize: 20 },
  modalDoneIcon: { fontSize: 48, textAlign: "center" },
  modalDoneTitle: {
    color: PRIMARY,
    fontSize: 22,
    fontWeight: "800",
    textAlign: "center",
  },
  modalDoneText: { color: MUTED, fontSize: 14, textAlign: "center" },

  // ─── Plan Card ───
  planCard: {
    backgroundColor: CARD,
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    borderColor: BORDER,
    position: "relative",
    overflow: "hidden",
  },
  planBadge: {
    position: "absolute",
    top: 12,
    right: 0,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderTopLeftRadius: 8,
    borderBottomLeftRadius: 8,
  },
  planBadgeText: { color: DARK, fontSize: 11, fontWeight: "800" },
  planTitle: { fontSize: 20, fontWeight: "800", marginBottom: 2 },
  planPrice: { fontSize: 28, fontWeight: "900" },
  durationRow: { flexDirection: "row", gap: 8, marginVertical: 12 },
  durationTab: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: "#1a1a1a",
    borderWidth: 1,
    borderColor: "#333",
    alignItems: "center",
  },
  durationLabel: { color: WHITE, fontSize: 12, fontWeight: "700" },
  durationDiscount: { color: PRIMARY, fontSize: 10, fontWeight: "600", marginTop: 1 },
  checkDot: { width: 6, height: 6, borderRadius: 3 },
  planBtn: { padding: 14, borderRadius: 12, alignItems: "center", borderWidth: 1.5 },
  planBtnText: { fontSize: 14, fontWeight: "700" },

  // ─── Feature Rows ───
  featureRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: CARD,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: BORDER,
  },
  featureRowIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  featureRowTitle: { color: WHITE, fontSize: 14, fontWeight: "700", marginBottom: 2 },
  featureRowDesc: { color: MUTED, fontSize: 12, lineHeight: 17 },
  featureBadge: {
    borderRadius: 6,
    borderWidth: 1,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  featureBadgeText: { fontSize: 10, fontWeight: "700" },
  
  // Payment Modal
  paymentPlanCard: {
    backgroundColor: CARD,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: BORDER,
  },
  paymentPlanName: {
    fontSize: 16,
    fontWeight: "800",
  },
  paymentPlanPrice: {
    color: PRIMARY,
    fontSize: 18,
    fontWeight: "700",
    marginTop: 4,
  },
  paymentPlanCheckbox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  paymentPlanFeature: {
    color: MUTED,
    fontSize: 12,
    fontWeight: "600",
    marginVertical: 4,
    marginLeft: 4,
  },
  paymentMethodCard: {
    backgroundColor: CARD,
    borderRadius: 12,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: BORDER,
  },
});

// Register the app component
AppRegistry.registerComponent("main", () => App);

// Wrapper for web compatibility
const AppWrapper = () => {
  if (Platform.OS === "web") {
    return (
      <View style={{ flex: 1, backgroundColor: DARK }}>
        <View style={{ flex: 1 }}>
          <App />
        </View>
      </View>
    );
  }
  return <App />;
};

export default AppWrapper;
