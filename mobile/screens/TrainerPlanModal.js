import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Alert,
  ActivityIndicator,
  FlatList,
} from "react-native";
import axios from "axios";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import API_BASE from "../config";

const PRIMARY = "#00ff87";
const DARK = "#0a0a0a";
const DARKER = "#111111";
const CARD = "#161616";
const BORDER = "rgba(255,255,255,0.07)";
const WHITE = "#f1f5f9";
const MUTED = "#64748b";

const TrainerPlanModal = ({ visible, onClose, clientId, token, onPlanCreated }) => {
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);

  // Step 1: Plan Details
  const [planName, setPlanName] = useState("");
  const [description, setDescription] = useState("");
  const [durationWeeks, setDurationWeeks] = useState("8");
  const [level, setLevel] = useState("BEGINNER");

  // Step 2: Exercises
  const [exercises, setExercises] = useState([]);
  const [availableExercises, setAvailableExercises] = useState([]);
  const [selectedExercise, setSelectedExercise] = useState(null);

  // Exercise config
  const [exerciseSets, setExerciseSets] = useState("3");
  const [exerciseReps, setExerciseReps] = useState("12");
  const [exerciseWeight, setExerciseWeight] = useState("");

  React.useEffect(() => {
    if (visible) {
      loadExercises();
    }
  }, [visible]);

  const loadExercises = async () => {
    try {
      const res = await axios.get(`${API_BASE}/api/exercises`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.data.success) {
        setAvailableExercises(res.data.data);
      }
    } catch (err) {
      console.error("Failed to load exercises:", err);
    }
  };

  const addExercise = () => {
    if (!selectedExercise) {
      Alert.alert("Select an exercise");
      return;
    }
    const newExercise = {
      id: Math.random().toString(),
      exerciseId: selectedExercise.id,
      exerciseName: selectedExercise.name,
      sets: parseInt(exerciseSets),
      reps: parseInt(exerciseReps),
      weight: exerciseWeight ? parseFloat(exerciseWeight) : 0,
    };
    setExercises([...exercises, newExercise]);
    setSelectedExercise(null);
    setExerciseSets("3");
    setExerciseReps("12");
    setExerciseWeight("");
  };

  const removeExercise = (id) => {
    setExercises(exercises.filter((e) => e.id !== id));
  };

  const createPlan = async () => {
    if (!planName.trim()) {
      Alert.alert("Enter plan name");
      return;
    }
    if (exercises.length === 0) {
      Alert.alert("Add at least one exercise");
      return;
    }

    setLoading(true);
    try {
      const payload = {
        clientId,
        name: planName,
        description,
        durationWeeks: parseInt(durationWeeks),
        level,
        exercises: exercises.map((e) => ({
          exerciseId: e.exerciseId,
          sets: e.sets,
          reps: e.reps,
          weight: e.weight,
        })),
      };

      const res = await axios.post(
        `${API_BASE}/api/trainer/plans`,
        payload,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (res.data.success) {
        Alert.alert("Plan created successfully!");
        resetForm();
        onClose();
        onPlanCreated?.();
      }
    } catch (err) {
      Alert.alert("Error", err.response?.data?.error || "Failed to create plan");
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setPlanName("");
    setDescription("");
    setDurationWeeks("8");
    setLevel("BEGINNER");
    setExercises([]);
    setSelectedExercise(null);
    setStep(1);
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="slide">
      <View style={styles.modalOverlay}>
        <View style={styles.modal}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Create Workout Plan</Text>
            <TouchableOpacity onPress={handleClose}>
              <MaterialCommunityIcons name="close" size={24} color={WHITE} />
            </TouchableOpacity>
          </View>

          {step === 1 ? (
            <ScrollView style={styles.content}>
              <Text style={styles.stepTitle}>Step 1: Plan Details</Text>

              <Text style={styles.label}>Plan Name *</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g., Strength Building"
                placeholderTextColor={MUTED}
                value={planName}
                onChangeText={setPlanName}
              />

              <Text style={styles.label}>Description</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="Add notes about this plan..."
                placeholderTextColor={MUTED}
                value={description}
                onChangeText={setDescription}
                multiline
                numberOfLines={3}
              />

              <View style={styles.row}>
                <View style={styles.column}>
                  <Text style={styles.label}>Duration (weeks) *</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="8"
                    placeholderTextColor={MUTED}
                    value={durationWeeks}
                    onChangeText={setDurationWeeks}
                    keyboardType="numeric"
                  />
                </View>
                <View style={styles.column}>
                  <Text style={styles.label}>Level *</Text>
                  <View style={styles.levelSelector}>
                    {["BEGINNER", "INTERMEDIATE", "ADVANCED"].map((lv) => (
                      <TouchableOpacity
                        key={lv}
                        style={[
                          styles.levelBtn,
                          level === lv && styles.levelBtnActive,
                        ]}
                        onPress={() => setLevel(lv)}
                      >
                        <Text
                          style={[
                            styles.levelBtnText,
                            level === lv && styles.levelBtnTextActive,
                          ]}
                        >
                          {lv.substring(0, 3)}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              </View>

              <TouchableOpacity
                style={styles.nextBtn}
                onPress={() => setStep(2)}
              >
                <Text style={styles.nextBtnText}>Next: Add Exercises →</Text>
              </TouchableOpacity>
            </ScrollView>
          ) : (
            <ScrollView style={styles.content}>
              <Text style={styles.stepTitle}>Step 2: Add Exercises</Text>

              {/* Exercise Selection */}
              <Text style={styles.label}>Select Exercise *</Text>
              <View style={styles.exerciseSelector}>
                <FlatList
                  data={availableExercises}
                  keyExtractor={(item) => item.id}
                  renderItem={({ item }) => (
                    <TouchableOpacity
                      style={[
                        styles.exerciseOption,
                        selectedExercise?.id === item.id &&
                          styles.exerciseOptionActive,
                      ]}
                      onPress={() => setSelectedExercise(item)}
                    >
                      <View>
                        <Text style={styles.exerciseName}>{item.name}</Text>
                        <Text style={styles.exerciseCategory}>{item.category}</Text>
                      </View>
                      {selectedExercise?.id === item.id && (
                        <MaterialCommunityIcons
                          name="check-circle"
                          size={20}
                          color={PRIMARY}
                        />
                      )}
                    </TouchableOpacity>
                  )}
                  scrollEnabled={false}
                  nestedScrollEnabled={true}
                />
              </View>

              {selectedExercise && (
                <View style={styles.exerciseConfig}>
                  <Text style={styles.configTitle}>Configure: {selectedExercise.name}</Text>

                  <View style={styles.configRow}>
                    <View style={styles.configColumn}>
                      <Text style={styles.label}>Sets</Text>
                      <TextInput
                        style={styles.configInput}
                        value={exerciseSets}
                        onChangeText={setExerciseSets}
                        keyboardType="numeric"
                      />
                    </View>
                    <View style={styles.configColumn}>
                      <Text style={styles.label}>Reps</Text>
                      <TextInput
                        style={styles.configInput}
                        value={exerciseReps}
                        onChangeText={setExerciseReps}
                        keyboardType="numeric"
                      />
                    </View>
                    <View style={styles.configColumn}>
                      <Text style={styles.label}>Weight (kg)</Text>
                      <TextInput
                        style={styles.configInput}
                        value={exerciseWeight}
                        onChangeText={setExerciseWeight}
                        keyboardType="decimal-pad"
                      />
                    </View>
                  </View>

                  <TouchableOpacity
                    style={styles.addExerciseBtn}
                    onPress={addExercise}
                  >
                    <MaterialCommunityIcons name="plus" size={20} color={DARK} />
                    <Text style={styles.addExerciseBtnText}>Add to Plan</Text>
                  </TouchableOpacity>
                </View>
              )}

              {/* Added Exercises List */}
              {exercises.length > 0 && (
                <View>
                  <Text style={styles.addedTitle}>
                    Added Exercises ({exercises.length})
                  </Text>
                  {exercises.map((ex) => (
                    <View key={ex.id} style={styles.addedExercise}>
                      <View style={styles.addedExerciseInfo}>
                        <Text style={styles.addedExerciseName}>{ex.exerciseName}</Text>
                        <Text style={styles.addedExerciseDetails}>
                          {ex.sets}×{ex.reps} {ex.weight > 0 ? `@ ${ex.weight}kg` : ""}
                        </Text>
                      </View>
                      <TouchableOpacity
                        onPress={() => removeExercise(ex.id)}
                        style={styles.removeBtn}
                      >
                        <MaterialCommunityIcons name="trash-can" size={20} color={PRIMARY} />
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>
              )}

              <View style={styles.stepButtons}>
                <TouchableOpacity
                  style={[styles.stepBtn, { backgroundColor: CARD }]}
                  onPress={() => setStep(1)}
                >
                  <Text style={[styles.stepBtnText, { color: MUTED }]}>← Back</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.stepBtn,
                    { backgroundColor: PRIMARY },
                    loading && { opacity: 0.6 },
                  ]}
                  onPress={createPlan}
                  disabled={loading}
                >
                  {loading ? (
                    <ActivityIndicator size="small" color={DARK} />
                  ) : (
                    <Text style={[styles.stepBtnText, { color: DARK }]}>Create Plan</Text>
                  )}
                </TouchableOpacity>
              </View>
            </ScrollView>
          )}
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.9)",
    justifyContent: "flex-end",
  },
  modal: {
    backgroundColor: DARKER,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: "90%",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: BORDER,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: WHITE,
  },
  content: {
    padding: 20,
  },
  stepTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: PRIMARY,
    marginBottom: 16,
  },
  label: {
    fontSize: 12,
    color: MUTED,
    fontWeight: "600",
    marginBottom: 8,
    marginTop: 12,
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
  },
  textArea: {
    height: 80,
    textAlignVertical: "top",
  },
  row: {
    flexDirection: "row",
    gap: 12,
  },
  column: {
    flex: 1,
  },
  levelSelector: {
    flexDirection: "row",
    gap: 8,
  },
  levelBtn: {
    flex: 1,
    borderRadius: 8,
    paddingVertical: 10,
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: BORDER,
    alignItems: "center",
  },
  levelBtnActive: {
    backgroundColor: PRIMARY,
    borderColor: PRIMARY,
  },
  levelBtnText: {
    fontSize: 12,
    fontWeight: "600",
    color: MUTED,
  },
  levelBtnTextActive: {
    color: DARK,
  },
  nextBtn: {
    backgroundColor: PRIMARY,
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: 24,
    marginBottom: 40,
  },
  nextBtnText: {
    color: DARK,
    fontSize: 14,
    fontWeight: "700",
  },

  // Exercise Selection
  exerciseSelector: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: BORDER,
    backgroundColor: CARD,
    marginBottom: 16,
    maxHeight: 250,
  },
  exerciseOption: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: BORDER,
  },
  exerciseOptionActive: {
    backgroundColor: "rgba(0,255,135,0.1)",
  },
  exerciseName: {
    fontSize: 14,
    fontWeight: "600",
    color: WHITE,
  },
  exerciseCategory: {
    fontSize: 11,
    color: MUTED,
    marginTop: 2,
  },

  // Exercise Config
  exerciseConfig: {
    backgroundColor: CARD,
    borderRadius: 10,
    padding: 16,
    borderWidth: 1,
    borderColor: BORDER,
    marginBottom: 16,
  },
  configTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: PRIMARY,
    marginBottom: 12,
  },
  configRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 12,
  },
  configColumn: {
    flex: 1,
  },
  configInput: {
    backgroundColor: DARKER,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 10,
    color: WHITE,
    fontSize: 13,
    borderWidth: 1,
    borderColor: BORDER,
  },
  addExerciseBtn: {
    backgroundColor: PRIMARY,
    borderRadius: 8,
    paddingVertical: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  addExerciseBtnText: {
    color: DARK,
    fontSize: 13,
    fontWeight: "700",
  },

  // Added Exercises
  addedTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: WHITE,
    marginBottom: 12,
    marginTop: 20,
  },
  addedExercise: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: CARD,
    borderRadius: 10,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: BORDER,
  },
  addedExerciseInfo: {
    flex: 1,
  },
  addedExerciseName: {
    fontSize: 13,
    fontWeight: "600",
    color: WHITE,
  },
  addedExerciseDetails: {
    fontSize: 12,
    color: MUTED,
    marginTop: 2,
  },
  removeBtn: {
    padding: 8,
  },

  // Step Buttons
  stepButtons: {
    flexDirection: "row",
    gap: 12,
    marginTop: 24,
    marginBottom: 40,
  },
  stepBtn: {
    flex: 1,
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  stepBtnText: {
    fontSize: 14,
    fontWeight: "700",
  },
});

export default TrainerPlanModal;
