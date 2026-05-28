import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  ScrollView,
  RefreshControl,
  Platform,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import API_BASE from '../config';
import { log, warn, error as logError } from '../logger';

// Заглушка для NFC - в продакшн версії потрібно встановити expo-nfc
const NFC = {
  isAvailableAsync: async () => Platform.OS !== 'web',
  isEnabledAsync: async () => true,
  addNdefListener: (callback) => ({
    remove: () => {},
  }),
  enableNFC: () => {},
};
const PRIMARY = '#00ff87';
const DARK = '#0a0a0a';
const DARKER = '#111111';
const CARD = '#161616';
const BORDER = 'rgba(255,255,255,0.07)';
const MUTED = '#64748b';
const WHITE = '#f1f5f9';

export default function NFCCheckInScreen({ user, token, apiBase = API_BASE }) {
  const [isNFCSupported, setIsNFCSupported] = useState(false);
  const [isNFCEnabled, setIsNFCEnabled] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [loading, setLoading] = useState(true);
  const [checkInMode, setCheckInMode] = useState(true); // true = check-in, false = check-out
  const [stats, setStats] = useState(null);
  const [recentCheckIns, setRecentCheckIns] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    checkNFCAvailability();
  }, []);

  useEffect(() => {
    if (token) {
      loadData();
    }
  }, [token]);

  const checkNFCAvailability = async () => {
    try {
      if (Platform.OS === 'web') {
        setIsNFCSupported(false);
        setLoading(false);
        return;
      }

      const supported = await NFC.isAvailableAsync();
      setIsNFCSupported(supported);

      if (supported) {
        const enabled = await NFC.isEnabledAsync();
        setIsNFCEnabled(enabled);
      }
    } catch (error) {
      error('NFC check error:', error);
      setIsNFCSupported(false);
    }
    setLoading(false);
  };

  const loadData = async () => {
    try {
      if (!token) {
        log('NFC: No token, skipping load');
        return;
      }

        log('NFC: Loading data with token:', token.substring(0, 20) + '...');
      const headers = { Authorization: `Bearer ${token}` };

      // Завантажити статистику
        log('NFC: Fetching stats...');
      const statsResponse = await axios.get(`${apiBase}/api/gym-check-ins/stats`, { headers });
      setStats(statsResponse.data);
        log('NFC: Stats loaded successfully');

      // Завантажити останні відвідування
        log('NFC: Fetching check-ins...');
      const checkInsResponse = await axios.get(`${apiBase}/api/gym-check-ins/my-check-ins?limit=5`, {
        headers,
      });
      setRecentCheckIns(checkInsResponse.data.checkIns || []);
        log('NFC: Check-ins loaded successfully');
    } catch (error) {
      error('NFC Load data error:', error.response?.status, error.response?.data || error.message);
    } finally {
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const startNFCScanning = async () => {
    if (!isNFCSupported) {
      Alert.alert('NFC не підтримується', 'Ваш пристрій не підтримує NFC технологію');
      return;
    }

    if (!isNFCEnabled) {
      Alert.alert(
        'NFC вимкнено',
        'Будь ласка, увімкніть NFC в налаштуваннях пристрою',
        [
          { text: 'Скасувати', style: 'cancel' },
          { 
            text: 'Налаштування', 
            onPress: () => {
              if (Platform.OS === 'android') {
                // На Android можна відкрити налаштування NFC
                NFC.enableNFC?.();
              }
            }
          }
        ]
      );
      return;
    }

    setIsScanning(true);

    try {
      // Підписатися на NFC події
      const subscription = NFC.addNdefListener((event) => {
        handleNFCRead(event);
      });

      // Автоматично зупинити сканування через 30 секунд
      setTimeout(() => {
        if (isScanning) {
          stopNFCScanning(subscription);
          Alert.alert('Час вийшов', 'Сканування NFC зупинено');
        }
      }, 30000);

      return () => {
        subscription?.remove();
      };
    } catch (error) {
      console.error('NFC scan error:', error);
      setIsScanning(false);
      Alert.alert('Помилка', 'Не вдалося розпочати сканування NFC');
    }
  };

  const stopNFCScanning = (subscription) => {
    setIsScanning(false);
    subscription?.remove();
  };

  const handleNFCRead = async (event) => {
    log('NFC Tag detected:', event);

    try {
      // Отримати дані з NFC тегу
      const { ndefMessage } = event;
      if (!ndefMessage || ndefMessage.length === 0) {
        Alert.alert('Помилка', 'NFC тег порожній або не містить даних');
        return;
      }

      // Прочитати перший запис
      const record = ndefMessage[0];
      const tagData = String.fromCharCode.apply(null, record.payload);
      
      log('Tag data:', tagData);

      // Відправити запит на сервер
      await processCheckIn(tagData);
    } catch (err) {
      logError('NFC read error:', err);
      Alert.alert('Помилка', 'Не вдалося прочитати NFC тег');
    }
  };

  const processCheckIn = async (tagData) => {
    try {
      log('Processing check-in with token:', token ? token.substring(0, 20) + '...' : 'NO TOKEN');
      log('apiBase:', apiBase);
      
      const endpoint = checkInMode 
        ? '/api/gym-check-ins/nfc-check-in' 
        : '/api/gym-check-ins/nfc-check-out';
      
      const url = `${apiBase}${endpoint}`;
      log('Full URL:', url);
      
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      log('Headers:', headers);
      
      const response = await axios.post(
        url,
        { nfcTag: tagData },
        { headers }
      );

      setIsScanning(false);

      Alert.alert(
        'Успішно!',
        response.data.message || (checkInMode ? 'Вхід зареєстровано!' : 'Вихід зареєстровано!'),
        [
          {
            text: 'OK',
            onPress: () => {
              // Оновити статистику
              loadData();
            },
          },
        ]
      );
    } catch (err) {
      logError('Check-in error:', err);
      setIsScanning(false);
      
      const errorMsg = err.response?.data?.error || err.message || 'Помилка обробки запиту';
      Alert.alert('Помилка', errorMsg);
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('uk-UA', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatDuration = (minutes) => {
    if (!minutes) return 'В процесі';
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hours > 0) {
      return `${hours}год ${mins}хв`;
    }
    return `${mins}хв`;
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={PRIMARY} />
        <Text style={styles.loadingText}>Завантаження...</Text>
      </View>
    );
  }

  if (!isNFCSupported) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.errorIcon}>📱</Text>
        <Text style={styles.errorTitle}>NFC не підтримується</Text>
        <Text style={styles.errorText}>
          Ваш пристрій не підтримує NFC технологію.{'\n'}
          Використовуйте QR-код для входу в зал.
        </Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={PRIMARY} colors={[PRIMARY]} />
      }
    >
      <Text style={styles.pageTitle}>NFC Прохід</Text>
      <Text style={styles.pageSubtitle}>Використовуйте NFC для швидкого входу</Text>

      {/* NFC Status Card */}
      <View style={styles.statusCard}>
        <View style={styles.statusHeader}>
          <Text style={styles.statusIcon}>📡</Text>
          <View style={{ flex: 1 }}>
            <Text style={styles.statusTitle}>Статус NFC</Text>
            <Text style={[styles.statusText, isNFCEnabled ? styles.statusEnabled : styles.statusDisabled]}>
              {isNFCEnabled ? '✓ Активовано' : '✕ Вимкнено'}
            </Text>
          </View>
        </View>
        {!isNFCEnabled && (
          <TouchableOpacity 
            style={styles.enableBtn}
            onPress={() => {
              Alert.alert(
                'Увімкнути NFC',
                'Перейдіть в налаштування та увімкніть NFC',
                [{ text: 'OK' }]
              );
            }}
          >
            <Text style={styles.enableBtnText}>Увімкнути NFC</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Mode Toggle */}
      <View style={styles.modeCard}>
        <Text style={styles.modeLabel}>Режим:</Text>
        <View style={styles.modeToggle}>
          <TouchableOpacity
            style={[styles.modeButton, checkInMode && styles.modeButtonActive]}
            onPress={() => setCheckInMode(true)}
            disabled={isScanning}
          >
            <Text style={[styles.modeButtonText, checkInMode && styles.modeButtonTextActive]}>
              🚪 Вхід
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.modeButton, !checkInMode && styles.modeButtonActive]}
            onPress={() => setCheckInMode(false)}
            disabled={isScanning}
          >
            <Text style={[styles.modeButtonText, !checkInMode && styles.modeButtonTextActive]}>
              👋 Вихід
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Scan Button */}
      <TouchableOpacity
        style={[styles.scanBtn, isScanning && styles.scanBtnActive, !isNFCEnabled && styles.scanBtnDisabled]}
        onPress={isScanning ? null : startNFCScanning}
        disabled={!isNFCEnabled}
      >
        {isScanning ? (
          <>
            <ActivityIndicator size="large" color={DARK} style={{ marginBottom: 8 }} />
            <Text style={styles.scanBtnText}>Наблизьте NFC тег...</Text>
            <Text style={styles.scanBtnSubtext}>Тримайте телефон біля зчитувача</Text>
          </>
        ) : (
          <>
            <Text style={styles.scanBtnIcon}>📡</Text>
            <Text style={styles.scanBtnText}>
              {checkInMode ? 'Сканувати для входу' : 'Сканувати для виходу'}
            </Text>
            <Text style={styles.scanBtnSubtext}>Натисніть для активації NFC</Text>
          </>
        )}
      </TouchableOpacity>

      {/* Test Mode Button */}
      <TouchableOpacity
        style={[styles.testModeBtn]}
        onPress={async () => {
          try {
            const testTagData = 'TEST_NFC_TAG_12345';
            await processCheckIn(testTagData);
          } catch (error) {
            Alert.alert('Помилка', 'Не вдалося обробити тестовий запит');
          }
        }}
      >
        <Text style={styles.testModeBtnText}>🧪 Тестовий режим - Спавнути відвідування</Text>
      </TouchableOpacity>

      {/* Reset Test Button */}
      <TouchableOpacity
        style={[styles.testModeBtn, { backgroundColor: '#3b3b3b' }]}
        onPress={async () => {
          try {
            setLoading(true);
            const headers = { Authorization: `Bearer ${token}` };
            const response = await axios.post(`${apiBase}/api/gym-check-ins/test-reset`, {}, { headers });
            Alert.alert('Успіх', response.data.message || 'Тестові дані скидані');
            await loadData();
          } catch (err) {
            logError('Reset error:', err);
            Alert.alert('Помилка', err.response?.data?.error || 'Помилка при скиданні');
          } finally {
            setLoading(false);
          }
        }}
      >
        <Text style={styles.testModeBtnText}>🔄 Скинути тестові дані</Text>
      </TouchableOpacity>

      {/* Stats */}
      {stats && (
        <View style={styles.statsCard}>
          <Text style={styles.statsTitle}>Ваша статистика</Text>
          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{stats.totalCheckIns || 0}</Text>
              <Text style={styles.statLabel}>Всього відвідувань</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{stats.thisMonth || 0}</Text>
              <Text style={styles.statLabel}>Цього місяця</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{stats.streak || 0}</Text>
              <Text style={styles.statLabel}>Днів підряд</Text>
            </View>
          </View>
        </View>
      )}

      {/* Recent Check-ins */}
      {recentCheckIns.length > 0 && (
        <View style={styles.historyCard}>
          <Text style={styles.historyTitle}>Останні відвідування</Text>
          {recentCheckIns.map((checkIn, index) => (
            <View key={index} style={styles.historyItem}>
              <View style={styles.historyLeft}>
                <Text style={styles.historyIcon}>{checkIn.checkOutTime ? '✅' : '🔵'}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.historyDate}>{formatDate(checkIn.checkInTime)}</Text>
                  <Text style={styles.historyDuration}>
                    {checkIn.checkOutTime 
                      ? `Тривалість: ${formatDuration(checkIn.duration)}` 
                      : 'Зараз в залі'}
                  </Text>
                </View>
              </View>
            </View>
          ))}
        </View>
      )}

      {/* Instructions */}
      <View style={styles.infoCard}>
        <Text style={styles.infoTitle}>💡 Як використовувати NFC</Text>
        <Text style={styles.infoText}>
          1. Переконайтеся, що NFC увімкнено{'\n'}
          2. Оберіть режим (Вхід/Вихід){'\n'}
          3. Натисніть кнопку сканування{'\n'}
          4. Наблизьте телефон до NFC зчитувача{'\n'}
          5. Дочекайтеся підтвердження
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: DARK,
  },
  centerContainer: {
    flex: 1,
    backgroundColor: DARK,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  loadingText: {
    color: PRIMARY,
    fontSize: 14,
    marginTop: 12,
    fontWeight: '600',
  },
  errorIcon: {
    fontSize: 64,
    marginBottom: 16,
  },
  errorTitle: {
    color: WHITE,
    fontSize: 22,
    fontWeight: '800',
    marginBottom: 8,
    textAlign: 'center',
  },
  errorText: {
    color: MUTED,
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 22,
  },
  pageTitle: {
    color: WHITE,
    fontSize: 26,
    fontWeight: '800',
    marginBottom: 4,
  },
  pageSubtitle: {
    color: MUTED,
    fontSize: 13,
    marginBottom: 16,
  },
  statusCard: {
    backgroundColor: CARD,
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: BORDER,
  },
  statusHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  statusIcon: {
    fontSize: 32,
  },
  statusTitle: {
    color: WHITE,
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 4,
  },
  statusText: {
    fontSize: 13,
    fontWeight: '600',
  },
  statusEnabled: {
    color: PRIMARY,
  },
  statusDisabled: {
    color: '#ef4444',
  },
  enableBtn: {
    backgroundColor: PRIMARY,
    borderRadius: 10,
    padding: 12,
    alignItems: 'center',
    marginTop: 12,
  },
  enableBtnText: {
    color: DARK,
    fontWeight: '700',
    fontSize: 14,
  },
  modeCard: {
    backgroundColor: CARD,
    borderRadius: 14,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: BORDER,
  },
  modeLabel: {
    color: MUTED,
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 10,
  },
  modeToggle: {
    flexDirection: 'row',
    gap: 8,
  },
  modeButton: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 10,
    padding: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: BORDER,
  },
  modeButtonActive: {
    backgroundColor: PRIMARY,
    borderColor: PRIMARY,
  },
  modeButtonText: {
    color: MUTED,
    fontSize: 14,
    fontWeight: '600',
  },
  modeButtonTextActive: {
    color: DARK,
    fontWeight: '800',
  },
  scanBtn: {
    backgroundColor: PRIMARY,
    borderRadius: 16,
    padding: 32,
    alignItems: 'center',
    marginBottom: 16,
    minHeight: 180,
    justifyContent: 'center',
  },
  scanBtnActive: {
    backgroundColor: PRIMARY,
    borderWidth: 3,
    borderColor: DARK,
  },
  scanBtnDisabled: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    opacity: 0.5,
  },
  scanBtnIcon: {
    fontSize: 48,
    marginBottom: 12,
  },
  scanBtnText: {
    color: DARK,
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 4,
  },
  scanBtnSubtext: {
    color: 'rgba(0,0,0,0.6)',
    fontSize: 13,
    fontWeight: '600',
  },
  testModeBtn: {
    backgroundColor: 'rgba(168, 85, 247, 0.3)',
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(168, 85, 247, 0.5)',
  },
  testModeBtnText: {
    color: '#d8b4fe',
    fontSize: 14,
    fontWeight: '700',
  },
  statsCard: {
    backgroundColor: CARD,
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: BORDER,
  },
  statsTitle: {
    color: WHITE,
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 12,
  },
  statsRow: {
    flexDirection: 'row',
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 12,
    borderRightWidth: 1,
    borderRightColor: BORDER,
  },
  statValue: {
    color: PRIMARY,
    fontSize: 20,
    fontWeight: '800',
    marginBottom: 4,
  },
  statLabel: {
    color: MUTED,
    fontSize: 11,
    textAlign: 'center',
  },
  historyCard: {
    backgroundColor: CARD,
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: BORDER,
  },
  historyTitle: {
    color: WHITE,
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 12,
  },
  historyItem: {
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: BORDER,
  },
  historyLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  historyIcon: {
    fontSize: 20,
  },
  historyDate: {
    color: WHITE,
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 2,
  },
  historyDuration: {
    color: MUTED,
    fontSize: 12,
  },
  infoCard: {
    backgroundColor: 'rgba(0,255,135,0.06)',
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(0,255,135,0.2)',
  },
  infoTitle: {
    color: PRIMARY,
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 8,
  },
  infoText: {
    color: MUTED,
    fontSize: 13,
    lineHeight: 20,
  },
});
