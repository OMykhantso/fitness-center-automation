import { useCallback, useEffect, useState } from "react";
import { Alert, Platform } from "react-native";
import axios from "axios";
import { log, warn, error } from "../logger";

function formatBookingDate(dateValue) {
  const rawDate = typeof dateValue === "string" ? dateValue.split("T")[0] : "";
  const parts = rawDate.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  let date;
  if (parts) {
    // Parse as UTC to avoid timezone issues
    const year = Number(parts[1]);
    const month = Number(parts[2]);
    const day = Number(parts[3]);
    date = new Date(Date.UTC(year, month - 1, day));
  } else {
    date = new Date(dateValue);
  }

  return date.toLocaleDateString("uk-UA", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
}

export function useBookings({ token, apiBase }) {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadBookings = useCallback(async () => {
    if (!token) {
      setLoading(false);
      return;
    }

    try {
      const response = await axios.get(`${apiBase}/api/bookings/me`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      const bookingsData = response.data.bookings || [];
      const mappedBookings = bookingsData.map((booking) => {
        const schedule = booking.class?.schedule || "";
        const classTime = String(booking.class?.time || "").trim();
        const classTimeMatch = classTime.match(/^(\d{1,2}:\d{2})/);
        const scheduleTimeMatch = schedule.match(/(\d{1,2}:\d{2})/);
        const scheduleTime = classTimeMatch ? classTimeMatch[1] : (scheduleTimeMatch?.[1] || "09:00");

        return {
          id: booking.id,
          class: booking.class?.name || "Клас",
          date: formatBookingDate(booking.date),
          time: scheduleTime,
          trainer: booking.class?.instructor || "Тренер",
          status: booking.status === "CONFIRMED" ? "confirmed" : "pending",
        };
      });

      setBookings(mappedBookings);
    } catch (error) {
      error("Error loading bookings:", error);
      setBookings([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [apiBase, token]);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const refreshBookings = useCallback(async () => {
    setRefreshing(true);
    await loadBookings();
  }, [loadBookings]);

  const cancelBooking = useCallback(
    async (bookingId) => {
      if (!token) return;
      try {
        await axios.delete(`${apiBase}/api/bookings/${bookingId}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (Platform.OS !== "web") {
          Alert.alert("Успіх", "Бронювання скасовано");
        }
        await loadBookings();
      } catch (error) {
        error("Error canceling booking:", error);
        const errorMsg = error.response?.data?.error || "Помилка скасування";
        if (Platform.OS !== "web") {
          Alert.alert("Помилка", errorMsg);
        }
      }
    },
    [apiBase, loadBookings, token]
  );

  return {
    bookings,
    loading,
    refreshing,
    loadBookings,
    refreshBookings,
    cancelBooking,
  };
}
