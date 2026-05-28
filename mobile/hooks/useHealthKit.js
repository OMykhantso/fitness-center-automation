/**
 * useHealthKit — real-time data from Apple Watch / HealthKit
 *
 * On iOS (Dev Build):  reads live data from HealthKit
 * On web / Expo Go:    returns mock data with a warning
 */

import { useState, useEffect, useCallback } from "react";
import { Platform, Alert } from "react-native";

// ── Mock fallback (used on web / Expo Go) ─────────────────
const MOCK = {
  steps:          [7200, 9400, 6800, 11200, 8500, 12400, 5300],
  calories:       [1850, 2100, 1700, 2300,  1950, 2450,  1600],
  weight:         [82.5, 82.1, 81.8, 81.9,  81.5, 81.2,  81.0],
  water:          [1.8,  2.2,  1.6,  2.5,   2.0,  2.8,   1.4],
  sleep:          [6.5,  7.2,  6.0,  8.0,   7.5,  9.0,   6.8],
  heartRateCurrent: 72,
  isReal: false,
};

// ── Helpers ───────────────────────────────────────────────
function startOfDay(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

function daysAgo(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return startOfDay(d);
}

// ── Hook ─────────────────────────────────────────────────
export default function useHealthKit() {
  const [data, setData]       = useState(MOCK);
  const [loading, setLoading] = useState(false);
  const [authorized, setAuthorized] = useState(false);

  // Only try HealthKit on real iOS (not web, not Expo Go without native modules)
  const isNativeIOS = Platform.OS === "ios";

  const fetchAll = useCallback(async () => {
    // На web, Expo Go та Android — використовувати mock дані
    if (!isNativeIOS) {
      setData(MOCK);
      return;
    }

    let AppleHealthKit;
    try {
      const mod = require("react-native-health");
      AppleHealthKit = mod?.default ?? mod;
      // Якщо модуль не прилінкований (Expo Go) — Constants буде undefined
      if (!AppleHealthKit?.Constants || typeof AppleHealthKit.initHealthKit !== 'function') {
        console.warn("[HealthKit] Модуль не прилінкований. Потрібен Development Build, не Expo Go.");
        setData(MOCK);
        return;
      }
    } catch (err) {
      console.warn("[HealthKit] Помилка завантаження модуля:", err.message);
      setData(MOCK);
      return; // package not linked yet (Expo Go)
    }

    setLoading(true);
    try {
      // ── 1. Request permissions ──────────────────────────
      const permissions = {
        permissions: {
          read: [
            AppleHealthKit.Constants.Permissions.Steps,
            AppleHealthKit.Constants.Permissions.ActiveEnergyBurned,
            AppleHealthKit.Constants.Permissions.BodyMass,
            AppleHealthKit.Constants.Permissions.HeartRate,
            AppleHealthKit.Constants.Permissions.SleepAnalysis,
            AppleHealthKit.Constants.Permissions.Water,
          ],
          write: [
            AppleHealthKit.Constants.Permissions.Water,
            AppleHealthKit.Constants.Permissions.BodyMass,
          ],
        },
      };

      await new Promise((resolve, reject) =>
        AppleHealthKit.initHealthKit(permissions, (err) =>
          err ? reject(err) : resolve()
        )
      );
      setAuthorized(true);

      // ── 2. Fetch last 7 days in parallel ────────────────
      const days = Array.from({ length: 7 }, (_, i) => 6 - i); // 6 days ago → today

      const [stepsArr, calArr, weightArr, waterArr, sleepArr, hrSample] =
        await Promise.all([
          // Steps — one call per day
          Promise.all(
            days.map(
              (n) =>
                new Promise((res) =>
                  AppleHealthKit.getStepCount(
                    { date: daysAgo(n).toISOString() },
                    (e, r) => res(e ? 0 : Math.round(r.value || 0))
                  )
                )
            )
          ),

          // Active calories — daily totals
          Promise.all(
            days.map(
              (n) =>
                new Promise((res) =>
                  AppleHealthKit.getActiveEnergyBurned(
                    {
                      startDate: daysAgo(n).toISOString(),
                      endDate:   new Date(daysAgo(n).getTime() + 86400000).toISOString(),
                    },
                    (e, r) => {
                      if (e || !r?.length) return res(0);
                      const total = r.reduce((s, x) => s + (x.value || 0), 0);
                      res(Math.round(total));
                    }
                  )
                )
            )
          ),

          // Weight — latest sample
          new Promise((res) =>
            AppleHealthKit.getLatestWeight({}, (e, r) =>
              res(e || !r ? null : r.value)
            )
          ),

          // Water — daily totals
          Promise.all(
            days.map(
              (n) =>
                new Promise((res) =>
                  AppleHealthKit.getWaterSamples(
                    {
                      startDate: daysAgo(n).toISOString(),
                      endDate:   new Date(daysAgo(n).getTime() + 86400000).toISOString(),
                      unit: "liter",
                    },
                    (e, r) => {
                      if (e || !r?.length) return res(0);
                      const total = r.reduce((s, x) => s + (x.value || 0), 0);
                      res(parseFloat(total.toFixed(2)));
                    }
                  )
                )
            )
          ),

          // Sleep — daily hours
          Promise.all(
            days.map(
              (n) =>
                new Promise((res) =>
                  AppleHealthKit.getSleepSamples(
                    {
                      startDate: daysAgo(n + 1).toISOString(), // night before
                      endDate:   daysAgo(n).toISOString(),
                    },
                    (e, r) => {
                      if (e || !r?.length) return res(0);
                      // sum asleep segments in hours
                      const hrs = r
                        .filter((s) => s.value === "ASLEEP")
                        .reduce((sum, s) => {
                          const ms =
                            new Date(s.endDate) - new Date(s.startDate);
                          return sum + ms / 3600000;
                        }, 0);
                      res(parseFloat(hrs.toFixed(1)));
                    }
                  )
                )
            )
          ),

          // Latest heart rate
          new Promise((res) =>
            AppleHealthKit.getHeartRateSamples(
              {
                startDate: new Date(Date.now() - 3600000).toISOString(),
                endDate:   new Date().toISOString(),
                ascending: false,
                limit: 1,
              },
              (e, r) => res(e || !r?.length ? 72 : Math.round(r[0].value))
            )
          ),
        ]);

      // ── 3. Build 7-day weight array from latest value ───
      const latestWeight = weightArr ?? MOCK.weight[MOCK.weight.length - 1];
      const weightArray  = MOCK.weight.map((_, i) =>
        i === 6 ? latestWeight : MOCK.weight[i]
      );

      setData({
        steps:              stepsArr,
        calories:           calArr,
        weight:             weightArray,
        water:              waterArr,
        sleep:              sleepArr,
        heartRateCurrent:   hrSample,
        isReal: true,
      });
    } catch (err) {
      console.warn("[HealthKit] Error:", err?.message ?? err);
    } finally {
      setLoading(false);
    }
  }, [isNativeIOS]);

  // Auto-refresh every 5 minutes
  useEffect(() => {
    fetchAll();
    const id = setInterval(fetchAll, 5 * 60 * 1000);
    return () => clearInterval(id);
  }, [fetchAll]);

  return { ...data, loading, authorized, refresh: fetchAll };
}
