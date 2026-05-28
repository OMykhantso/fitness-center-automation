import React, { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Modal,
  Platform,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  TextInput,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import axios from "axios";
import { useBookings } from "../hooks/useBookings";
import { log, warn, error } from "../logger";

const PRIMARY = "#00ff87";
const DARK = "#0a0a0a";
const CARD = "#161616";
const BORDER = "rgba(255,255,255,0.07)";
const MUTED = "#64748b";
const WHITE = "#f1f5f9";
const DARKER = "#111111";

const SCHEDULE_DAYS = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Нд"];
const FULL_DAYS_MAP = {
  Пн: "Понеділок",
  Вт: "Вівторок",
  Ср: "Середа",
  Чт: "Четвер",
  Пт: "П'ятниця",
  Сб: "Субота",
  Нд: "Неділя",
};
const SCHEDULE_COLORS = ["#10b981", "#ef4444", "#8b5cf6", "#0ea5e9", "#f97316", "#06b6d4", "#ec4899", "#eab308", "#6366f1"];

function formatBookingDate(dateValue) {
  const rawDate = typeof dateValue === "string" ? dateValue.split("T")[0] : "";
  const parts = rawDate.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  let date;
  if (parts) {
    // Parse as UTC to avoid timezone issues
    const year = Number(parts[1]);
    const month = Number(parts[2]);
    const day = Number(parts[3]);
    date = new Date(Date.UTC(year, month - 1, day));
  } else {
    date = new Date(dateValue);
  }

  return date.toLocaleDateString("uk-UA", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
}

export default function ClassesBookingsScreen({ token, apiBase = "http://localhost:3000", onBook }) {
  const [selectedDay, setSelectedDay] = useState(() => {
    const jsDay = new Date().getDay();
    const idx = jsDay === 0 ? 6 : jsDay - 1;
    return SCHEDULE_DAYS[idx] || "Пн";
  });
  const [selectedTraining, setSelectedTraining] = useState(null);
  const [viewMode, setViewMode] = useState("schedule");
  const [searchQuery, setSearchQuery] = useState("");
  const [classes, setClasses] = useState([]);
  const [classesLoading, setClassesLoading] = useState(false);
  const [classesRefreshing, setClassesRefreshing] = useState(false);

  const {
    bookings,
    loading: bookingsLoading,
    cancelBooking,
    refreshBookings,
  } = useBookings({ token, apiBase });

  useEffect(() => {
    fetchClasses();
    const interval = setInterval(fetchClasses, 15000);
    return () => clearInterval(interval);
  }, []);

  const fetchClasses = async () => {
    try {
      setClassesLoading(true);
      const response = await axios.get(`${apiBase}/api/classes`, { timeout: 5000 });
      const items = response.data.classes || [];
      const transformedClasses = items.map((cls, idx) => {
        const schedule = cls.schedule || "";
        const dayMatches = schedule.match(/Пн|Вт|Ср|Чт|Пт|Сб|Нд/g) || [];
        const scheduleTimeMatch = schedule.match(/(\d{1,2}:\d{2})/);
        const rawClassTime = String(cls.time || "").trim();
        const classTimeMatch = rawClassTime.match(/^(\d{1,2}:\d{2})/);
        const classTime = classTimeMatch ? classTimeMatch[1] : (scheduleTimeMatch?.[1] || "09:00");

        return {
          id: cls.id,
          name: cls.name,
          instructor: cls.instructor,
          days: dayMatches.length > 0 ? dayMatches : ["Пн"],
          time: classTime,
          duration: 60,
          capacity: cls.capacity || 20,
          enrolled: Number.isFinite(cls.enrolled) ? cls.enrolled : 0,
          level: cls.level || "Початківець",
          color: SCHEDULE_COLORS[idx % SCHEDULE_COLORS.length],
        };
      });
      setClasses(transformedClasses);
    } catch (error) {
      warn("Failed to load classes from API:", error);
      setClasses([]);
    } finally {
      setClassesLoading(false);
      setClassesRefreshing(false);
    }
  };

  const matchesSearch = (item) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      item.name.toLowerCase().includes(q) ||
      item.instructor.toLowerCase().includes(q) ||
      item.level.toLowerCase().includes(q)
    );
  };

  const dayTrainings = useMemo(
    () => classes.filter((training) => training.days.includes(selectedDay) && matchesSearch(training)).sort((a, b) => a.time.localeCompare(b.time)),
    [classes, selectedDay, searchQuery]
  );

  const filteredClasses = useMemo(
    () => classes.filter(matchesSearch),
    [classes, searchQuery]
  );

  const DetailModal = () => {
    if (!selectedTraining) return null;
    const training = selectedTraining;
    const pct = Math.round((training.enrolled / training.capacity) * 100);

    return (
      <Modal visible transparent animationType="slide" onRequestClose={() => setSelectedTraining(null)}>
        <View style={styles.modalOverlay}>
          <View style={styles.detailCard}>
            <View style={styles.handle} />
            <View style={[styles.colorBar, { backgroundColor: training.color }]} />
            <Text style={styles.detailTitle}>{training.name}</Text>
            <Text style={styles.detailSubtitle}>{training.instructor}</Text>

            <View style={styles.detailGrid}>
              <View style={styles.detailInfoBox}>
                <Text style={styles.detailInfoLabel}>📅 Дні</Text>
                <Text style={styles.detailInfoValue}>{training.days.join(", ")}</Text>
              </View>
              <View style={styles.detailInfoBox}>
                <Text style={styles.detailInfoLabel}>🕐 Час</Text>
                <Text style={styles.detailInfoValue}>{training.time} · {training.duration}хв</Text>
              </View>
            </View>

            <View style={styles.detailInfoBox}>
              <View style={styles.detailRow}>
                <Text style={styles.detailInfoLabel}>Заповненість</Text>
                <Text style={[styles.detailInfoValue, { color: training.enrolled >= training.capacity ? "#ef4444" : WHITE }]}> {training.enrolled}/{training.capacity} · {pct}%</Text>
              </View>
              <View style={styles.progressTrack}>
                <View style={[styles.progressFill, { width: `${Math.min(pct, 100)}%`, backgroundColor: training.enrolled >= training.capacity ? "#ef4444" : training.color }]} />
              </View>
            </View>

            <View style={styles.actionRow}>
              <TouchableOpacity
                style={[styles.actionBtn, { backgroundColor: training.color }]}
                onPress={() => {
                  onBook?.(training.name, training.id, selectedDay);
                  setSelectedTraining(null);
                }}
              >
                <Text style={styles.actionBtnTextDark}>Записатись</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.actionBtn, styles.actionBtnGhost]} onPress={() => setSelectedTraining(null)}>
                <Text style={styles.actionBtnTextMuted}>Закрити</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    );
  };

  return (
    <SafeAreaView style={styles.root}>
      <ScrollView
        style={styles.root}
        contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={classesRefreshing} onRefresh={() => { setClassesRefreshing(true); fetchClasses(); }} tintColor={PRIMARY} />
        }
      >
        <Text style={styles.pageTitle}>📅 Заняття</Text>
        <Text style={styles.pageSubtitle}>Розклад тренувань і твої записи в одному місці</Text>

        <View style={styles.searchBox}>
          <Text style={styles.searchIcon}>🔍</Text>
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            style={styles.searchInput}
            placeholder="Пошук за назвою, тренером..."
            placeholderTextColor={MUTED}
            returnKeyType="search"
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery("")} style={{ padding: 4 }}>
              <Text style={{ color: MUTED, fontSize: 16 }}>✕</Text>
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.viewToggleRow}>
          <View style={styles.viewToggle}>
            {[{ key: "schedule", label: "📅 Розклад" }, { key: "list", label: "☰ Список" }].map((tab) => (
              <TouchableOpacity
                key={tab.key}
                onPress={() => setViewMode(tab.key)}
                style={[styles.viewToggleBtn, viewMode === tab.key && styles.viewToggleBtnActive]}
              >
                <Text style={[styles.viewToggleText, viewMode === tab.key && styles.viewToggleTextActive]}>{tab.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <TouchableOpacity style={styles.refreshBtn} onPress={() => { setClassesRefreshing(true); fetchClasses(); }}>
            <Text style={{ fontSize: 18 }}>{classesLoading ? "⏳" : "🔄"}</Text>
          </TouchableOpacity>
        </View>

        {viewMode === "schedule" && (
          <>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 16 }}>
              {SCHEDULE_DAYS.map((day) => {
                const count = classes.filter((training) => training.days.includes(day)).length;
                const active = selectedDay === day;
                return (
                  <TouchableOpacity
                    key={day}
                    onPress={() => setSelectedDay(day)}
                    style={[styles.dayChip, active && styles.dayChipActive]}
                  >
                    <Text style={[styles.dayChipLabel, active && styles.dayChipLabelActive]}>{FULL_DAYS_MAP[day].slice(0, 3)}</Text>
                    <Text style={[styles.dayChipDay, active && styles.dayChipDayActive]}>{day}</Text>
                    {count > 0 && (
                      <View style={[styles.dayCount, active && styles.dayCountActive]}>
                        <Text style={[styles.dayCountText, active && styles.dayCountTextActive]}>{count}</Text>
                      </View>
                    )}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <View style={styles.sectionHeaderRow}>
              <View style={styles.sectionAccent} />
              <Text style={styles.sectionHeaderText}>{FULL_DAYS_MAP[selectedDay]}</Text>
              <Text style={styles.sectionHeaderCount}>{dayTrainings.length} занять</Text>
            </View>

            {dayTrainings.length === 0 ? (
              <View style={styles.emptyStateCard}>
                <Text style={{ fontSize: 36, marginBottom: 12 }}>🧘</Text>
                <Text style={styles.emptyStateText}>У цей день занять немає</Text>
                <Text style={styles.emptyStateHint}>Оберіть інший день</Text>
              </View>
            ) : (
              dayTrainings.map((training) => {
                const pct = Math.round((training.enrolled / training.capacity) * 100);
                return (
                  <TouchableOpacity
                    key={training.id}
                    onPress={() => setSelectedTraining(training)}
                    style={styles.trainingCard}
                  >
                    <View style={[styles.trainingAccent, { backgroundColor: training.color }]} />
                    <View style={styles.trainingContent}>
                      <View style={styles.trainingTopRow}>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.trainingTitle}>{training.name}</Text>
                          <Text style={styles.trainingInstructor}>👤 {training.instructor}</Text>
                        </View>
                        <View style={styles.trainingTimeBox}>
                          <Text style={[styles.trainingTime, { color: training.color }]}>{training.time}</Text>
                          <Text style={styles.trainingDuration}>{training.duration} хв</Text>
                        </View>
                      </View>
                      <View style={styles.trainingBottomRow}>
                        <View style={{ flex: 1, marginRight: 12 }}>
                          <View style={styles.progressTrackThin}>
                            <View style={[styles.progressFillThin, { width: `${Math.min(pct, 100)}%`, backgroundColor: pct >= 100 ? "#ef4444" : training.color }]} />
                          </View>
                          <Text style={styles.trainingSeats}>{training.enrolled}/{training.capacity} місць · {pct}%</Text>
                        </View>
                        <View style={[styles.levelBadge, { borderColor: training.color + "60", backgroundColor: training.color + "20" }]}>
                          <Text style={[styles.levelBadgeText, { color: training.color }]}>{training.level}</Text>
                        </View>
                      </View>
                    </View>
                  </TouchableOpacity>
                );
              })
            )}
          </>
        )}

        {viewMode === "list" && (
          <>
            <Text style={styles.resultLabel}>
              {searchQuery.trim()
                ? `Знайдено: ${filteredClasses.length} занять`
                : `Усі заняття · ${classes.length} тренувань`}
            </Text>
            {filteredClasses.map((training) => {
              const pct = Math.round((training.enrolled / training.capacity) * 100);
              return (
                <TouchableOpacity
                  key={training.id}
                  onPress={() => setSelectedTraining(training)}
                  style={styles.trainingCard}
                >
                  <View style={[styles.trainingAccent, { backgroundColor: training.color }]} />
                  <View style={styles.trainingContent}>
                    <View style={styles.trainingTopRow}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.trainingTitleSmall}>{training.name}</Text>
                        <Text style={styles.trainingInstructorSmall}>👤 {training.instructor}</Text>
                        <Text style={styles.trainingMetaSmall}>📅 {training.days.join(", ")} · {training.time} · {training.duration}хв</Text>
                      </View>
                      <View style={[styles.levelBadgeSmall, { borderColor: training.color + "60", backgroundColor: training.color + "20" }]}>
                        <Text style={[styles.levelBadgeTextSmall, { color: training.color }]}>{training.level}</Text>
                      </View>
                    </View>
                    <View style={{ marginTop: 10 }}>
                      <View style={styles.progressTrackThin}>
                        <View style={[styles.progressFillThin, { width: `${Math.min(pct, 100)}%`, backgroundColor: pct >= 100 ? "#ef4444" : training.color }]} />
                      </View>
                      <View style={styles.trainingSeatsRow}>
                        <Text style={styles.trainingSeatsSmall}>{training.enrolled}/{training.capacity} місць</Text>
                        <Text style={styles.trainingSeatsSmall}>{pct}%</Text>
                      </View>
                    </View>
                  </View>
                </TouchableOpacity>
              );
            })}
          </>
        )}

        <BookingsBlock
          token={token}
          bookings={bookings}
          loading={bookingsLoading}
          refreshBookings={refreshBookings}
          cancelBooking={cancelBooking}
        />
      </ScrollView>
      <DetailModal />
    </SafeAreaView>
  );
}

function BookingsBlock({ token, bookings, loading, refreshBookings, cancelBooking }) {
  return (
    <View style={{ marginTop: 24 }}>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
        <View>
          <Text style={styles.sectionTitle}>🔖 Мої записи</Text>
          <Text style={styles.sectionSubtitle}>Усі твої бронювання в цьому ж екрані</Text>
        </View>
        <TouchableOpacity onPress={refreshBookings} style={{ paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, borderWidth: 1, borderColor: BORDER, backgroundColor: CARD }}>
          <Text style={{ color: WHITE, fontSize: 13, fontWeight: "600" }}>{loading ? "⏳" : "🔄"}</Text>
        </TouchableOpacity>
      </View>
      {bookings.map((booking) => (
        <View key={booking.id} style={styles.bookingCard}>
          <View style={styles.bookingLeft}>
            <Text style={styles.bookingDate}>{booking.date}</Text>
            <Text style={styles.bookingTime}>{booking.time}</Text>
          </View>
          <View style={{ flex: 1, marginLeft: 14 }}>
            <Text style={styles.bookingClass}>{booking.class}</Text>
            <Text style={styles.bookingTrainer}>👤 {booking.trainer}</Text>
            <View style={[styles.statusBadge, booking.status === "confirmed" ? styles.statusConfirmed : styles.statusPending]}>
              <Text style={[styles.statusText, { color: booking.status === "confirmed" ? PRIMARY : "#f59e0b" }]}>
                {booking.status === "confirmed" ? "✓ Підтверджено" : "⏳ Очікує"}
              </Text>
            </View>
          </View>
          <TouchableOpacity style={styles.cancelBtn} onPress={() => cancelBooking(booking.id)}>
            <Text style={styles.cancelText}>✕</Text>
          </TouchableOpacity>
        </View>
      ))}
      {!loading && bookings.length === 0 && (
        <View style={styles.emptyBox}>
          <Text style={styles.emptyText}>{token ? "У вас ще немає бронювань" : "Увійдіть щоб побачити бронювання"}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: DARK },
  pageTitle: { color: WHITE, fontSize: 26, fontWeight: "900", marginBottom: 4 },
  pageSubtitle: { color: MUTED, fontSize: 13, marginBottom: 16 },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: CARD,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: BORDER,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 14,
  },
  searchIcon: { marginRight: 10, fontSize: 16 },
  searchInput: { flex: 1, color: WHITE, fontSize: 14 },
  viewToggleRow: { flexDirection: "row", gap: 10, alignItems: "center", marginBottom: 20 },
  viewToggle: { flex: 1, flexDirection: "row", backgroundColor: "#1a1a1a", borderRadius: 10, padding: 3 },
  viewToggleBtn: { flex: 1, paddingVertical: 7, borderRadius: 8, alignItems: "center" },
  viewToggleBtnActive: { backgroundColor: PRIMARY },
  viewToggleText: { color: MUTED, fontWeight: "600", fontSize: 13 },
  viewToggleTextActive: { color: DARK },
  refreshBtn: { padding: 8, backgroundColor: "#1a1a1a", borderRadius: 10, borderWidth: 1, borderColor: PRIMARY },
  dayChip: {
    alignItems: "center",
    marginRight: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: BORDER,
    minWidth: 60,
  },
  dayChipActive: { backgroundColor: PRIMARY, borderColor: PRIMARY },
  dayChipLabel: { color: MUTED, fontSize: 11, marginBottom: 2 },
  dayChipLabelActive: { color: DARK },
  dayChipDay: { color: WHITE, fontWeight: "700", fontSize: 15 },
  dayChipDayActive: { color: DARK },
  dayCount: { marginTop: 4, backgroundColor: "#222", borderRadius: 10, paddingHorizontal: 6, paddingVertical: 1 },
  dayCountActive: { backgroundColor: "rgba(0,0,0,0.2)" },
  dayCountText: { color: PRIMARY, fontSize: 10, fontWeight: "700" },
  dayCountTextActive: { color: DARK },
  sectionHeaderRow: { flexDirection: "row", alignItems: "center", marginBottom: 14 },
  sectionAccent: { width: 3, height: 18, backgroundColor: PRIMARY, borderRadius: 2, marginRight: 8 },
  sectionHeaderText: { color: WHITE, fontSize: 16, fontWeight: "700" },
  sectionHeaderCount: { color: MUTED, fontSize: 13, marginLeft: 8 },
  emptyStateCard: { alignItems: "center", padding: 40, backgroundColor: CARD, borderRadius: 16, borderWidth: 1, borderColor: BORDER },
  emptyStateText: { color: MUTED, fontSize: 15, textAlign: "center" },
  emptyStateHint: { color: "#333", fontSize: 13, marginTop: 4 },
  trainingCard: { backgroundColor: CARD, borderRadius: 14, marginBottom: 12, overflow: "hidden", borderWidth: 1, borderColor: BORDER },
  trainingAccent: { height: 3 },
  trainingContent: { padding: 14 },
  trainingTopRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 6 },
  trainingTitle: { color: WHITE, fontSize: 16, fontWeight: "700" },
  trainingInstructor: { color: MUTED, fontSize: 13, marginTop: 2 },
  trainingTimeBox: { alignItems: "flex-end" },
  trainingTime: { fontSize: 17, fontWeight: "800" },
  trainingDuration: { color: MUTED, fontSize: 11, marginTop: 2 },
  trainingBottomRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 8 },
  progressTrackThin: { height: 4, backgroundColor: "#222", borderRadius: 2 },
  progressFillThin: { height: 4, borderRadius: 2 },
  trainingSeats: { color: MUTED, fontSize: 11, marginTop: 3 },
  levelBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, borderWidth: 1 },
  levelBadgeText: { fontSize: 11, fontWeight: "600" },
  resultLabel: { color: MUTED, fontSize: 13, marginBottom: 14 },
  trainingTitleSmall: { color: WHITE, fontSize: 15, fontWeight: "700" },
  trainingInstructorSmall: { color: MUTED, fontSize: 12, marginTop: 2 },
  trainingMetaSmall: { color: MUTED, fontSize: 12, marginTop: 1 },
  levelBadgeSmall: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8, borderWidth: 1, marginLeft: 8 },
  levelBadgeTextSmall: { fontSize: 10, fontWeight: "600" },
  trainingSeatsRow: { flexDirection: "row", justifyContent: "space-between", marginTop: 4 },
  trainingSeatsSmall: { color: MUTED, fontSize: 11 },
  sectionTitle: { color: WHITE, fontSize: 20, fontWeight: "900", marginBottom: 4 },
  sectionSubtitle: { color: MUTED, fontSize: 13, marginBottom: 14 },
  bookingCard: { flexDirection: "row", alignItems: "flex-start", backgroundColor: DARKER, borderRadius: 16, padding: 14, borderWidth: 1, borderColor: BORDER, marginBottom: 12 },
  bookingLeft: { width: 72 },
  bookingDate: { color: PRIMARY, fontSize: 12, fontWeight: "700", marginBottom: 4 },
  bookingTime: { color: WHITE, fontSize: 18, fontWeight: "800" },
  bookingClass: { color: WHITE, fontSize: 15, fontWeight: "700", marginBottom: 4 },
  bookingTrainer: { color: MUTED, fontSize: 12, marginBottom: 6 },
  statusBadge: { borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3, alignSelf: "flex-start" },
  statusConfirmed: { backgroundColor: "rgba(0,255,135,0.1)" },
  statusPending: { backgroundColor: "rgba(245,158,11,0.1)" },
  statusText: { fontSize: 11, fontWeight: "600" },
  cancelBtn: { padding: 8 },
  cancelText: { color: "#475569", fontSize: 16 },
  emptyBox: { padding: 40, alignItems: "center" },
  emptyText: { color: MUTED, fontSize: 16, textAlign: "center" },
  modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.7)", justifyContent: "flex-end" },
  detailCard: { backgroundColor: CARD, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, paddingBottom: 40 },
  handle: { width: 40, height: 4, backgroundColor: "#333", borderRadius: 2, alignSelf: "center", marginBottom: 20 },
  colorBar: { height: 4, borderRadius: 2, marginBottom: 16 },
  detailTitle: { color: WHITE, fontSize: 22, fontWeight: "700", marginBottom: 4 },
  detailSubtitle: { color: MUTED, fontSize: 14, marginBottom: 16 },
  detailGrid: { flexDirection: "row", flexWrap: "wrap", gap: 12, marginBottom: 16 },
  detailInfoBox: { backgroundColor: "#1a1a1a", borderRadius: 10, padding: 12, flex: 1, marginBottom: 12 },
  detailInfoLabel: { color: MUTED, fontSize: 11 },
  detailInfoValue: { color: WHITE, fontSize: 13, fontWeight: "600", marginTop: 4 },
  detailRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 8 },
  progressTrack: { height: 6, backgroundColor: "#333", borderRadius: 3 },
  progressFill: { height: 6, borderRadius: 3 },
  actionRow: { flexDirection: "row", gap: 12 },
  actionBtn: { flex: 1, padding: 14, borderRadius: 12, alignItems: "center" },
  actionBtnTextDark: { color: "#000", fontWeight: "700", fontSize: 15 },
  actionBtnGhost: { backgroundColor: "#1a1a1a", borderWidth: 1, borderColor: "#333" },
  actionBtnTextMuted: { color: MUTED, fontWeight: "600", fontSize: 15 },
});
