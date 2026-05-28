import React, { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Image,
  ActivityIndicator,
  Alert,
  Platform,
  SafeAreaView,
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import API_BASE from "../config";

const PRIMARY = "#00ff87";
const DARK = "#0a0a0a";
const CARD = "#161616";
const BORDER = "rgba(255,255,255,0.07)";
const MUTED = "#64748b";
const WHITE = "#f1f5f9";

export default function NutritionScannerScreen({ token }) {
  const [imageUri, setImageUri] = useState(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  // ─── Pick from library ──────────────────────────────────────────────────────
  const pickFromLibrary = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("Дозвіл", "Потрібен доступ до галереї фото");
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 0.8,
    });
    if (!res.canceled && res.assets?.[0]) {
      setImageUri(res.assets[0].uri);
      setResult(null);
      setError(null);
    }
  };

  // ─── Take a photo ───────────────────────────────────────────────────────────
  const takePhoto = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("Дозвіл", "Потрібен доступ до камери");
      return;
    }
    const res = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      quality: 0.8,
    });
    if (!res.canceled && res.assets?.[0]) {
      setImageUri(res.assets[0].uri);
      setResult(null);
      setError(null);
    }
  };

  // ─── Analyze ────────────────────────────────────────────────────────────────
  const analyzeImage = async (uri) => {
    setLoading(true);
    setError(null);
    try {
      const formData = new FormData();
      if (uri) {
        const filename = uri.split("/").pop() || "food.jpg";
        const ext = filename.split(".").pop()?.toLowerCase() || "jpg";
        const mimeMap = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp" };
        formData.append("image", {
          uri: Platform.OS === "android" ? uri : uri.replace("file://", ""),
          name: filename,
          type: mimeMap[ext] || "image/jpeg",
        });
      }

      const response = await fetch(`${API_BASE}/api/nutrition/analyze`, {
        method: "POST",
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: formData,
      });

      if (!response.ok) throw new Error("Помилка аналізу");
      const data = await response.json();
      setResult(data);
    } catch (e) {
      setError(e.message || "Помилка з'єднання з сервером");
    } finally {
      setLoading(false);
    }
  };

  const handleDemo = () => analyzeImage(null);

  const reset = () => {
    setImageUri(null);
    setResult(null);
    setError(null);
  };

  // ─── Macro bar ──────────────────────────────────────────────────────────────
  const MacroBar = ({ protein, fat, carbs }) => {
    const total = protein + fat + carbs;
    if (total === 0) return null;
    const pP = (protein / total) * 100;
    const pF = (fat / total) * 100;
    const pC = (carbs / total) * 100;
    return (
      <View style={{ marginTop: 8 }}>
        <View style={{ flexDirection: "row", borderRadius: 6, overflow: "hidden", height: 10 }}>
          <View style={{ width: `${pP}%`, backgroundColor: "#3b82f6" }} />
          <View style={{ width: `${pF}%`, backgroundColor: "#eab308" }} />
          <View style={{ width: `${pC}%`, backgroundColor: PRIMARY }} />
        </View>
        <View style={{ flexDirection: "row", gap: 12, marginTop: 4 }}>
          <Text style={s.legend}><Text style={{ color: "#3b82f6" }}>●</Text> Б {protein}г</Text>
          <Text style={s.legend}><Text style={{ color: "#eab308" }}>●</Text> Ж {fat}г</Text>
          <Text style={s.legend}><Text style={{ color: PRIMARY }}>●</Text> В {carbs}г</Text>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={s.root}>
      <ScrollView style={s.root} contentContainerStyle={{ paddingBottom: 40, paddingHorizontal: 0 }}>
      {/* Header */}
      <View style={s.header}>
        <Text style={s.title}>🥗 Smart Nutrition</Text>
        <View style={s.badge}>
          <Text style={s.badgeText}>AI</Text>
        </View>
      </View>
      <Text style={s.subtitle}>Сфотографуй їжу — AI визначить КБЖУ</Text>

      {/* Image Preview */}
      <View style={s.card}>
        {imageUri ? (
          <Image source={{ uri: imageUri }} style={s.preview} />
        ) : (
          <View style={s.placeholder}>
            <Text style={s.placeholderIcon}>📷</Text>
            <Text style={s.placeholderText}>Фото не обрано</Text>
          </View>
        )}

        {/* Buttons */}
        <View style={s.btnRow}>
          <TouchableOpacity style={s.btnSecondary} onPress={pickFromLibrary}>
            <Text style={s.btnSecondaryText}>🖼 Галерея</Text>
          </TouchableOpacity>
          <TouchableOpacity style={s.btnSecondary} onPress={takePhoto}>
            <Text style={s.btnSecondaryText}>📸 Камера</Text>
          </TouchableOpacity>
        </View>

        {imageUri && (
          <TouchableOpacity
            style={[s.btnPrimary, loading && s.btnDisabled]}
            onPress={() => analyzeImage(imageUri)}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color={DARK} size="small" />
            ) : (
              <Text style={s.btnPrimaryText}>✨ Аналізувати КБЖУ</Text>
            )}
          </TouchableOpacity>
        )}

        {!imageUri && (
          <TouchableOpacity
            style={[s.btnDemo, loading && s.btnDisabled]}
            onPress={handleDemo}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color={DARK} size="small" />
            ) : (
              <Text style={s.btnPrimaryText}>⚡ Демо (без фото)</Text>
            )}
          </TouchableOpacity>
        )}

        {imageUri && !loading && (
          <TouchableOpacity style={s.btnReset} onPress={reset}>
            <Text style={s.btnResetText}>Очистити</Text>
          </TouchableOpacity>
        )}

        {error && (
          <View style={s.errorBox}>
            <Text style={s.errorText}>{error}</Text>
          </View>
        )}
      </View>

      {/* Results */}
      {result && (
        <>
          {result.is_demo && (
            <View style={s.demoNote}>
              <Text style={s.demoNoteText}>
                ⚡ Демо-режим. Додай LOGMEAL_API_KEY в .env для реального аналізу
              </Text>
            </View>
          )}

          {/* Totals */}
          <View style={s.card}>
            <Text style={s.cardTitle}>🔥 Харчова цінність</Text>
            <View style={s.macroGrid}>
              {[
                { label: "Калорії", value: result.totals.calories, unit: "ккал", color: "#f97316", icon: "🔥" },
                { label: "Білки",   value: result.totals.protein,   unit: "г",    color: "#3b82f6", icon: "💪" },
                { label: "Жири",    value: result.totals.fat,        unit: "г",    color: "#eab308", icon: "🧈" },
                { label: "Вуглев.", value: result.totals.carbohydrates, unit: "г", color: PRIMARY,   icon: "🌾" },
              ].map((m) => (
                <View key={m.label} style={s.macroBox}>
                  <Text style={s.macroIcon}>{m.icon}</Text>
                  <Text style={[s.macroValue, { color: m.color }]}>
                    {m.value}<Text style={s.macroUnit}> {m.unit}</Text>
                  </Text>
                  <Text style={s.macroLabel}>{m.label}</Text>
                </View>
              ))}
            </View>
            <MacroBar
              protein={result.totals.protein}
              fat={result.totals.fat}
              carbs={result.totals.carbohydrates}
            />
          </View>

          {/* Detected Foods */}
          {result.foods?.length > 0 && (
            <View style={s.card}>
              <Text style={s.cardTitle}>🍽 Виявлені продукти</Text>
              {result.foods.map((f, i) => (
                <View key={i} style={s.foodRow}>
                  <Text style={s.foodName}>{f.name}</Text>
                  <View style={s.foodBadge}>
                    <Text style={s.foodBadgeText}>{Math.round(f.probability * 100)}%</Text>
                  </View>
                </View>
              ))}
            </View>
          )}

          {/* Recommendations */}
          <View style={s.card}>
            <Text style={s.cardTitle}>🧠 AI Рекомендації</Text>
            {result.recommendations?.ai ? (
              <Text style={s.recText}>{result.recommendations.ai}</Text>
            ) : (
              result.recommendations?.simple?.map((r, i) => (
                <Text key={i} style={s.recItem}>{r}</Text>
              ))
            )}
          </View>
        </>
      )}
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: DARK },
  header: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 16, paddingTop: 8, paddingBottom: 4 },
  title: { fontSize: 26, fontWeight: "900", color: WHITE },
  badge: { backgroundColor: PRIMARY, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 2 },
  badgeText: { color: DARK, fontSize: 11, fontWeight: "800" },
  subtitle: { color: MUTED, fontSize: 13, paddingHorizontal: 16, marginBottom: 16 },

  card: { backgroundColor: CARD, borderRadius: 16, marginHorizontal: 16, marginBottom: 12, padding: 16, borderWidth: 1, borderColor: BORDER },
  cardTitle: { color: WHITE, fontSize: 15, fontWeight: "700", marginBottom: 12 },

  preview: { width: "100%", height: 200, borderRadius: 12, marginBottom: 12 },
  placeholder: { height: 160, borderRadius: 12, backgroundColor: "#1a1a1a", alignItems: "center", justifyContent: "center", marginBottom: 12, borderWidth: 1, borderColor: BORDER, borderStyle: "dashed" },
  placeholderIcon: { fontSize: 36, marginBottom: 6 },
  placeholderText: { color: MUTED, fontSize: 13 },

  btnRow: { flexDirection: "row", gap: 8, marginBottom: 8 },
  btnSecondary: { flex: 1, padding: 10, borderRadius: 10, borderWidth: 1, borderColor: BORDER, alignItems: "center", backgroundColor: "#1e1e1e" },
  btnSecondaryText: { color: WHITE, fontSize: 13, fontWeight: "600" },
  btnPrimary: { backgroundColor: PRIMARY, borderRadius: 12, padding: 14, alignItems: "center", marginBottom: 6 },
  btnDemo: { backgroundColor: "#334155", borderRadius: 12, padding: 14, alignItems: "center", marginBottom: 6 },
  btnPrimaryText: { color: DARK, fontSize: 15, fontWeight: "800" },
  btnReset: { alignItems: "center", paddingVertical: 6 },
  btnResetText: { color: MUTED, fontSize: 13 },
  btnDisabled: { opacity: 0.5 },

  errorBox: { backgroundColor: "rgba(239,68,68,0.1)", borderRadius: 8, padding: 10, borderWidth: 1, borderColor: "rgba(239,68,68,0.3)", marginTop: 8 },
  errorText: { color: "#f87171", fontSize: 13 },

  demoNote: { marginHorizontal: 16, marginBottom: 8, backgroundColor: "rgba(234,179,8,0.1)", borderRadius: 10, padding: 10, borderWidth: 1, borderColor: "rgba(234,179,8,0.3)" },
  demoNoteText: { color: "#fbbf24", fontSize: 12 },

  macroGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  macroBox: { flex: 1, minWidth: "44%", backgroundColor: "#1a1a1a", borderRadius: 12, padding: 12 },
  macroIcon: { fontSize: 20, marginBottom: 4 },
  macroValue: { fontSize: 22, fontWeight: "800" },
  macroUnit: { fontSize: 12, fontWeight: "400", color: MUTED },
  macroLabel: { color: MUTED, fontSize: 11, marginTop: 2 },

  legend: { color: MUTED, fontSize: 11 },

  foodRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: BORDER },
  foodName: { color: WHITE, fontSize: 14, flex: 1 },
  foodBadge: { backgroundColor: "#1e293b", borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 },
  foodBadgeText: { color: MUTED, fontSize: 11 },

  recText: { color: "#cbd5e1", fontSize: 13, lineHeight: 20 },
  recItem: { color: "#cbd5e1", fontSize: 13, lineHeight: 22 },
});
