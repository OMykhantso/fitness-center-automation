import React, { useState, useEffect, useCallback } from "react";
import {
  ScrollView,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Alert,
  Modal,
  TextInput,
  FlatList,
  Switch,
  SafeAreaView,
} from "react-native";
import axios from "axios";
import { MaterialCommunityIcons } from "@expo/vector-icons";

const PRIMARY = "#00ff87";
const DARK = "#0a0a0a";
const DARKER = "#111111";
const CARD = "#161616";
const BORDER = "rgba(255,255,255,0.07)";
const WHITE = "#f1f5f9";
const MUTED = "#64748b";

const TrainerScreen = ({ token, apiBase }) => {
  const API_BASE = apiBase || "http://localhost:3000"; // Fallback
  const [activeTab, setActiveTab] = useState("dashboard");
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Dashboard Data
  const [stats, setStats] = useState({
    totalClients: 0,
    plannedSessions: 0,
    completedSessions: 0,
    activePlans: 0,
  });

  // Clients
  const [clients, setClients] = useState([]);
  const [showAddClient, setShowAddClient] = useState(false);
  const [availableClients, setAvailableClients] = useState([]);
  const [loadingAvailableClients, setLoadingAvailableClients] = useState(false);
  const [clientSearch, setClientSearch] = useState("");
  const [selectedAvailableClient, setSelectedAvailableClient] = useState(null);

  // Sessions
  const [sessions, setSessions] = useState([]);
  const [showSessionModal, setShowSessionModal] = useState(false);
  const [sessionForm, setSessionForm] = useState({
    clientId: "",
    title: "",
    description: "",
    type: "PERSONAL",
    scheduledAt: "",
    duration: "60",
    notes: "",
  });

  // Classes
  const [trainerClasses, setTrainerClasses] = useState([]);
  const [attendanceModalVisible, setAttendanceModalVisible] = useState(false);
  const [selectedSessionForAttendance, setSelectedSessionForAttendance] = useState(null);
  const [attendanceForm, setAttendanceForm] = useState({
    clientId: "",
    attended: true,
    notes: "",
  });

  // Plans
  const [plans, setPlans] = useState([]);
  const [selectedClient, setSelectedClient] = useState(null);
  const [showPlanModal, setShowPlanModal] = useState(false);
  const [showPlanDetailsModal, setShowPlanDetailsModal] = useState(false);
  const [selectedPlanForView, setSelectedPlanForView] = useState(null);
  const [editingPlanId, setEditingPlanId] = useState(null);
  const [availableExercises, setAvailableExercises] = useState([]);
  const [loadingExercises, setLoadingExercises] = useState(false);
  const [planForm, setPlanForm] = useState({
    clientId: "",
    name: "",
    description: "",
    level: "Beginner",
    durationWeeks: "4",
    goal: "",
    exercises: [
      {
        exerciseId: "",
        sets: "3",
        reps: "10",
        weight: "",
        duration: "",
        restTime: "60",
        day: "1",
        order: "0",
        notes: "",
      },
    ],
  });

  // Load data
  useEffect(() => {
    loadData();
  }, [activeTab]);

  const loadData = async () => {
    setLoading(true);
    try {
      switch (activeTab) {
        case "dashboard":
          await loadStats();
          break;
        case "classes":
          await loadTrainerClasses();
          break;
        case "clients":
          await loadClients();
          break;
        case "sessions":
          await loadSessions();
          break;
        case "plans":
          await loadPlans();
          break;
      }
    } catch (err) {
      console.error("Error loading data:", err);
    } finally {
      setLoading(false);
    }
  };

  const loadStats = async () => {
    try {
      const res = await axios.get(`${API_BASE}/api/trainer/stats`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.data.success) {
        setStats(res.data.data);
      }
    } catch (err) {
      console.error("Failed to load stats", err);
    }
  };

  const loadClients = async () => {
    try {
      const res = await axios.get(`${API_BASE}/api/trainer/clients`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.data.success) {
        setClients(res.data.data);
      }
    } catch (err) {
      console.error("Failed to load clients", err);
    }
  };

  const loadAvailableClients = async () => {
    setLoadingAvailableClients(true);
    try {
      const res = await axios.get(`${API_BASE}/api/trainer/available-clients`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.data.success) {
        setAvailableClients(res.data.data || []);
      }
    } catch (err) {
      console.error("Failed to load available clients", err);
      Alert.alert("Помилка", "Не вдалося завантажити доступних клієнтів");
    } finally {
      setLoadingAvailableClients(false);
    }
  };

  const loadExercises = async () => {
    setLoadingExercises(true);
    try {
      const res = await axios.get(`${API_BASE}/api/trainer/exercises`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.data.success) {
        setAvailableExercises(res.data.data || []);
      }
    } catch (err) {
      console.error("Failed to load exercises", err);
      Alert.alert("Помилка", "Не вдалося завантажити вправи");
    } finally {
      setLoadingExercises(false);
    }
  };

  const loadSessions = async () => {
    try {
      const res = await axios.get(`${API_BASE}/api/trainer/sessions`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.data.success) {
        setSessions(res.data.data);
      }
    } catch (err) {
      console.error("Failed to load sessions", err);
    }
  };

  const loadTrainerClasses = async () => {
    try {
      const res = await axios.get(`${API_BASE}/api/trainer/classes`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.data.success) {
        setTrainerClasses(res.data.data || []);
      }
    } catch (err) {
      console.error("Failed to load trainer classes", err);
      Alert.alert("Помилка", "Не вдалося завантажити заняття тренера");
    }
  };

  const loadPlans = async () => {
    try {
      if (!selectedClient) {
        if (clients.length > 0) {
          setSelectedClient(clients[0]);
          await loadPlansForClient(clients[0].clientId);
        }
        return;
      }
      await loadPlansForClient(selectedClient.clientId);
    } catch (err) {
      console.error("Failed to load plans", err);
    }
  };

  const loadPlansForClient = async (clientId) => {
    try {
      const res = await axios.get(`${API_BASE}/api/trainer/plans/${clientId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.data.success) {
        const plans = (res.data.data || []).map(plan => ({
          ...plan,
          isActive: plan.isActive === true || plan.isActive === 1 || plan.isActive === "true" || plan.isActive === "1"
        }));
        setPlans(plans);
      }
    } catch (err) {
      console.error("Failed to load plans", err);
      Alert.alert("Помилка", "Не вдалося завантажити плани");
    }
  };

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadData().finally(() => setRefreshing(false));
  }, [activeTab]);

  const addClient = async () => {
    if (!selectedAvailableClient?.id) {
      Alert.alert("Виберіть клієнта зі списку");
      return;
    }
    try {
      const res = await axios.post(
        `${API_BASE}/api/trainer/clients`,
        { clientId: selectedAvailableClient.id },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (res.data.success) {
        Alert.alert("Клієнта успішно додано!");
        setSelectedAvailableClient(null);
        setClientSearch("");
        setShowAddClient(false);
        loadClients();
      }
    } catch (err) {
      Alert.alert("Помилка", err.response?.data?.error || "Не вдалося додати клієнта");
    }
  };

  const createSession = async () => {
    if (!sessionForm.clientId || !sessionForm.title || !sessionForm.scheduledAt) {
      Alert.alert("Заповніть клієнта, назву та дату");
      return;
    }
    try {
      const res = await axios.post(
        `${API_BASE}/api/trainer/sessions`,
        {
          clientId: sessionForm.clientId,
          title: sessionForm.title,
          description: sessionForm.description,
          type: sessionForm.type,
          scheduledAt: sessionForm.scheduledAt,
          duration: Number(sessionForm.duration) || null,
          notes: sessionForm.notes,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (res.data.success) {
        Alert.alert("Сесію створено");
        setShowSessionModal(false);
        setSessionForm({
          clientId: "",
          title: "",
          description: "",
          type: "PERSONAL",
          scheduledAt: "",
          duration: "60",
          notes: "",
        });
        loadSessions();
      }
    } catch (err) {
      Alert.alert("Помилка", err.response?.data?.error || "Не вдалося створити сесію");
    }
  };

  const openAttendance = (session) => {
    setSelectedSessionForAttendance(session);
    setAttendanceForm({
      clientId: session.clientId,
      attended: true,
      notes: "",
    });
    setAttendanceModalVisible(true);
  };

  const saveAttendance = async () => {
    if (!selectedSessionForAttendance) return;
    try {
      const res = await axios.post(
        `${API_BASE}/api/trainer/sessions/${selectedSessionForAttendance.id}/attendance`,
        {
          clientId: attendanceForm.clientId,
          attended: attendanceForm.attended,
          notes: attendanceForm.notes,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (res.data.success) {
        Alert.alert("Відвідування оновлено");
        setAttendanceModalVisible(false);
        setSelectedSessionForAttendance(null);
        loadSessions();
      }
    } catch (err) {
      Alert.alert("Помилка", err.response?.data?.error || "Не вдалося відмітити відвідування");
    }
  };

  const openPlanModal = async (client) => {
    setSelectedClient(client);
    setPlanForm((current) => ({ ...current, clientId: client.clientId }));
    setShowPlanModal(true);
    await loadExercises();
  };

  const addPlanExerciseRow = () => {
    setPlanForm((current) => ({
      ...current,
      exercises: [
        ...current.exercises,
        {
          exerciseId: "",
          sets: "3",
          reps: "10",
          weight: "",
          duration: "",
          restTime: "60",
          day: String(current.exercises.length + 1),
          order: String(current.exercises.length),
          notes: "",
        },
      ],
    }));
  };

  const updatePlanExerciseRow = (index, field, value) => {
    setPlanForm((current) => {
      const nextExercises = [...current.exercises];
      nextExercises[index] = { ...nextExercises[index], [field]: value };
      return { ...current, exercises: nextExercises };
    });
  };

  const createPlan = async () => {
    if (!planForm.clientId || !planForm.name) {
      Alert.alert("Виберіть клієнта і введіть назву плану");
      return;
    }

    const exercisesPayload = planForm.exercises
      .filter((exercise) => exercise.exerciseId)
      .map((exercise, index) => ({
        exerciseId: exercise.exerciseId,
        sets: Number(exercise.sets) || 3,
        reps: Number(exercise.reps) || 10,
        weight: exercise.weight ? Number(exercise.weight) : undefined,
        duration: exercise.duration ? Number(exercise.duration) : undefined,
        restTime: exercise.restTime ? Number(exercise.restTime) : undefined,
        day: Number(exercise.day) || 1,
        order: Number(exercise.order) || index,
        notes: exercise.notes,
      }));

    if (exercisesPayload.length === 0) {
      Alert.alert("Додайте хоча б одну вправу до плану");
      return;
    }

    try {
      const res = await axios.post(
        `${API_BASE}/api/trainer/plans`,
        {
          clientId: planForm.clientId,
          name: planForm.name,
          description: planForm.description,
          level: planForm.level,
          durationWeeks: Number(planForm.durationWeeks) || 4,
          goal: planForm.goal,
          exercises: exercisesPayload,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (res.data.success) {
        Alert.alert("План створено");
        setShowPlanModal(false);
        setPlanForm({
          clientId: "",
          name: "",
          description: "",
          level: "Beginner",
          durationWeeks: "4",
          goal: "",
          exercises: [
            {
              exerciseId: "",
              sets: "3",
              reps: "10",
              weight: "",
              duration: "",
              restTime: "60",
              day: "1",
              order: "0",
              notes: "",
            },
          ],
        });
        if (selectedClient?.clientId) {
          loadPlansForClient(selectedClient.clientId);
        }
      }
    } catch (err) {
      Alert.alert("Помилка", err.response?.data?.error || "Не вдалося створити план");
    }
  };

  const removeTrainerClient = async (clientId) => {
    Alert.alert(
      "Видалити клієнта?",
      "Ви впевнені? Цю дію неможливо скасувати.",
      [
        { text: "Скасувати", style: "cancel" },
        {
          text: "Видалити",
          style: "destructive",
          onPress: async () => {
            try {
              const res = await axios.delete(`${API_BASE}/api/trainer/clients/${clientId}`, {
                headers: { Authorization: `Bearer ${token}` },
              });
              if (res.data.success) {
                Alert.alert("Успіх", "Клієнта видалено");
                loadClients();
              }
            } catch (err) {
              Alert.alert("Помилка", err.response?.data?.error || "Не вдалося видалити клієнта");
            }
          }
        }
      ]
    );
  };

  const editPlan = async (plan) => {
    setEditingPlanId(plan.id);
    setPlanForm({
      clientId: plan.clientId,
      name: plan.name,
      description: plan.description || "",
      level: plan.level || "Beginner",
      durationWeeks: String(plan.durationWeeks || 4),
      goal: plan.goal || "",
      exercises: (plan.exercises || []).map((ex) => ({
        exerciseId: ex.exerciseId,
        sets: String(ex.sets || 3),
        reps: String(ex.reps || 10),
        weight: ex.weight ? String(ex.weight) : "",
        duration: ex.duration ? String(ex.duration) : "",
        restTime: String(ex.restTime || 60),
        day: String(ex.day || 1),
        order: String(ex.order || 0),
        notes: ex.notes || "",
      })),
    });
    setShowPlanModal(true);
  };

  const savePlan = async () => {
    if (!planForm.clientId || !planForm.name) {
      Alert.alert("Виберіть клієнта і введіть назву плану");
      return;
    }

    const exercisesPayload = planForm.exercises
      .filter((exercise) => exercise.exerciseId)
      .map((exercise, index) => ({
        exerciseId: exercise.exerciseId,
        sets: Number(exercise.sets) || 3,
        reps: Number(exercise.reps) || 10,
        weight: exercise.weight ? Number(exercise.weight) : undefined,
        duration: exercise.duration ? Number(exercise.duration) : undefined,
        restTime: exercise.restTime ? Number(exercise.restTime) : undefined,
        day: Number(exercise.day) || 1,
        order: Number(exercise.order) || index,
        notes: exercise.notes,
      }));

    if (exercisesPayload.length === 0) {
      Alert.alert("Додайте хоча б одну вправу до плану");
      return;
    }

    try {
      if (editingPlanId) {
        // Update existing plan
        const res = await axios.put(
          `${API_BASE}/api/trainer/plans/${editingPlanId}`,
          {
            name: planForm.name,
            description: planForm.description,
            level: planForm.level,
            durationWeeks: Number(planForm.durationWeeks) || 4,
            goal: planForm.goal,
            exercises: exercisesPayload,
          },
          { headers: { Authorization: `Bearer ${token}` } }
        );

        if (res.data.success) {
          Alert.alert("План оновлено");
          resetPlanForm();
          if (selectedClient?.clientId) {
            loadPlansForClient(selectedClient.clientId);
          }
        }
      } else {
        // Create new plan
        const res = await axios.post(
          `${API_BASE}/api/trainer/plans`,
          {
            clientId: planForm.clientId,
            name: planForm.name,
            description: planForm.description,
            level: planForm.level,
            durationWeeks: Number(planForm.durationWeeks) || 4,
            goal: planForm.goal,
            exercises: exercisesPayload,
          },
          { headers: { Authorization: `Bearer ${token}` } }
        );

        if (res.data.success) {
          Alert.alert("План створено");
          resetPlanForm();
          if (selectedClient?.clientId) {
            loadPlansForClient(selectedClient.clientId);
          }
        }
      }
    } catch (err) {
      Alert.alert("Помилка", err.response?.data?.error || "Не вдалося зберегти план");
    }
  };

  const resetPlanForm = () => {
    setShowPlanModal(false);
    setEditingPlanId(null);
    setPlanForm({
      clientId: "",
      name: "",
      description: "",
      level: "Beginner",
      durationWeeks: "4",
      goal: "",
      exercises: [
        {
          exerciseId: "",
          sets: "3",
          reps: "10",
          weight: "",
          duration: "",
          restTime: "60",
          day: "1",
          order: "0",
          notes: "",
        },
      ],
    });
  };

  const deletePlan = async (planId) => {
    Alert.alert(
      "Видалити план?",
      "Ця дія не може бути скасована",
      [
        { text: "Скасувати", onPress: () => {}, style: "cancel" },
        {
          text: "Видалити",
          onPress: async () => {
            try {
              const res = await axios.delete(`${API_BASE}/api/trainer/plans/${planId}`, {
                headers: { Authorization: `Bearer ${token}` },
              });
              if (res.data.success) {
                Alert.alert("План видалено");
                if (selectedClient?.clientId) {
                  loadPlansForClient(selectedClient.clientId);
                }
              }
            } catch (err) {
              Alert.alert("Помилка", err.response?.data?.error || "Не вдалося видалити план");
            }
          },
          style: "destructive",
        },
      ]
    );
  };

  // ── DASHBOARD TAB ──
  const renderDashboard = () => (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      <Text style={styles.title}>📊 Дашборд</Text>

      <View style={styles.statsGrid}>
        <TouchableOpacity
          style={styles.statCard}
          onPress={() => setActiveTab("clients")}
        >
          <MaterialCommunityIcons name="account-multiple" size={32} color={PRIMARY} />
          <Text style={styles.statNumber}>{stats.totalClients}</Text>
          <Text style={styles.statLabel}>Клієнти</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.statCard}
          onPress={() => setActiveTab("sessions")}
        >
          <MaterialCommunityIcons name="calendar-check" size={32} color={PRIMARY} />
          <Text style={styles.statNumber}>{stats.plannedSessions}</Text>
          <Text style={styles.statLabel}>Заплановані</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.statCard}
          onPress={() => setActiveTab("sessions")}
        >
          <MaterialCommunityIcons name="check-circle" size={32} color={PRIMARY} />
          <Text style={styles.statNumber}>{stats.completedSessions}</Text>
          <Text style={styles.statLabel}>Завершені</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.statCard}
          onPress={() => setActiveTab("plans")}
        >
          <MaterialCommunityIcons name="dumbbell" size={32} color={PRIMARY} />
          <Text style={styles.statNumber}>{stats.activePlans}</Text>
          <Text style={styles.statLabel}>Плани</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );

  // ── CLIENTS TAB ──
  const renderClients = () => (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>👥 Клієнти</Text>
        <TouchableOpacity
          style={styles.addBtn}
          onPress={() => {
            setShowAddClient(true);
            setSelectedAvailableClient(null);
            setClientSearch("");
            loadAvailableClients();
          }}
        >
          <MaterialCommunityIcons name="plus" size={24} color={DARK} />
        </TouchableOpacity>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color={PRIMARY} style={styles.loader} />
      ) : clients.length === 0 ? (
        <View style={styles.emptyState}>
          <MaterialCommunityIcons name="account-search" size={48} color={MUTED} />
          <Text style={styles.emptyText}>Ще немає клієнтів</Text>
        </View>
      ) : (
        <FlatList
          data={clients}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <View style={styles.clientCard}>
              <View style={styles.clientInfo}>
                <Text style={styles.clientName}>{item.client.name}</Text>
                <Text style={styles.clientEmail}>{item.client.email}</Text>
                <View style={styles.membershipBadge}>
                  <Text style={styles.membershipText}>
                    {item.client.membershipType}
                  </Text>
                </View>
              </View>
              <View style={styles.clientAction}>
                <TouchableOpacity
                  onPress={() => removeTrainerClient(item.clientId)}
                  style={styles.clientRemoveBtn}
                >
                  <MaterialCommunityIcons name="account-remove" size={22} color="#ff6b6b" />
                </TouchableOpacity>
              </View>
            </View>
          )}
          contentContainerStyle={styles.listContent}
        />
      )}

      {/* Add Client Modal */}
      <Modal visible={showAddClient} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modal}>
            <Text style={styles.modalTitle}>Додати нового клієнта</Text>

            <TextInput
              style={styles.input}
              placeholder="Пошук клієнта (ім'я або email)"
              placeholderTextColor={MUTED}
              value={clientSearch}
              onChangeText={setClientSearch}
            />

            {loadingAvailableClients ? (
              <ActivityIndicator size="small" color={PRIMARY} style={styles.loader} />
            ) : (
              <FlatList
                style={styles.availableClientsList}
                data={availableClients.filter((c) => {
                  const q = clientSearch.trim().toLowerCase();
                  if (!q) return true;
                  return (
                    (c.name || "").toLowerCase().includes(q) ||
                    (c.email || "").toLowerCase().includes(q)
                  );
                })}
                keyExtractor={(item) => item.id}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator
                ListEmptyComponent={
                  <View style={styles.availableClientsEmpty}>
                    <Text style={styles.availableClientsEmptyText}>
                      Клієнтів не знайдено
                    </Text>
                  </View>
                }
                renderItem={({ item }) => {
                  const isSelected = selectedAvailableClient?.id === item.id;
                  return (
                    <TouchableOpacity
                      style={[
                        styles.availableClientItem,
                        isSelected && styles.availableClientItemSelected,
                      ]}
                      onPress={() => setSelectedAvailableClient(item)}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={styles.availableClientName}>{item.name || "Без імені"}</Text>
                        <Text style={styles.availableClientEmail}>{item.email}</Text>
                      </View>
                      {isSelected && (
                        <MaterialCommunityIcons name="check-circle" size={20} color={PRIMARY} />
                      )}
                    </TouchableOpacity>
                  );
                }}
              />
            )}

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalBtn, { backgroundColor: CARD }]}
                onPress={() => {
                  setShowAddClient(false);
                  setSelectedAvailableClient(null);
                  setClientSearch("");
                }}
              >
                <Text style={[styles.modalBtnText, { color: MUTED }]}>Скасувати</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.modalBtn, { backgroundColor: PRIMARY }]}
                onPress={addClient}
              >
                <Text style={[styles.modalBtnText, { color: DARK }]}>Додати</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );

  // ── SESSIONS TAB ──
  const renderSessions = () => (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      <Text style={styles.title}>📅 Сесії</Text>

      {loading ? (
        <ActivityIndicator size="large" color={PRIMARY} style={styles.loader} />
      ) : sessions.length === 0 ? (
        <View style={styles.emptyState}>
          <MaterialCommunityIcons name="calendar-search" size={48} color={MUTED} />
          <Text style={styles.emptyText}>Немає запланованих сесій</Text>
        </View>
      ) : (
        sessions.map((session) => (
          <View key={session.id} style={styles.sessionCard}>
            <View style={styles.sessionHeader}>
              <Text style={styles.sessionTitle}>{session.title}</Text>
              <View
                style={[
                  styles.sessionBadge,
                  {
                    backgroundColor:
                      session.status === "SCHEDULED"
                        ? "rgba(0,255,135,0.2)"
                        : "rgba(100,100,100,0.2)",
                  },
                ]}
              >
                <Text style={styles.sessionBadgeText}>{session.status}</Text>
              </View>
            </View>

            <View style={styles.sessionDetails}>
              <View style={styles.detailRow}>
                <MaterialCommunityIcons name="account" size={18} color={MUTED} />
                <Text style={styles.detailText}>{session.client.name}</Text>
              </View>
              <View style={styles.detailRow}>
                <MaterialCommunityIcons name="clock" size={18} color={MUTED} />
                <Text style={styles.detailText}>
                  {new Date(session.scheduledAt).toLocaleString()}
                </Text>
              </View>
              <View style={styles.detailRow}>
                <MaterialCommunityIcons name="dumbbell" size={18} color={MUTED} />
                <Text style={styles.detailText}>{session.type}</Text>
              </View>
            </View>

            <TouchableOpacity style={styles.sessionAction} onPress={() => openAttendance(session)}>
              <Text style={styles.actionLink}>Відмітити відвідування →</Text>
            </TouchableOpacity>
          </View>
        ))
      )}

      <TouchableOpacity
        style={[styles.floatingActionButton, { marginTop: 12 }]}
        onPress={() => setShowSessionModal(true)}
      >
        <MaterialCommunityIcons name="plus" size={24} color={DARK} />
        <Text style={styles.floatingActionText}>Створити сесію</Text>
      </TouchableOpacity>

      <Modal visible={showSessionModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <ScrollView contentContainerStyle={styles.modalScroll}>
            <View style={styles.modal}>
              <Text style={styles.modalTitle}>Нова тренувальна сесія</Text>

              <Text style={styles.modalLabel}>Клієнт</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.clientTabs}>
                {clients.map((client) => (
                  <TouchableOpacity
                    key={client.id}
                    style={[
                      styles.clientTab,
                      sessionForm.clientId === client.clientId && styles.clientTabActive,
                    ]}
                    onPress={() => setSessionForm((current) => ({ ...current, clientId: client.clientId }))}
                  >
                    <Text style={[styles.clientTabText, sessionForm.clientId === client.clientId && styles.clientTabTextActive]}>
                      {client.client.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              <TextInput style={styles.input} placeholder="Назва сесії" placeholderTextColor={MUTED} value={sessionForm.title} onChangeText={(value) => setSessionForm((current) => ({ ...current, title: value }))} />
              <TextInput style={styles.input} placeholder="Опис" placeholderTextColor={MUTED} value={sessionForm.description} onChangeText={(value) => setSessionForm((current) => ({ ...current, description: value }))} />
              <TextInput style={styles.input} placeholder="Дата та час (YYYY-MM-DDTHH:MM)" placeholderTextColor={MUTED} value={sessionForm.scheduledAt} onChangeText={(value) => setSessionForm((current) => ({ ...current, scheduledAt: value }))} />
              <TextInput style={styles.input} placeholder="Тривалість (хв)" placeholderTextColor={MUTED} keyboardType="numeric" value={sessionForm.duration} onChangeText={(value) => setSessionForm((current) => ({ ...current, duration: value }))} />
              <TextInput style={styles.input} placeholder="Нотатки" placeholderTextColor={MUTED} value={sessionForm.notes} onChangeText={(value) => setSessionForm((current) => ({ ...current, notes: value }))} />

              <View style={styles.modalButtons}>
                <TouchableOpacity style={[styles.modalBtn, { backgroundColor: CARD }]} onPress={() => setShowSessionModal(false)}>
                  <Text style={[styles.modalBtnText, { color: MUTED }]}>Скасувати</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.modalBtn, { backgroundColor: PRIMARY }]} onPress={createSession}>
                  <Text style={[styles.modalBtnText, { color: DARK }]}>Створити</Text>
                </TouchableOpacity>
              </View>
            </View>
          </ScrollView>
        </View>
      </Modal>

      <Modal visible={attendanceModalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modal}>
            <Text style={styles.modalTitle}>Відмітка відвідування</Text>
            <View style={styles.switchRow}>
              <Text style={styles.switchLabel}>Був присутній</Text>
              <Switch
                value={attendanceForm.attended}
                onValueChange={(value) => setAttendanceForm((current) => ({ ...current, attended: value }))}
                trackColor={{ false: BORDER, true: PRIMARY }}
                thumbColor={attendanceForm.attended ? DARK : WHITE}
              />
            </View>
            <TextInput style={styles.input} placeholder="Нотатки" placeholderTextColor={MUTED} value={attendanceForm.notes} onChangeText={(value) => setAttendanceForm((current) => ({ ...current, notes: value }))} />
            <View style={styles.modalButtons}>
              <TouchableOpacity style={[styles.modalBtn, { backgroundColor: CARD }]} onPress={() => setAttendanceModalVisible(false)}>
                <Text style={[styles.modalBtnText, { color: MUTED }]}>Скасувати</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.modalBtn, { backgroundColor: PRIMARY }]} onPress={saveAttendance}>
                <Text style={[styles.modalBtnText, { color: DARK }]}>Зберегти</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );

  // ── CLASSES TAB ──
  const renderClasses = () => (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      <Text style={styles.title}>🏋️ Мої заняття</Text>

      {loading ? (
        <ActivityIndicator size="large" color={PRIMARY} style={styles.loader} />
      ) : trainerClasses.length === 0 ? (
        <View style={styles.emptyState}>
          <MaterialCommunityIcons name="calendar-text" size={48} color={MUTED} />
          <Text style={styles.emptyText}>Поки що немає прив’язаних занять</Text>
        </View>
      ) : (
        trainerClasses.map((item) => (
          <View key={item.id} style={styles.sessionCard}>
            <View style={styles.sessionHeader}>
              <Text style={styles.sessionTitle}>{item.name}</Text>
              <View style={styles.sessionBadge}>
                <Text style={styles.sessionBadgeText}>{item.level || "CLASS"}</Text>
              </View>
            </View>

            <View style={styles.sessionDetails}>
              <View style={styles.detailRow}>
                <MaterialCommunityIcons name="account-tie" size={18} color={MUTED} />
                <Text style={styles.detailText}>{item.instructor}</Text>
              </View>
              <View style={styles.detailRow}>
                <MaterialCommunityIcons name="calendar-week" size={18} color={MUTED} />
                <Text style={styles.detailText}>{item.schedule}</Text>
              </View>
              <View style={styles.detailRow}>
                <MaterialCommunityIcons name="clock-outline" size={18} color={MUTED} />
                <Text style={styles.detailText}>{item.time} · {item.duration} хв</Text>
              </View>
              <View style={styles.detailRow}>
                <MaterialCommunityIcons name="account-group" size={18} color={MUTED} />
                <Text style={styles.detailText}>{item.enrolled}/{item.capacity} місць</Text>
              </View>
            </View>
          </View>
        ))
      )}
    </ScrollView>
  );

  // ── PLANS TAB ──
  const renderPlans = () => (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      <Text style={styles.title}>💪 Плани</Text>

      {clients.length === 0 ? (
        <View style={styles.emptyState}>
          <MaterialCommunityIcons name="dumbbell" size={48} color={MUTED} />
          <Text style={styles.emptyText}>Спочатку додайте клієнтів</Text>
        </View>
      ) : (
        <>
          <TouchableOpacity
            style={[styles.floatingActionButton, { marginBottom: 12 }]}
            onPress={() => {
              if (!selectedClient) {
                Alert.alert("Спочатку оберіть клієнта");
                return;
              }
              openPlanModal(selectedClient);
            }}
          >
            <MaterialCommunityIcons name="plus" size={24} color={DARK} />
            <Text style={styles.floatingActionText}>Створити план</Text>
          </TouchableOpacity>

          <View style={styles.clientSelector}>
            <Text style={styles.selectorLabel}>Оберіть клієнта:</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.clientTabs}
            >
              {clients.map((client) => (
                <TouchableOpacity
                  key={client.id}
                  style={[
                    styles.clientTab,
                    selectedClient?.id === client.id && styles.clientTabActive,
                  ]}
                  onPress={() => {
                    setSelectedClient(client);
                    loadPlansForClient(client.clientId);
                  }}
                >
                  <Text
                    style={[
                      styles.clientTabText,
                      selectedClient?.id === client.id && styles.clientTabTextActive,
                    ]}
                  >
                    {client.client.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          {selectedClient && (
            <>
              {loading ? (
                <ActivityIndicator size="large" color={PRIMARY} style={styles.loader} />
              ) : plans.length === 0 ? (
                <View style={styles.emptyState}>
                  <Text style={styles.emptyText}>Для цього клієнта ще немає планів</Text>
                </View>
              ) : (
                plans.map((plan) => (
                  <View key={plan.id} style={styles.planCard}>
                    <View style={styles.planHeader}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.planName}>{plan.name}</Text>
                        <View
                          style={[
                            styles.activeBadge,
                            { backgroundColor: plan.isActive ? PRIMARY : MUTED },
                          ]}
                        >
                          <Text style={styles.activeBadgeText}>
                            {plan.isActive ? "Активний" : "Неактивний"}
                          </Text>
                        </View>
                      </View>
                      <View style={styles.planActions}>
                        <TouchableOpacity
                          onPress={() => {
                            setSelectedPlanForView(plan);
                            setShowPlanDetailsModal(true);
                          }}
                          style={styles.planActionBtn}
                        >
                          <MaterialCommunityIcons name="eye" size={20} color="#00bfff" />
                        </TouchableOpacity>
                        <TouchableOpacity
                          onPress={() => editPlan(plan)}
                          style={styles.planActionBtn}
                        >
                          <MaterialCommunityIcons name="pencil" size={20} color={PRIMARY} />
                        </TouchableOpacity>
                        <TouchableOpacity
                          onPress={() => deletePlan(plan.id)}
                          style={styles.planActionBtn}
                        >
                          <MaterialCommunityIcons name="trash-can" size={20} color="#ff6b6b" />
                        </TouchableOpacity>
                      </View>
                    </View>

                    <Text style={styles.planDescription}>{plan.description}</Text>

                    <View style={styles.planMeta}>
                      <View style={styles.metaItem}>
                        <MaterialCommunityIcons name="format-list-bulleted" size={16} color={MUTED} />
                        <Text style={styles.metaText}>{plan.exercises?.length || 0} вправ</Text>
                      </View>
                      <View style={styles.metaItem}>
                        <MaterialCommunityIcons name="calendar" size={16} color={MUTED} />
                        <Text style={styles.metaText}>{plan.durationWeeks} тиж.</Text>
                      </View>
                      <View style={styles.metaItem}>
                        <MaterialCommunityIcons name="target" size={16} color={MUTED} />
                        <Text style={styles.metaText}>{plan.level}</Text>
                      </View>
                    </View>
                  </View>
                ))
              )}
            </>
          )}
        </>
      )}

      <Modal visible={showPlanModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <ScrollView contentContainerStyle={styles.modalScroll}>
            <View style={styles.modal}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <Text style={styles.modalTitle}>{editingPlanId ? "Редагувати план" : "Новий план тренувань"}</Text>
                <TouchableOpacity onPress={resetPlanForm}>
                  <MaterialCommunityIcons name="close" size={24} color={MUTED} />
                </TouchableOpacity>
              </View>

              <Text style={styles.modalLabel}>Клієнт</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.clientTabs}>
                {clients.map((client) => (
                  <TouchableOpacity
                    key={client.id}
                    style={[
                      styles.clientTab,
                      planForm.clientId === client.clientId && styles.clientTabActive,
                      editingPlanId && styles.disabledTab,
                    ]}
                    onPress={() => setPlanForm((current) => ({ ...current, clientId: client.clientId }))}
                    disabled={!!editingPlanId}
                  >
                    <Text style={[styles.clientTabText, planForm.clientId === client.clientId && styles.clientTabTextActive]}>
                      {client.client.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              <TextInput style={styles.input} placeholder="Назва плану" placeholderTextColor={MUTED} value={planForm.name} onChangeText={(value) => setPlanForm((current) => ({ ...current, name: value }))} />
              <TextInput style={styles.input} placeholder="Опис" placeholderTextColor={MUTED} value={planForm.description} onChangeText={(value) => setPlanForm((current) => ({ ...current, description: value }))} />
              <TextInput style={styles.input} placeholder="Рівень" placeholderTextColor={MUTED} value={planForm.level} onChangeText={(value) => setPlanForm((current) => ({ ...current, level: value }))} />
              <TextInput style={styles.input} placeholder="Тривалість (тижні)" placeholderTextColor={MUTED} keyboardType="numeric" value={planForm.durationWeeks} onChangeText={(value) => setPlanForm((current) => ({ ...current, durationWeeks: value }))} />
              <TextInput style={styles.input} placeholder="Ціль" placeholderTextColor={MUTED} value={planForm.goal} onChangeText={(value) => setPlanForm((current) => ({ ...current, goal: value }))} />

              <Text style={styles.modalLabel}>Вправи</Text>
              {loadingExercises ? (
                <ActivityIndicator size="small" color={PRIMARY} style={styles.loader} />
              ) : (
                <View style={styles.exerciseBlock}>
                  {planForm.exercises.map((exerciseRow, index) => (
                    <View key={`${index}`} style={styles.exerciseCard}>
                      <Text style={styles.exerciseSelectedLabel}>
                        {exerciseRow.exerciseId
                          ? availableExercises.find((exercise) => exercise.id === exerciseRow.exerciseId)?.name || "Обрана вправа"
                          : "Оберіть вправу"}
                      </Text>

                      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.exerciseChipsRow}>
                        {availableExercises.map((exercise) => {
                          const isActive = exerciseRow.exerciseId === exercise.id;
                          return (
                            <TouchableOpacity
                              key={exercise.id}
                              style={[styles.exerciseChip, isActive && styles.exerciseChipActive]}
                              onPress={() => updatePlanExerciseRow(index, "exerciseId", exercise.id)}
                            >
                              <Text style={[styles.exerciseChipText, isActive && styles.exerciseChipTextActive]}>
                                {exercise.name}
                              </Text>
                            </TouchableOpacity>
                          );
                        })}
                      </ScrollView>

                      <TextInput
                        style={styles.input}
                        placeholder="Нотатки"
                        placeholderTextColor={MUTED}
                        value={exerciseRow.notes}
                        onChangeText={(value) => updatePlanExerciseRow(index, "notes", value)}
                      />
                    </View>
                  ))}
                </View>
              )}

              <View style={styles.modalButtonsRow}>
                <TouchableOpacity style={[styles.modalBtn, { backgroundColor: CARD }]} onPress={addPlanExerciseRow}>
                  <Text style={[styles.modalBtnText, { color: PRIMARY }]}>+ Вправа</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.modalButtons}>
                <TouchableOpacity style={[styles.modalBtn, { backgroundColor: CARD }]} onPress={resetPlanForm}>
                  <Text style={[styles.modalBtnText, { color: MUTED }]}>Скасувати</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.modalBtn, { backgroundColor: PRIMARY }]} onPress={savePlan}>
                  <Text style={[styles.modalBtnText, { color: DARK }]}>{editingPlanId ? "Оновити" : "Створити"}</Text>
                </TouchableOpacity>
              </View>
            </View>
          </ScrollView>
        </View>
      </Modal>
    </ScrollView>
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.safeArea}>
        {/* Header with Tabs */}
        <View style={styles.headerContainer}>
        <Text style={styles.headerTitle}>🎓 Тренер</Text>
        <Text style={styles.headerSub}>Управління клієнтами та планами</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabsContainer}
        >
          {[
            { key: "dashboard", icon: "📊", label: "Дашборд" },
            { key: "clients", icon: "👥", label: "Клієнти" },
            { key: "sessions", icon: "📅", label: "Сесії" },
            { key: "plans", icon: "💪", label: "Плани" },
          ].map((tab) => (
            <TouchableOpacity
              key={tab.key}
              style={[styles.tabButton, activeTab === tab.key && styles.tabButtonActive]}
              onPress={() => setActiveTab(tab.key)}
            >
              <Text style={styles.tabIcon}>{tab.icon}</Text>
              <Text
                style={[
                  styles.tabButtonLabel,
                  activeTab === tab.key && styles.tabButtonLabelActive,
                ]}
              >
                {tab.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Content */}
      {activeTab === "dashboard" && renderDashboard()}
      {activeTab === "clients" && renderClients()}
      {activeTab === "sessions" && renderSessions()}
      {activeTab === "plans" && renderPlans()}

      {/* Plan Details Modal */}
      <Modal visible={showPlanDetailsModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <ScrollView contentContainerStyle={styles.modalScroll}>
            <View style={styles.modal}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <Text style={styles.modalTitle}>{selectedPlanForView?.name || "План"}</Text>
                <TouchableOpacity onPress={() => setShowPlanDetailsModal(false)}>
                  <MaterialCommunityIcons name="close" size={24} color={MUTED} />
                </TouchableOpacity>
              </View>

              {selectedPlanForView && (
                <>
                  <View style={{ marginBottom: 16, padding: 12, backgroundColor: CARD, borderRadius: 8 }}>
                    <Text style={styles.modalLabel}>Опис</Text>
                    <Text style={{ color: WHITE, fontSize: 14, lineHeight: 20 }}>
                      {selectedPlanForView.description || "Немає опису"}
                    </Text>
                  </View>

                  <View style={{ flexDirection: 'row', gap: 12, marginBottom: 16 }}>
                    <View style={{ flex: 1, backgroundColor: CARD, padding: 12, borderRadius: 8 }}>
                      <Text style={styles.modalLabel}>Рівень</Text>
                      <Text style={{ color: PRIMARY, fontSize: 16, fontWeight: 'bold' }}>
                        {selectedPlanForView.level}
                      </Text>
                    </View>
                    <View style={{ flex: 1, backgroundColor: CARD, padding: 12, borderRadius: 8 }}>
                      <Text style={styles.modalLabel}>Тривалість</Text>
                      <Text style={{ color: PRIMARY, fontSize: 16, fontWeight: 'bold' }}>
                        {selectedPlanForView.durationWeeks} тиж.
                      </Text>
                    </View>
                  </View>

                  {selectedPlanForView.goal && (
                    <View style={{ marginBottom: 16, padding: 12, backgroundColor: CARD, borderRadius: 8 }}>
                      <Text style={styles.modalLabel}>Ціль</Text>
                      <Text style={{ color: WHITE, fontSize: 14 }}>
                        {selectedPlanForView.goal}
                      </Text>
                    </View>
                  )}

                  <Text style={[styles.modalLabel, { marginTop: 12 }]}>
                    Вправи ({selectedPlanForView.exercises?.length || 0})
                  </Text>

                  {selectedPlanForView.exercises && selectedPlanForView.exercises.length > 0 ? (
                    selectedPlanForView.exercises.map((exercise, idx) => (
                      <View key={idx} style={{ marginBottom: 12, padding: 12, backgroundColor: CARD, borderRadius: 8 }}>
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                          <Text style={{ color: PRIMARY, fontSize: 16, fontWeight: 'bold', flex: 1 }}>
                            День {exercise.day} • {exercise.exerciseId}
                          </Text>
                          <View style={{ backgroundColor: DARKER, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 4 }}>
                            <Text style={{ color: MUTED, fontSize: 12 }}>Вправа #{exercise.order}</Text>
                          </View>
                        </View>

                        <View style={{ flexDirection: 'row', gap: 12, flexWrap: 'wrap' }}>
                          {exercise.sets && (
                            <View style={{ backgroundColor: DARKER, padding: 8, borderRadius: 4, flex: 1, minWidth: '45%' }}>
                              <Text style={{ color: MUTED, fontSize: 12 }}>Сети</Text>
                              <Text style={{ color: WHITE, fontSize: 14, fontWeight: 'bold' }}>
                                {exercise.sets}
                              </Text>
                            </View>
                          )}
                          {exercise.reps && (
                            <View style={{ backgroundColor: DARKER, padding: 8, borderRadius: 4, flex: 1, minWidth: '45%' }}>
                              <Text style={{ color: MUTED, fontSize: 12 }}>Повтори</Text>
                              <Text style={{ color: WHITE, fontSize: 14, fontWeight: 'bold' }}>
                                {exercise.reps}
                              </Text>
                            </View>
                          )}
                          {exercise.weight && (
                            <View style={{ backgroundColor: DARKER, padding: 8, borderRadius: 4, flex: 1, minWidth: '45%' }}>
                              <Text style={{ color: MUTED, fontSize: 12 }}>Вага</Text>
                              <Text style={{ color: WHITE, fontSize: 14, fontWeight: 'bold' }}>
                                {exercise.weight} кг
                              </Text>
                            </View>
                          )}
                          {exercise.duration && (
                            <View style={{ backgroundColor: DARKER, padding: 8, borderRadius: 4, flex: 1, minWidth: '45%' }}>
                              <Text style={{ color: MUTED, fontSize: 12 }}>Час</Text>
                              <Text style={{ color: WHITE, fontSize: 14, fontWeight: 'bold' }}>
                                {exercise.duration} хв
                              </Text>
                            </View>
                          )}
                          {exercise.restTime && (
                            <View style={{ backgroundColor: DARKER, padding: 8, borderRadius: 4, flex: 1, minWidth: '45%' }}>
                              <Text style={{ color: MUTED, fontSize: 12 }}>Відпочинок</Text>
                              <Text style={{ color: WHITE, fontSize: 14, fontWeight: 'bold' }}>
                                {exercise.restTime} сек
                              </Text>
                            </View>
                          )}
                        </View>

                        {exercise.notes && (
                          <Text style={{ color: MUTED, fontSize: 12, marginTop: 8, fontStyle: 'italic' }}>
                            Примітки: {exercise.notes}
                          </Text>
                        )}
                      </View>
                    ))
                  ) : (
                    <Text style={{ color: MUTED, textAlign: 'center', padding: 16 }}>
                      Немає вправ у цьому плані
                    </Text>
                  )}

                  <TouchableOpacity
                    style={{ marginTop: 16, paddingVertical: 12, backgroundColor: PRIMARY, borderRadius: 8, alignItems: 'center' }}
                    onPress={() => setShowPlanDetailsModal(false)}
                  >
                    <Text style={{ color: DARK, fontWeight: 'bold' }}>Закрити</Text>
                  </TouchableOpacity>
                </>
              )}
            </View>
          </ScrollView>
        </View>
      </Modal>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: DARK,
  },
  container: {
    flex: 1,
    padding: 16,
    marginTop: 0,
  },
  title: {
    fontSize: 28,
    fontWeight: "800",
    color: WHITE,
    marginBottom: 20,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  addBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: PRIMARY,
    alignItems: "center",
    justifyContent: "center",
  },

  // Stats
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginBottom: 20,
    gap: 12,
  },
  statCard: {
    width: "48%",
    height: 140,
    backgroundColor: CARD,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: BORDER,
    alignItems: "center",
    justifyContent: "center",
  },
  statNumber: {
    fontSize: 28,
    fontWeight: "800",
    color: PRIMARY,
    marginTop: 8,
  },
  statLabel: {
    fontSize: 12,
    color: MUTED,
    marginTop: 4,
  },

  // Quick Actions
  quickActions: {
    flexDirection: "row",
    gap: 12,
  },
  actionBtn: {
    flex: 1,
    backgroundColor: CARD,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: BORDER,
    alignItems: "center",
  },
  actionText: {
    color: WHITE,
    fontSize: 14,
    fontWeight: "600",
    marginTop: 8,
  },

  // Clients
  clientCard: {
    flexDirection: "row",
    backgroundColor: CARD,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: BORDER,
    alignItems: "center",
  },
  clientInfo: {
    flex: 1,
  },
  clientName: {
    fontSize: 16,
    fontWeight: "700",
    color: WHITE,
  },
  clientEmail: {
    fontSize: 12,
    color: MUTED,
    marginTop: 4,
  },
  membershipBadge: {
    backgroundColor: "rgba(0,255,135,0.1)",
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
    marginTop: 8,
    alignSelf: "flex-start",
  },
  membershipText: {
    fontSize: 11,
    color: PRIMARY,
    fontWeight: "600",
  },
  clientAction: {
    padding: 8,
  },
  clientActionInner: {
    alignItems: "center",
    justifyContent: "center",
  },
  clientRemoveBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,107,107,0.08)",
  },

  // Sessions
  sessionCard: {
    backgroundColor: CARD,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: BORDER,
  },
  sessionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  sessionTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: WHITE,
    flex: 1,
  },
  sessionBadge: {
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  sessionBadgeText: {
    fontSize: 11,
    color: WHITE,
    fontWeight: "600",
  },
  sessionDetails: {
    gap: 8,
    marginBottom: 12,
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  detailText: {
    fontSize: 13,
    color: MUTED,
  },
  sessionAction: {
    alignItems: "center",
  },
  actionLink: {
    color: PRIMARY,
    fontSize: 14,
    fontWeight: "600",
  },

  // Plans
  clientSelector: {
    marginBottom: 16,
  },
  selectorLabel: {
    fontSize: 12,
    color: MUTED,
    marginBottom: 8,
    fontWeight: "600",
  },
  clientTabs: {
    gap: 8,
    paddingRight: 16,
  },
  clientTab: {
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: BORDER,
  },
  clientTabActive: {
    backgroundColor: PRIMARY,
    borderColor: PRIMARY,
  },
  clientTabText: {
    fontSize: 13,
    color: MUTED,
    fontWeight: "600",
  },
  clientTabTextActive: {
    color: DARK,
  },

  planCard: {
    backgroundColor: CARD,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: BORDER,
  },
  planHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 8,
  },
  planName: {
    fontSize: 16,
    fontWeight: "700",
    color: WHITE,
    flex: 1,
  },
  planActions: {
    flexDirection: "row",
    gap: 8,
    marginLeft: 12,
  },
  planActionBtn: {
    padding: 8,
  },
  activeBadge: {
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginTop: 4,
  },
  activeBadgeText: {
    fontSize: 11,
    color: DARK,
    fontWeight: "600",
  },
  planDescription: {
    fontSize: 13,
    color: MUTED,
    marginBottom: 12,
  },
  planMeta: {
    flexDirection: "row",
    gap: 16,
  },
  metaItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  metaText: {
    fontSize: 12,
    color: MUTED,
  },

  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.8)",
    justifyContent: "flex-end",
  },
  modal: {
    backgroundColor: DARKER,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    paddingBottom: 40,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: WHITE,
    marginBottom: 16,
  },
  modalScroll: {
    flexGrow: 1,
    justifyContent: "flex-end",
  },
  modalLabel: {
    color: WHITE,
    fontSize: 13,
    fontWeight: "700",
    marginBottom: 8,
  },
  input: {
    backgroundColor: CARD,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 12,
    color: WHITE,
    fontSize: 14,
    borderWidth: 1,
    borderColor: BORDER,
    marginBottom: 16,
  },
  floatingActionButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: PRIMARY,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  floatingActionText: {
    color: DARK,
    fontSize: 14,
    fontWeight: "800",
  },
  exerciseBlock: {
    gap: 12,
    marginBottom: 16,
  },
  exerciseCard: {
    backgroundColor: CARD,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: BORDER,
    padding: 12,
  },
  exerciseSelectedLabel: {
    color: PRIMARY,
    fontSize: 12,
    fontWeight: "700",
    marginBottom: 8,
  },
  exerciseChipsRow: {
    gap: 8,
    paddingBottom: 10,
    marginBottom: 10,
  },
  exerciseChip: {
    backgroundColor: DARKER,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  exerciseChipActive: {
    backgroundColor: PRIMARY,
    borderColor: PRIMARY,
  },
  exerciseChipText: {
    color: WHITE,
    fontSize: 12,
    fontWeight: "600",
  },
  exerciseChipTextActive: {
    color: DARK,
  },
  modalButtonsRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 16,
  },
  availableClientsList: {
    maxHeight: 280,
    marginBottom: 16,
  },
  availableClientsEmpty: {
    paddingVertical: 16,
    alignItems: "center",
  },
  availableClientsEmptyText: {
    color: MUTED,
    fontSize: 13,
    fontWeight: "600",
  },
  availableClientItem: {
    backgroundColor: CARD,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: BORDER,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 8,
  },
  availableClientItemSelected: {
    borderColor: PRIMARY,
    backgroundColor: "rgba(0,255,135,0.08)",
  },
  availableClientName: {
    color: WHITE,
    fontSize: 14,
    fontWeight: "700",
  },
  availableClientEmail: {
    color: MUTED,
    fontSize: 12,
    marginTop: 2,
  },
  modalButtons: {
    flexDirection: "row",
    gap: 12,
  },
  modalBtn: {
    flex: 1,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: "center",
  },
  modalBtnText: {
    fontSize: 14,
    fontWeight: "700",
  },
  switchRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
    paddingVertical: 8,
  },
  switchLabel: {
    color: WHITE,
    fontSize: 14,
    fontWeight: "600",
  },

  // Empty State
  emptyState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 200,
  },
  emptyText: {
    fontSize: 14,
    color: MUTED,
    marginTop: 12,
  },

  // List
  listContent: {
    paddingBottom: 16,
  },
  loader: {
    marginVertical: 20,
  },

  // Tab Bar
  headerContainer: {
    backgroundColor: DARKER,
    borderBottomWidth: 1,
    borderBottomColor: BORDER,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8,
  },
  headerTitle: {
    fontSize: 26,
    fontWeight: "900",
    color: WHITE,
    marginBottom: 2,
  },
  headerSub: {
    fontSize: 13,
    color: MUTED,
    marginBottom: 12,
  },
  tabsContainer: {
    gap: 8,
    paddingRight: 16,
  },
  tabButton: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: BORDER,
    alignItems: "center",
    flexDirection: "row",
    gap: 6,
  },
  tabButtonActive: {
    backgroundColor: PRIMARY,
    borderColor: PRIMARY,
  },
  tabIcon: {
    fontSize: 16,
  },
  tabButtonLabel: {
    fontSize: 12,
    color: MUTED,
    fontWeight: "700",
  },
  tabButtonLabelActive: {
    color: DARK,
    fontWeight: "800",
  },
  tabBar: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: "row",
    backgroundColor: DARKER,
    borderTopWidth: 1,
    borderTopColor: BORDER,
    paddingBottom: 8,
  },
  tab: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 12,
  },
  tabActive: {},
  tabLabel: {
    fontSize: 11,
    color: MUTED,
    marginTop: 4,
    fontWeight: "600",
  },
  tabLabelActive: {
    color: PRIMARY,
  },
});

export default TrainerScreen;
