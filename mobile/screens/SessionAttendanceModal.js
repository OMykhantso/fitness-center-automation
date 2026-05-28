import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
  TextInput,
  FlatList,
} from "react-native";
import axios from "axios";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { CameraView, useCameraPermissions } from "expo-camera";
import API_BASE from "../config";
import { log, warn, error } from '../logger';

const PRIMARY = "#00ff87";
const DARK = "#0a0a0a";
const DARKER = "#111111";
const CARD = "#161616";
const BORDER = "rgba(255,255,255,0.07)";
const WHITE = "#f1f5f9";
const MUTED = "#64748b";

const SessionAttendanceModal = ({ visible, onClose, session, token, onAttendanceMarked }) => {
  const [loading, setLoading] = useState(false);
  const [scanned, setScanned] = useState(false);
  const [useManualCode, setUseManualCode] = useState(false);
  const [manualCode, setManualCode] = useState("");
  const [cameraPermission, requestCameraPermission] = useCameraPermissions();
  const [attendanceList, setAttendanceList] = useState([]);

  useEffect(() => {
    if (visible && session) {
      loadAttendance();
    }
  }, [visible, session]);

  const loadAttendance = async () => {
    try {
      const res = await axios.get(
        `${API_BASE}/api/trainer/sessions/${session.id}/attendance`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (res.data.success) {
        setAttendanceList(res.data.data);
      }
    } catch (err) {
      error("Failed to load attendance:", err);
    }
  };

  const handleBarcodeScanned = async ({ data }) => {
    setScanned(true);
    await markAttendance(data);
  };

  const markAttendance = async (code) => {
    setLoading(true);
    try {
      const res = await axios.post(
        `${API_BASE}/api/trainer/sessions/${session.id}/attendance`,
        { qrCode: code },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (res.data.success) {
        Alert.alert("Success", "Attendance marked!");
        setManualCode("");
        await loadAttendance();
        setScanned(false);
      }
    } catch (err) {
      Alert.alert(
        "Error",
        err.response?.data?.error || "Failed to mark attendance"
      );
      setScanned(false);
    } finally {
      setLoading(false);
    }
  };

  const handleManualCode = () => {
    if (!manualCode.trim()) {
      Alert.alert("Enter QR code");
      return;
    }
    markAttendance(manualCode);
  };

  if (!session) return null;

  return (
    <Modal visible={visible} transparent animationType="slide">
      <View style={styles.modalOverlay}>
        <View style={styles.modal}>
          <View style={styles.header}>
            <View>
              <Text style={styles.title}>Session Attendance</Text>
              <Text style={styles.subtitle}>{session.title}</Text>
            </View>
            <TouchableOpacity onPress={onClose}>
              <MaterialCommunityIcons name="close" size={24} color={WHITE} />
            </TouchableOpacity>
          </View>

          {!useManualCode ? (
            <>
              {/* QR Scanner */}
              {cameraPermission?.granted ? (
                <View style={styles.scannerContainer}>
                  <CameraView
                    style={styles.scanner}
                    barcodeScannerSettings={{
                      barcodeTypes: ["qr"],
                    }}
                    onBarcodeScanned={scanned ? undefined : handleBarcodeScanned}
                  />
                  <View style={styles.scannerOverlay}>
                    <View style={styles.scanBox} />
                    <Text style={styles.scanText}>Scan QR Code</Text>
                  </View>

                  {scanned && (
                    <TouchableOpacity
                      style={styles.rescanBtn}
                      onPress={() => setScanned(false)}
                    >
                      <Text style={styles.rescanBtnText}>Scan Again</Text>
                    </TouchableOpacity>
                  )}
                </View>
              ) : (
                <View style={styles.permissionContainer}>
                  <MaterialCommunityIcons name="camera" size={48} color={MUTED} />
                  <Text style={styles.permissionText}>Camera permission required</Text>
                  <TouchableOpacity
                    style={styles.permissionBtn}
                    onPress={requestCameraPermission}
                  >
                    <Text style={styles.permissionBtnText}>Grant Permission</Text>
                  </TouchableOpacity>
                </View>
              )}

              <TouchableOpacity
                style={styles.switchModeBtn}
                onPress={() => setUseManualCode(true)}
              >
                <MaterialCommunityIcons name="keyboard" size={20} color={PRIMARY} />
                <Text style={styles.switchModeText}>Enter Code Manually</Text>
              </TouchableOpacity>
            </>
          ) : (
            <View style={styles.manualContainer}>
              <TextInput
                style={styles.manualInput}
                placeholder="Paste QR code value"
                placeholderTextColor={MUTED}
                value={manualCode}
                onChangeText={setManualCode}
                editable={!loading}
              />
              <TouchableOpacity
                style={[styles.manualBtn, loading && { opacity: 0.6 }]}
                onPress={handleManualCode}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator size="small" color={DARK} />
                ) : (
                  <Text style={styles.manualBtnText}>Mark Attendance</Text>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.switchModeBtn}
                onPress={() => setUseManualCode(false)}
              >
                <MaterialCommunityIcons name="qrcode" size={20} color={PRIMARY} />
                <Text style={styles.switchModeText}>Use QR Scanner</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Attendance List */}
          <ScrollView style={styles.attendanceList}>
            <Text style={styles.listTitle}>Marked Attendance ({attendanceList.length})</Text>

            {attendanceList.length === 0 ? (
              <View style={styles.emptyState}>
                <MaterialCommunityIcons name="clipboard-check" size={40} color={MUTED} />
                <Text style={styles.emptyText}>No attendance yet</Text>
              </View>
            ) : (
              <FlatList
                data={attendanceList}
                keyExtractor={(item) => item.id}
                renderItem={({ item }) => (
                  <View style={styles.attendanceItem}>
                    <View style={styles.attendanceInfo}>
                      <Text style={styles.attendanceName}>{item.clientName}</Text>
                      <Text style={styles.attendanceTime}>
                        {new Date(item.markedAt).toLocaleTimeString()}
                      </Text>
                    </View>
                    <MaterialCommunityIcons
                      name="check-circle"
                      size={24}
                      color={PRIMARY}
                    />
                  </View>
                )}
                scrollEnabled={false}
              />
            )}
          </ScrollView>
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
    maxHeight: "95%",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: BORDER,
  },
  title: {
    fontSize: 18,
    fontWeight: "800",
    color: WHITE,
  },
  subtitle: {
    fontSize: 13,
    color: MUTED,
    marginTop: 4,
  },

  // Scanner
  scannerContainer: {
    height: 300,
    overflow: "hidden",
    position: "relative",
  },
  scanner: {
    flex: 1,
  },
  scannerOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: "center",
    alignItems: "center",
  },
  scanBox: {
    width: 250,
    height: 250,
    borderWidth: 2,
    borderColor: PRIMARY,
    borderRadius: 10,
  },
  scanText: {
    color: PRIMARY,
    fontSize: 14,
    fontWeight: "600",
    marginTop: 16,
  },
  rescanBtn: {
    position: "absolute",
    bottom: 16,
    alignSelf: "center",
    backgroundColor: PRIMARY,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
  },
  rescanBtnText: {
    color: DARK,
    fontWeight: "700",
    fontSize: 14,
  },

  // Permission
  permissionContainer: {
    height: 300,
    justifyContent: "center",
    alignItems: "center",
  },
  permissionText: {
    color: MUTED,
    fontSize: 14,
    marginTop: 12,
  },
  permissionBtn: {
    backgroundColor: PRIMARY,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
    marginTop: 12,
  },
  permissionBtnText: {
    color: DARK,
    fontWeight: "700",
    fontSize: 13,
  },

  // Switch Mode
  switchModeBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: BORDER,
  },
  switchModeText: {
    color: PRIMARY,
    fontSize: 13,
    fontWeight: "600",
  },

  // Manual Entry
  manualContainer: {
    padding: 20,
  },
  manualInput: {
    backgroundColor: CARD,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 12,
    color: WHITE,
    fontSize: 14,
    borderWidth: 1,
    borderColor: BORDER,
    marginBottom: 12,
  },
  manualBtn: {
    backgroundColor: PRIMARY,
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: "center",
  },
  manualBtnText: {
    color: DARK,
    fontWeight: "700",
    fontSize: 14,
  },

  // Attendance List
  attendanceList: {
    maxHeight: 300,
    padding: 20,
    paddingTop: 16,
  },
  listTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: WHITE,
    marginBottom: 12,
  },
  emptyState: {
    alignItems: "center",
    paddingVertical: 30,
  },
  emptyText: {
    color: MUTED,
    fontSize: 13,
    marginTop: 8,
  },
  attendanceItem: {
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
  attendanceInfo: {
    flex: 1,
  },
  attendanceName: {
    fontSize: 13,
    fontWeight: "600",
    color: WHITE,
  },
  attendanceTime: {
    fontSize: 12,
    color: MUTED,
    marginTop: 2,
  },
});

export default SessionAttendanceModal;
