import React, { useState, useEffect } from 'react';
import { TrendingUp, Users, BookOpen, Award, Activity, Clock } from 'lucide-react';
import { Card } from '../components';
import axios from 'axios';

interface StatCard {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  growth: number;
  unit?: string;
}

interface DashboardActivity {
  type: 'registration' | 'booking' | 'attendance';
  user: string;
  class?: string;
  status?: string;
  timestamp: string;
}

interface DashboardData {
  stats: {
    activeMembers: number;
    memberGrowth: number;
    weekClasses: number;
    classesGrowth: number;
    activeTrainers: number;
    trainersGrowth: number;
    completedSessions: number;
    sessionsGrowth: number;
  };
  todayStats: {
    attendance: number;
    newMembers: number;
    classCapacity: number;
  };
  activities: DashboardActivity[];
}

export default function Dashboard() {
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const API_BASE = 'http://localhost:3000';

  useEffect(() => {
    fetchDashboardStats();
    const interval = setInterval(fetchDashboardStats, 5000); // Оновлення кожні 5 секунд для реального часу
    return () => clearInterval(interval);
  }, []);

  const fetchDashboardStats = async () => {
    try {
      // IMPORTANT: admin dashboard must use admin token only.
      // Client token can be present in localStorage under `token` and causes 403.
      const token = localStorage.getItem('authToken');
      if (!token) {
        setError('Токен авторизації не знайдений');
        setLoading(false);
        return;
      }

      const response = await axios.get(`${API_BASE}/api/dashboard/stats`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response.data.success) {
        setDashboardData(response.data.data);
        setError(null);
      }
    } catch (err: any) {
      console.error('Dashboard error:', err);
      const apiError = err?.response?.data?.error || err?.response?.data?.message;
      if (err?.response?.status === 401) {
        setError('Сесія завершилась. Увійдіть знову як адміністратор.');
        return;
      }
      if (err?.response?.status === 403) {
        setError(apiError || 'Доступ заборонено. Потрібна роль ADMIN.');
        return;
      }
      setError(apiError || 'Помилка при завантаженні статистики');
    } finally {
      setLoading(false);
    }
  };

  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'registration':
        return <Users className="w-4 h-4 text-blue-500" />;
      case 'booking':
        return <BookOpen className="w-4 h-4 text-purple-500" />;
      case 'attendance':
        return <Award className="w-4 h-4 text-green-500" />;
      default:
        return <Activity className="w-4 h-4 text-gray-500" />;
    }
  };

  const getActivityDescription = (activity: DashboardActivity) => {
    switch (activity.type) {
      case 'registration':
        return `${activity.user} зареєструвався`;
      case 'booking':
        return `${activity.user} забронював ${activity.class}`;
      case 'attendance':
        return `${activity.user} ${activity.status === 'PRESENT' ? 'присутня' : activity.status === 'LATE' ? 'запізнилася' : 'не прийшла'} на ${activity.class}`;
      default:
        return 'Дія';
    }
  };

  const getTimeAgo = (timestamp: string) => {
    const now = new Date();
    const date = new Date(timestamp);
    const seconds = Math.floor((now.getTime() - date.getTime()) / 1000);

    if (seconds < 60) return 'щойно';
    if (seconds < 3600) return `${Math.floor(seconds / 60)} хв тому`;
    if (seconds < 86400) return `${Math.floor(seconds / 3600)} год тому`;
    return `${Math.floor(seconds / 86400)} дн тому`;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-gray-200 border-t-blue-500 rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Завантаження статистики...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6">
        <Card className="p-6 bg-red-50 border-red-200">
          <div className="text-red-600">
            <p className="font-semibold">Помилка</p>
            <p className="text-sm mt-2">{error}</p>
            <button onClick={fetchDashboardStats} className="mt-4 px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700">
              Спробувати ще раз
            </button>
          </div>
        </Card>
      </div>
    );
  }

  if (!dashboardData) return null;

  const { stats, todayStats, activities } = dashboardData;

  const statCards: StatCard[] = [
    {
      icon: <Users className="w-6 h-6 text-blue-500" />,
      label: 'Активних членів',
      value: stats.activeMembers.toLocaleString('uk-UA'),
      growth: stats.memberGrowth,
      unit: 'порівняно з минулим місяцем',
    },
    {
      icon: <BookOpen className="w-6 h-6 text-purple-500" />,
      label: 'Класи цього тижня',
      value: stats.weekClasses,
      growth: stats.classesGrowth,
      unit: 'заплановано занять',
    },
    {
      icon: <Award className="w-6 h-6 text-orange-500" />,
      label: 'Тренери',
      value: stats.activeTrainers,
      growth: stats.trainersGrowth,
      unit: 'активні професіонали',
    },
    {
      icon: <Activity className="w-6 h-6 text-green-500" />,
      label: 'Завершено тренувань',
      value: stats.completedSessions,
      growth: stats.sessionsGrowth,
      unit: 'цього місяця',
    },
  ];

  return (
    <div className="min-h-screen p-6 bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-4xl font-bold bg-gradient-to-r from-[#00ff87] to-cyan-400 bg-clip-text text-transparent mb-2">
          Панель керування
        </h1>
        <p className="text-slate-400">Ласкаво просимо до системи управління фітнес-центром</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {statCards.map((card, idx) => (
          <Card key={idx} className="p-6 bg-slate-800/50 border border-slate-700/50 hover:border-slate-600 hover:shadow-xl hover:shadow-slate-900/50 transition-all duration-300 group">
            <div className="flex items-start justify-between mb-4">
              <div className="p-3 bg-gradient-to-br from-blue-500/20 to-cyan-500/20 rounded-lg group-hover:from-blue-500/30 group-hover:to-cyan-500/30 transition">
                {card.icon}
              </div>
              <div className="flex items-center gap-1 text-[#00ff87] text-sm font-semibold">
                <TrendingUp className="w-4 h-4" />
                {card.growth > 0 ? '+' : ''}{card.growth}%
              </div>
            </div>
            <p className="text-slate-400 text-sm mb-2">{card.label}</p>
            <h3 className="text-3xl font-bold text-white mb-1">{card.value}</h3>
            <p className="text-xs text-slate-500">{card.unit}</p>
          </Card>
        ))}
      </div>

      {/* Today Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <Card className="p-6 bg-gradient-to-br from-blue-900/30 to-cyan-900/30 border border-blue-700/30 hover:border-blue-600/50 transition">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-blue-400 text-sm font-medium mb-2">Сьогоднішня статистика</p>
              <h3 className="text-4xl font-bold text-white mb-1">{todayStats.attendance}%</h3>
              <p className="text-blue-300/80 text-xs">Загальна відвідуваність</p>
            </div>
            <Activity className="w-16 h-16 text-blue-500/20" />
          </div>
        </Card>

        <Card className="p-6 bg-gradient-to-br from-green-900/30 to-emerald-900/30 border border-green-700/30 hover:border-green-600/50 transition">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-green-400 text-sm font-medium mb-2">Нові члени</p>
              <h3 className="text-4xl font-bold text-white mb-1">{todayStats.newMembers}</h3>
              <p className="text-green-300/80 text-xs">Приєдналися сьогодні</p>
            </div>
            <Users className="w-16 h-16 text-green-500/20" />
          </div>
        </Card>

        <Card className="p-6 bg-gradient-to-br from-purple-900/30 to-pink-900/30 border border-purple-700/30 hover:border-purple-600/50 transition">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-purple-400 text-sm font-medium mb-2">Завантаженість</p>
              <h3 className="text-4xl font-bold text-white mb-1">{todayStats.classCapacity}%</h3>
              <p className="text-purple-300/80 text-xs">Класів заповнено</p>
            </div>
            <BookOpen className="w-16 h-16 text-purple-500/20" />
          </div>
        </Card>
      </div>

      {/* Recent Activities */}
      <Card className="p-6 bg-slate-800/50 border border-slate-700/50">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-white">Останні активності</h2>
          <span className="text-xs text-slate-500 bg-slate-700/30 px-3 py-1 rounded-full">Реал-тайм оновлення</span>
        </div>

        <div className="space-y-3">
          {activities.length > 0 ? (
            activities.map((activity, idx) => (
              <div key={idx} className="flex items-start gap-4 p-3 bg-slate-700/30 rounded-lg hover:bg-slate-700/50 transition border border-slate-700/30">
                <div className="mt-1 p-2 bg-slate-700/50 rounded-lg">{getActivityIcon(activity.type)}</div>
                <div className="flex-1 min-w-0">
                  <p className="text-white font-medium text-sm">
                    {activity.user}
                  </p>
                  <p className="text-slate-400 text-sm mt-1">
                    {getActivityDescription(activity)}
                  </p>
                </div>
                <div className="flex items-center gap-1 text-slate-500 text-xs whitespace-nowrap">
                  <Clock className="w-3 h-3" />
                  {getTimeAgo(activity.timestamp)}
                </div>
              </div>
            ))
          ) : (
            <p className="text-slate-500 text-sm text-center py-8">Немає активностей</p>
          )}
        </div>
      </Card>
    </div>
  );
}

