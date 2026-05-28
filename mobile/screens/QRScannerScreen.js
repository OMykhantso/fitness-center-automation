import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, Modal } from 'react-native';
import { BarCodeScanner } from 'expo-barcode-scanner';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import API_BASE from '../config';
import { log, warn, error } from '../logger';
const PRIMARY = '#00ff87';
const DARK = '#0a0a0a';
const CARD = '#161616';
const BORDER = 'rgba(255,255,255,0.07)';
const MUTED = '#64748b';
const WHITE = '#f1f5f9';

export default function QRScannerScreen() {
  const [hasPermission, setHasPermission] = useState(null);
  const [scanned, setScanned] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [loading, setLoading] = useState(false);
  const [checkInMode, setCheckInMode] = useState(true); // true = check-in, false = check-out

  useEffect(() => {
    (async () => {
      const { status } = await BarCodeScanner.requestPermissionsAsync();
      setHasPermission(status === 'granted');
    })();
  }, []);

  const handleBarCodeScanned = async ({ type, data }) => {
    setScanned(true);
    setScanning(false);
    setLoading(true);

    try {
      const endpoint = checkInMode ? '/api/gym-check-ins/check-in' : '/api/gym-check-ins/check-out';
      const response = await axios.post(`${API_BASE}${endpoint}`, {
        qrCode: data,
      });

      Alert.alert(
        'Успішно',
        response.data.message || (checkInMode ? 'Вхід зареєстровано!' : 'Вихід зареєстровано!'),
        [{ text: 'OK', onPress: () => setScanned(false) }]
      );
    } catch (error) {
      error('Scan error:', error);
      Alert.alert(
        'Помилка',
        error.response?.data?.error || 'Не вдалося обробити QR код',
        [{ text: 'OK', onPress: () => setScanned(false) }]
      );
    } finally {
      setLoading(false);
    }
  };

  if (hasPermission === null) {
    return (
      <View style={styles.container}>
        <Text style={styles.text}>Запит дозволу на камеру...</Text>
      </View>
    );
  }

  if (hasPermission === false) {
    return (
      <View style={styles.container}>
        <Text style={styles.text}>Немає доступу до камери</Text>
        <Text style={styles.subText}>Будь ласка, увімкніть дозвіл на камеру в налаштуваннях</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>QR Сканер</Text>
        <Text style={styles.subtitle}>
          {checkInMode ? 'Скануйте QR для входу' : 'Скануйте QR для виходу'}
        </Text>
      </View>

      <View style={styles.modeToggle}>
        <TouchableOpacity
          style={[styles.modeButton, checkInMode && styles.modeButtonActive]}
          onPress={() => setCheckInMode(true)}
        >
          <Text style={[styles.modeButtonText, checkInMode && styles.modeButtonTextActive]}>
            🚪 Вхід
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.modeButton, !checkInMode && styles.modeButtonActive]}
          onPress={() => setCheckInMode(false)}
        >
          <Text style={[styles.modeButtonText, !checkInMode && styles.modeButtonTextActive]}>
            👋 Вихід
          </Text>
        </TouchableOpacity>
      </View>

      {scanning ? (
        <View style={styles.scannerContainer}>
          <BarCodeScanner
            onBarCodeScanned={scanned ? undefined : handleBarCodeScanned}
            style={StyleSheet.absoluteFillObject}
          />
          <View style={styles.scannerOverlay}>
            <View style={styles.scannerFrame} />
          </View>
          <TouchableOpacity
            style={styles.cancelButton}
            onPress={() => {
              setScanning(false);
              setScanned(false);
            }}
          >
            <Text style={styles.cancelButtonText}>Скасувати</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.buttonContainer}>
          <TouchableOpacity
            style={[styles.scanButton, loading && styles.scanButtonDisabled]}
            onPress={() => {
              setScanning(true);
              setScanned(false);
            }}
            disabled={loading}
          >
            <Text style={styles.scanButtonText}>
              {loading ? 'Обробка...' : 'Почати сканування'}
            </Text>
          </TouchableOpacity>
        </View>
      )}

      <View style={styles.instructions}>
        <Text style={styles.instructionsTitle}>💡 Інструкції:</Text>
        <Text style={styles.instructionsText}>1. Оберіть режим (Вхід/Вихід)</Text>
        <Text style={styles.instructionsText}>2. Натисніть "Почати сканування"</Text>
        <Text style={styles.instructionsText}>3. Наведіть камеру на QR код</Text>
        <Text style={styles.instructionsText}>4. Дочекайтеся автоматичного розпізнавання</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: DARK,
    padding: 20,
  },
  header: {
    marginBottom: 20,
    alignItems: 'center',
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: WHITE,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: MUTED,
  },
  text: {
    fontSize: 16,
    color: WHITE,
    textAlign: 'center',
    fontWeight: '600',
  },
  subText: {
    fontSize: 13,
    color: MUTED,
    textAlign: 'center',
    marginTop: 10,
  },
  modeToggle: {
    flexDirection: 'row',
    marginBottom: 20,
    backgroundColor: CARD,
    borderRadius: 10,
    padding: 4,
    borderWidth: 1,
    borderColor: BORDER,
    gap: 4,
  },
  modeButton: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: 8,
    backgroundColor: 'transparent',
  },
  modeButtonActive: {
    backgroundColor: PRIMARY,
  },
  modeButtonText: {
    fontSize: 14,
    color: MUTED,
    fontWeight: '600',
  },
  modeButtonTextActive: {
    color: DARK,
    fontWeight: '800',
  },
  scannerContainer: {
    flex: 1,
    position: 'relative',
    borderRadius: 14,
    overflow: 'hidden',
    marginBottom: 20,
  },
  scannerOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  scannerFrame: {
    width: 250,
    height: 250,
    borderWidth: 3,
    borderColor: PRIMARY,
    borderRadius: 14,
    backgroundColor: 'transparent',
  },
  cancelButton: {
    position: 'absolute',
    bottom: 40,
    alignSelf: 'center',
    backgroundColor: '#ef4444',
    paddingHorizontal: 32,
    paddingVertical: 12,
    borderRadius: 10,
  },
  cancelButtonText: {
    color: WHITE,
    fontSize: 15,
    fontWeight: '700',
  },
  buttonContainer: {
    marginBottom: 20,
  },
  scanButton: {
    backgroundColor: PRIMARY,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  scanButtonDisabled: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    opacity: 0.5,
  },
  scanButtonText: {
    color: DARK,
    fontSize: 16,
    fontWeight: '800',
  },
  instructions: {
    backgroundColor: CARD,
    padding: 16,
    borderRadius: 12,
    marginTop: 20,
    borderWidth: 1,
    borderColor: BORDER,
  },
  instructionsTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: WHITE,
    marginBottom: 12,
  },
  instructionsText: {
    fontSize: 13,
    color: MUTED,
    marginBottom: 6,
    lineHeight: 20,
  },
});
