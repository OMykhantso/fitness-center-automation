import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Modal,
  ActivityIndicator,
  Dimensions,
  SafeAreaView,
} from "react-native";
import axios from "axios";
import { MaterialCommunityIcons } from "@expo/vector-icons";

const { width } = Dimensions.get("window");

const PRIMARY = "#00ff87";
const DARK = "#0a0a0a";
const CARD = "#161616";
const DARKER = "#0d0d0d";
const BORDER = "rgba(255,255,255,0.07)";
const MUTED = "#64748b";
const WHITE = "#f1f5f9";

function MyTrainerPlansScreen({ token, apiBase }) {
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showPlanDetailsModal, setShowPlanDetailsModal] = useState(false);
  const [selectedPlanForView, setSelectedPlanForView] = useState(null);

  useEffect(() => {
    loadMyPlans();
  }, []);

  const loadMyPlans = async () => {
    try {
      setLoading(true);
      setError("");
      
      const response = await axios.get(`${apiBase}/api/trainer/plans/me`, {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      setPlans(response.data || []);
    } catch (err) {
      console.error("[MyTrainerPlans] Load error:", err);
      setError(
        err.response?.data?.error ||
        err.message ||
        "Помилка завантаження планів"
      );
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>📋 Мої плани</Text>
          <Text style={styles.headerSub}>Плани, які я створив для своїх клієнтів</Text>
        </View>
        <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
          <ActivityIndicator size="large" color={PRIMARY} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.container}>
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ paddingBottom: 20 }}
          showsVerticalScrollIndicator={false}
        >
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.headerTitle}>📋 Мої плани</Text>
          <Text style={styles.headerSub}>Плани, які я створив для своїх клієнтів</Text>
        </View>

        {error && (
          <View
            style={{
              backgroundColor: "rgba(239,68,68,0.1)",
              borderRadius: 12,
              padding: 12,
              marginHorizontal: 16,
              marginBottom: 16,
              borderWidth: 1,
              borderColor: "rgba(239,68,68,0.2)",
            }}
          >
            <Text style={{ color: "#ef4444", fontSize: 14 }}>⚠️ {error}</Text>
          </View>
        )}

        {plans.length === 0 ? (
          <View
            style={{
              flex: 1,
              padding: 32,
              justifyContent: "center",
              alignItems: "center",
              minHeight: 400,
            }}
          >
            <Text style={{ fontSize: 48, marginBottom: 12 }}>📭</Text>
            <Text style={{ color: WHITE, fontSize: 16, fontWeight: "600", marginBottom: 6 }}>
              Планів не знайдено
            </Text>
            <Text style={{ color: MUTED, fontSize: 13, textAlign: "center" }}>
              Ви ще не створили жодного плану для своїх клієнтів
            </Text>
          </View>
        ) : (
          <View style={{ padding: 16, gap: 12 }}>
            {plans.map((plan) => (
              <View key={plan.id} style={styles.planCard}>
                <View style={{ flex: 1 }}>
                  <View
                    style={{
                      flexDirection: "row",
                      justifyContent: "space-between",
                      alignItems: "flex-start",
                      marginBottom: 8,
                    }}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={styles.planName}>{plan.name}</Text>
                      <Text style={styles.planUser}>
                        👤 {plan.userId?.name || "Користувач"}
                      </Text>
                    </View>
                    {plan.active && (
                      <View
                        style={{
                          backgroundColor: "rgba(0,255,135,0.15)",
                          paddingHorizontal: 8,
                          paddingVertical: 4,
                          borderRadius: 4,
                        }}
                      >
                        <Text style={{ color: PRIMARY, fontSize: 11, fontWeight: "600" }}>
                          ✓ Активний
                        </Text>
                      </View>
                    )}
                  </View>

                  <Text style={styles.planDescription}>
                    {plan.description || "Без опису"}
                  </Text>

                  <View
                    style={{
                      flexDirection: "row",
                      gap: 12,
                      marginTop: 10,
                      flexWrap: "wrap",
                    }}
                  >
                    <View style={styles.infoBadge}>
                      <Text style={styles.infoBadgeLabel}>Рівень</Text>
                      <Text style={styles.infoBadgeValue}>{plan.level}</Text>
                    </View>
                    <View style={styles.infoBadge}>
                      <Text style={styles.infoBadgeLabel}>Тривалість</Text>
                      <Text style={styles.infoBadgeValue}>
                        {plan.durationWeeks} тиж.
                      </Text>
                    </View>
                    <View style={styles.infoBadge}>
                      <Text style={styles.infoBadgeLabel}>Вправи</Text>
                      <Text style={styles.infoBadgeValue}>
                        {plan.exercises?.length || 0}
                      </Text>
                    </View>
                  </View>
                </View>

                {/* Action Button */}
                <TouchableOpacity
                  onPress={() => {
                    setSelectedPlanForView(plan);
                    setShowPlanDetailsModal(true);
                  }}
                  style={styles.viewBtn}
                >
                  <MaterialCommunityIcons
                    name="eye"
                    size={20}
                    color={PRIMARY}
                  />
                  <Text style={styles.viewBtnText}>Переглянути</Text>
                </TouchableOpacity>
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      {/* Plan Details Modal */}
      <Modal visible={showPlanDetailsModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <ScrollView contentContainerStyle={styles.modalScroll}>
            <View style={styles.modal}>
              <View
                style={{
                  flexDirection: "row",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: 16,
                }}
              >
                <Text style={styles.modalTitle}>
                  {selectedPlanForView?.name || "План"}
                </Text>
                <TouchableOpacity
                  onPress={() => setShowPlanDetailsModal(false)}
                >
                  <MaterialCommunityIcons
                    name="close"
                    size={24}
                    color={MUTED}
                  />
                </TouchableOpacity>
              </View>

              {selectedPlanForView && (
                <>
                  <View
                    style={{
                      marginBottom: 16,
                      padding: 12,
                      backgroundColor: CARD,
                      borderRadius: 8,
                    }}
                  >
                    <Text style={styles.modalLabel}>Опис</Text>
                    <Text
                      style={{
                        color: WHITE,
                        fontSize: 14,
                        lineHeight: 20,
                      }}
                    >
                      {selectedPlanForView.description ||
                        "Немає опису"}
                    </Text>
                  </View>

                  <View
                    style={{
                      flexDirection: "row",
                      gap: 12,
                      marginBottom: 16,
                    }}
                  >
                    <View
                      style={{
                        flex: 1,
                        backgroundColor: CARD,
                        padding: 12,
                        borderRadius: 8,
                      }}
                    >
                      <Text style={styles.modalLabel}>Рівень</Text>
                      <Text
                        style={{
                          color: PRIMARY,
                          fontSize: 16,
                          fontWeight: "bold",
                        }}
                      >
                        {selectedPlanForView.level}
                      </Text>
                    </View>
                    <View
                      style={{
                        flex: 1,
                        backgroundColor: CARD,
                        padding: 12,
                        borderRadius: 8,
                      }}
                    >
                      <Text style={styles.modalLabel}>Тривалість</Text>
                      <Text
                        style={{
                          color: PRIMARY,
                          fontSize: 16,
                          fontWeight: "bold",
                        }}
                      >
                        {selectedPlanForView.durationWeeks} тиж.
                      </Text>
                    </View>
                  </View>

                  {selectedPlanForView.goal && (
                    <View
                      style={{
                        marginBottom: 16,
                        padding: 12,
                        backgroundColor: CARD,
                        borderRadius: 8,
                      }}
                    >
                      <Text style={styles.modalLabel}>Ціль</Text>
                      <Text
                        style={{
                          color: WHITE,
                          fontSize: 14,
                        }}
                      >
                        {selectedPlanForView.goal}
                      </Text>
                    </View>
                  )}

                  <Text
                    style={[
                      styles.modalLabel,
                      { marginTop: 12 },
                    ]}
                  >
                    Вправи ({selectedPlanForView.exercises?.length ||
                      0})
                  </Text>

                  {selectedPlanForView.exercises &&
                  selectedPlanForView.exercises.length > 0 ? (
                    selectedPlanForView.exercises.map(
                      (exercise, idx) => (
                        <View
                          key={idx}
                          style={{
                            marginBottom: 12,
                            padding: 12,
                            backgroundColor: CARD,
                            borderRadius: 8,
                          }}
                        >
                          <View
                            style={{
                              flexDirection: "row",
                              justifyContent: "space-between",
                              alignItems: "center",
                              marginBottom: 8,
                            }}
                          >
                            <Text
                              style={{
                                color: PRIMARY,
                                fontSize: 16,
                                fontWeight: "bold",
                                flex: 1,
                              }}
                            >
                              День {exercise.day} •{" "}
                              {exercise.exerciseId}
                            </Text>
                            <View
                              style={{
                                backgroundColor: DARKER,
                                paddingHorizontal: 8,
                                paddingVertical: 4,
                                borderRadius: 4,
                              }}
                            >
                              <Text
                                style={{
                                  color: MUTED,
                                  fontSize: 12,
                                }}
                              >
                                Вправа #{exercise.order}
                              </Text>
                            </View>
                          </View>

                          <View
                            style={{
                              flexDirection: "row",
                              gap: 12,
                              flexWrap: "wrap",
                            }}
                          >
                            {exercise.sets && (
                              <View
                                style={{
                                  backgroundColor: DARKER,
                                  padding: 8,
                                  borderRadius: 4,
                                  flex: 1,
                                  minWidth: "45%",
                                }}
                              >
                                <Text
                                  style={{
                                    color: MUTED,
                                    fontSize: 12,
                                  }}
                                >
                                  Сети
                                </Text>
                                <Text
                                  style={{
                                    color: WHITE,
                                    fontSize: 14,
                                    fontWeight: "bold",
                                  }}
                                >
                                  {exercise.sets}
                                </Text>
                              </View>
                            )}
                            {exercise.reps && (
                              <View
                                style={{
                                  backgroundColor: DARKER,
                                  padding: 8,
                                  borderRadius: 4,
                                  flex: 1,
                                  minWidth: "45%",
                                }}
                              >
                                <Text
                                  style={{
                                    color: MUTED,
                                    fontSize: 12,
                                  }}
                                >
                                  Повтори
                                </Text>
                                <Text
                                  style={{
                                    color: WHITE,
                                    fontSize: 14,
                                    fontWeight: "bold",
                                  }}
                                >
                                  {exercise.reps}
                                </Text>
                              </View>
                            )}
                            {exercise.weight && (
                              <View
                                style={{
                                  backgroundColor: DARKER,
                                  padding: 8,
                                  borderRadius: 4,
                                  flex: 1,
                                  minWidth: "45%",
                                }}
                              >
                                <Text
                                  style={{
                                    color: MUTED,
                                    fontSize: 12,
                                  }}
                                >
                                  Вага
                                </Text>
                                <Text
                                  style={{
                                    color: WHITE,
                                    fontSize: 14,
                                    fontWeight: "bold",
                                  }}
                                >
                                  {exercise.weight} кг
                                </Text>
                              </View>
                            )}
                            {exercise.duration && (
                              <View
                                style={{
                                  backgroundColor: DARKER,
                                  padding: 8,
                                  borderRadius: 4,
                                  flex: 1,
                                  minWidth: "45%",
                                }}
                              >
                                <Text
                                  style={{
                                    color: MUTED,
                                    fontSize: 12,
                                  }}
                                >
                                  Час
                                </Text>
                                <Text
                                  style={{
                                    color: WHITE,
                                    fontSize: 14,
                                    fontWeight: "bold",
                                  }}
                                >
                                  {exercise.duration} хв
                                </Text>
                              </View>
                            )}
                            {exercise.restTime && (
                              <View
                                style={{
                                  backgroundColor: DARKER,
                                  padding: 8,
                                  borderRadius: 4,
                                  flex: 1,
                                  minWidth: "45%",
                                }}
                              >
                                <Text
                                  style={{
                                    color: MUTED,
                                    fontSize: 12,
                                  }}
                                >
                                  Відпочинок
                                </Text>
                                <Text
                                  style={{
                                    color: WHITE,
                                    fontSize: 14,
                                    fontWeight: "bold",
                                  }}
                                >
                                  {exercise.restTime} сек
                                </Text>
                              </View>
                            )}
                          </View>

                          {exercise.notes && (
                            <Text
                              style={{
                                color: MUTED,
                                fontSize: 12,
                                marginTop: 8,
                                fontStyle: "italic",
                              }}
                            >
                              Примітки: {exercise.notes}
                            </Text>
                          )}
                        </View>
                      )
                    )
                  ) : (
                    <Text
                      style={{
                        color: MUTED,
                        textAlign: "center",
                        padding: 16,
                      }}
                    >
                      Немає вправ у цьому плані
                    </Text>
                  )}

                  <TouchableOpacity
                    style={{
                      marginTop: 16,
                      paddingVertical: 12,
                      backgroundColor: PRIMARY,
                      borderRadius: 8,
                      alignItems: "center",
                    }}
                    onPress={() =>
                      setShowPlanDetailsModal(false)
                    }
                  >
                    <Text
                      style={{
                        color: DARK,
                        fontWeight: "bold",
                      }}
                    >
                      Закрити
                    </Text>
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
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: DARK,
  },
  header: {
    backgroundColor: DARKER,
    padding: 16,
    paddingTop: 8,
    borderBottomWidth: 1,
    borderBottomColor: BORDER,
  },
  headerTitle: {
    color: WHITE,
    fontSize: 26,
    fontWeight: "900",
    marginBottom: 2,
  },
  headerSub: {
    color: MUTED,
    fontSize: 13,
  },
  planCard: {
    backgroundColor: CARD,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: BORDER,
    marginBottom: 4,
  },
  planName: {
    color: PRIMARY,
    fontSize: 16,
    fontWeight: "bold",
  },
  planUser: {
    color: MUTED,
    fontSize: 12,
    marginTop: 4,
  },
  planDescription: {
    color: WHITE,
    fontSize: 13,
    lineHeight: 18,
  },
  infoBadge: {
    backgroundColor: DARKER,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "rgba(0,255,135,0.1)",
  },
  infoBadgeLabel: {
    color: MUTED,
    fontSize: 10,
    fontWeight: "600",
  },
  infoBadgeValue: {
    color: PRIMARY,
    fontSize: 12,
    fontWeight: "bold",
    marginTop: 2,
  },
  viewBtn: {
    marginTop: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 10,
    backgroundColor: "rgba(0,255,135,0.1)",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "rgba(0,255,135,0.2)",
  },
  viewBtnText: {
    color: PRIMARY,
    fontWeight: "600",
    fontSize: 13,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.8)",
    paddingTop: 20,
  },
  modalScroll: {
    paddingBottom: 40,
  },
  modal: {
    backgroundColor: CARD,
    marginHorizontal: 16,
    borderRadius: 16,
    padding: 16,
  },
  modalTitle: {
    color: PRIMARY,
    fontSize: 20,
    fontWeight: "bold",
    flex: 1,
  },
  modalLabel: {
    color: MUTED,
    fontSize: 11,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
});

export default MyTrainerPlansScreen;
