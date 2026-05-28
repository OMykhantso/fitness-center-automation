import { Platform, NativeModules } from "react-native";
import Constants from "expo-constants";

// ─── Центральна конфігурація API ──────────────────────────────────────────────
// iOS simulator на macOS потребує РЕАЛЬНОГО IP машини розробника в локальній мережі!
// НЕ localhost, НЕ 127.0.0.1 - це не працює з iOS simulator

const DEVELOPMENT_MACHINE_IP = "172.20.10.2"; // Твоя машина IP

let cachedIP = null;

const getMachineIP = async () => {
  if (cachedIP) {
    return cachedIP;
  }
  
  // Web - використовуємо localhost
  if (Platform.OS === "web") {
    cachedIP = "localhost";
    console.log("[API Config] 🌐 Web: using localhost");
    return cachedIP;
  }
  
  // Android simulator - спеціальна адреса
  if (Platform.OS === "android") {
    cachedIP = "10.0.2.2";
    console.log("[API Config] 🤖 Android: using 10.0.2.2");
    return cachedIP;
  }
  
  // iOS - потребує РЕАЛЬНОГО IP машини
  if (Platform.OS === "ios") {
    console.log("[API Config] 📱 iOS: trying to get machine IP...");
    
    try {
      // Спроба 1: отримати з debuggerHost
      if (Constants.debuggerHost) {
        const ip = Constants.debuggerHost.split(":")[0];
        console.log("[API Config] ✅ iOS IP from debuggerHost:", ip);
        cachedIP = ip;
        return cachedIP;
      }
    } catch (e) {
      console.warn("[API Config] ⚠️ Could not get debuggerHost:", e.message);
    }
    
    // Fallback: використовуємо РОЗРОБНИЧИЙ IP машини
    // Це повинно працювати для iOS simulator на локальній мережі
    console.log("[API Config] ✅ iOS using development machine IP:", DEVELOPMENT_MACHINE_IP);
    cachedIP = DEVELOPMENT_MACHINE_IP;
    return cachedIP;
  }
  
  return "localhost";
};

export let API_BASE = "http://localhost:3000";

export const initializeAPI = async () => {
  try {
    const ip = await getMachineIP();
    API_BASE = `http://${ip}:3000`;
    console.log(`[API Config] ✅ FINAL API_BASE: ${API_BASE} (Platform: ${Platform.OS})`);
  } catch (e) {
    console.error("[API Config] ❌ Error:", e);
  }
  return API_BASE;
};

// Web-safe AsyncStorage polyfill
export const getStorageItem = async (key) => {
  if (Platform.OS === "web" && typeof localStorage !== "undefined") {
    return localStorage.getItem(key);
  }
  return null;
};

export const setStorageItem = async (key, value) => {
  if (Platform.OS === "web" && typeof localStorage !== "undefined") {
    localStorage.setItem(key, value);
    return;
  }
};

export const removeStorageItem = async (key) => {
  if (Platform.OS === "web" && typeof localStorage !== "undefined") {
    localStorage.removeItem(key);
    return;
  }
};

export default API_BASE;
