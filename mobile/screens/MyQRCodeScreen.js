import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  ActivityIndicator,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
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

export default function MyQRCodeScreen() {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [qrData, setQrData] = useState(null);
  const [stats, setStats] = useState(null);
  const [recentCheckIns, setRecentCheckIns] = useState([]);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const token = await AsyncStorage.getItem('token');
      if (!token) {
        error('QR: No token found');
        return;
      }

      log('QR: Loading data with token:', token.substring(0, 20) + '...');
      const headers = { Authorization: `Bearer ${token}` };

      // Завантажити QR-код
      log('QR: Fetching QR code...');
      const qrResponse = await axios.get(`${API_BASE}/api/gym-check-ins/qr-code`, { headers });
      setQrData(qrResponse.data);
      log('QR: QR code loaded successfully');

      // Завантажити статистику
      log('QR: Fetching stats...');
      const statsResponse = await axios.get(`${API_BASE}/api/gym-check-ins/stats`, { headers });
      setStats(statsResponse.data);
      log('QR: Stats loaded successfully');

      // Завантажити останні відвідування
      log('QR: Fetching check-ins...');
      const checkInsResponse = await axios.get(`${API_BASE}/api/gym-check-ins/my-check-ins?limit=5`, {
        headers,
      });
      setRecentCheckIns(checkInsResponse.data.checkIns || []);
      log('QR: Check-ins loaded successfully');
    } catch (error) {
      error('QR Load data error:', error.response?.status, error.response?.data || error.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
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

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{ paddingBottom: 32 }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={PRIMARY} colors={[PRIMARY]} />}
    >
      <View style={styles.header}>
        <Text style={styles.title}>Мій QR Код</Text>
        <Text style={styles.subtitle}>Покажіть цей код на вході в зал</Text>
      </View>

      {qrData && (
        <View style={styles.qrContainer}>
          <Image source={{ uri: qrData.qrCodeImage }} style={styles.qrImage} />
          <View style={styles.userInfo}>
            <Text style={styles.userName}>{qrData.user.name}</Text>
            <Text style={styles.userEmail}>{qrData.user.email}</Text>
            <View style={styles.membershipBadge}>
              <Text style={styles.membershipText}>{qrData.user.membershipType}</Text>
            </View>
          </View>
        </View>
      )}

      {stats && (
        <View style={styles.statsContainer}>
          <Text style={styles.sectionTitle}>Статистика</Text>

          {stats.activeCheckIn && (
            <View style={styles.activeCard}>
              <Text style={styles.activeTitle}>🟢 Зараз в залі</Text>
              <Text style={styles.activeText}>
                Вхід о {formatDate(stats.activeCheckIn.checkInTime)}
              </Text>
            </View>
          )}

          <View style={styles.statsGrid}>
            <View style={styles.statCard}>
              <Text style={styles.statLabel}>Цього тижня</Text>
              <Text style={styles.statValue}>{stats.week?.visits || 0}</Text>
              <Text style={styles.statSubtext}>відвідувань</Text>
              {stats.week?.averageDuration > 0 && (
                <Text style={styles.statTime}>
                  Середньо: {formatDuration(stats.week.averageDuration)}
                </Text>
              )}
            </View>

            <View style={styles.statCard}>
              <Text style={styles.statLabel}>Цього місяця</Text>
              <Text style={styles.statValue}>{stats.month?.visits || 0}</Text>
              <Text style={styles.statSubtext}>відвідувань</Text>
              {stats.month?.averageDuration > 0 && (
                <Text style={styles.statTime}>
                  Середньо: {formatDuration(stats.month.averageDuration)}
                </Text>
              )}
            </View>

            <View style={styles.statCard}>
              <Text style={styles.statLabel}>Загалом</Text>
              <Text style={styles.statValue}>
                {Math.floor((stats.total?.totalMinutes || 0) / 60)}год
              </Text>
              <Text style={styles.statSubtext}>
                {stats.total?.visits || 0} відвідувань
              </Text>
            </View>
          </View>
        </View>
      )}

      {recentCheckIns.length > 0 && (
        <View style={styles.recentContainer}>
          <Text style={styles.sectionTitle}>Останні відвідування</Text>
          {recentCheckIns.map((checkIn) => (
            <View key={checkIn.id} style={styles.checkInCard}>
              <View style={styles.checkInHeader}>
                <Text style={styles.checkInDate}>{formatDate(checkIn.checkInTime)}</Text>
                {checkIn.duration ? (
                  <Text style={styles.checkInDuration}>{formatDuration(checkIn.duration)}</Text>
                ) : (
                  <Text style={styles.checkInActive}>Активний</Text>
                )}
              </View>
              {checkIn.checkOutTime && (
                <Text style={styles.checkInCheckout}>
                  Вихід о {formatDate(checkIn.checkOutTime)}
                </Text>
              )}
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: DARK,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: DARK,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: PRIMARY,
    fontWeight: '600',
  },
  header: {
    padding: 20,
    alignItems: 'center',
    backgroundColor: CARD,
    borderBottomWidth: 1,
    borderBottomColor: BORDER,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: WHITE,
  },
  subtitle: {
    fontSize: 13,
    color: MUTED,
    marginTop: 4,
  },
  qrContainer: {
    backgroundColor: CARD,
    margin: 20,
    padding: 20,
    borderRadius: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: BORDER,
  },
  qrImage: {
    width: 250,
    height: 250,
    marginBottom: 16,
  },
  userInfo: {
    alignItems: 'center',
  },
  userName: {
    fontSize: 18,
    fontWeight: '700',
    color: WHITE,
  },
  userEmail: {
    fontSize: 13,
    color: MUTED,
    marginTop: 4,
  },
  membershipBadge: {
    backgroundColor: PRIMARY,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    marginTop: 8,
  },
  membershipText: {
    color: DARK,
    fontWeight: '700',
    fontSize: 12,
  },
  statsContainer: {
    marginHorizontal: 20,
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: WHITE,
    marginBottom: 12,
  },
  activeCard: {
    backgroundColor: 'rgba(0,255,135,0.1)',
    padding: 16,
    borderRadius: 10,
    marginBottom: 12,
    borderLeftWidth: 4,
    borderLeftColor: PRIMARY,
  },
  activeTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: PRIMARY,
  },
  activeText: {
    fontSize: 13,
    color: MUTED,
    marginTop: 4,
  },
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
  },
  statCard: {
    backgroundColor: CARD,
    padding: 14,
    borderRadius: 10,
    marginBottom: 12,
    width: '31%',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: BORDER,
  },
  statLabel: {
    fontSize: 11,
    color: MUTED,
    marginBottom: 6,
    textAlign: 'center',
  },
  statValue: {
    fontSize: 24,
    fontWeight: '800',
    color: PRIMARY,
  },
  statSubtext: {
    fontSize: 10,
    color: MUTED,
    marginTop: 4,
    textAlign: 'center',
  },
  statTime: {
    fontSize: 10,
    color: MUTED,
    marginTop: 4,
  },
  recentContainer: {
    marginHorizontal: 20,
    marginBottom: 20,
  },
  checkInCard: {
    backgroundColor: CARD,
    padding: 14,
    borderRadius: 10,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: BORDER,
  },
  checkInHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  checkInDate: {
    fontSize: 13,
    color: WHITE,
    fontWeight: '600',
  },
  checkInDuration: {
    fontSize: 13,
    color: PRIMARY,
    fontWeight: '700',
  },
  checkInActive: {
    fontSize: 13,
    color: PRIMARY,
    fontWeight: '700',
  },
  checkInCheckout: {
    fontSize: 12,
    color: MUTED,
    marginTop: 4,
  },
});
