import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { 
  Calendar, Scale, TrendingUp, Activity,
  LogOut, Settings, Dumbbell, Clock, Target,
  Plus, Trash2, User, Phone, Mail, CreditCard, CheckCircle, XCircle, BookOpen,
  Zap, Droplet, Moon, Heart
} from 'lucide-react';

interface WeightEntry {
  id: number | string;
  date: string;
  weight: number;
  note?: string;
}

interface Workout {
  id: number;
  date: string;
  className: string;
  duration: string;
  calories: number;
}

interface Booking {
  id: string;
  date: string;
  status: string;
  class: {
    id: string;
    name: string;
    instructor: string;
    schedule: string;
    level: string;
  };
}

interface ClassItem {
  id: string;
  name: string;
  instructor: string;
  schedule: string;
  level: string;
  capacity: number;
  price: number | null;
}

interface ProfileData {
  id: string;
  email: string;
  name: string;
  phone: string | null;
  role: string;
  membershipType: string | null;
  createdAt: string;
}

export default function ClientDashboard() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'overview' | 'weight' | 'workouts' | 'bookings' | 'profile'>('overview');
  const [isAddWeightOpen, setIsAddWeightOpen] = useState(false);
  const [newWeight, setNewWeight] = useState({ weight: '', note: '' });

  const [weightHistory, setWeightHistory] = useState<WeightEntry[]>([]);
  const [_isLoading, setIsLoading] = useState(true);

  // Bookings state
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [isBookingLoading, setIsBookingLoading] = useState(false);
  const [isNewBookingOpen, setIsNewBookingOpen] = useState(false);
  const [newBooking, setNewBooking] = useState({ classId: '', date: '' });
  const [bookingMsg, setBookingMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Profile state
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [isProfileLoading, setIsProfileLoading] = useState(false);
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [profileForm, setProfileForm] = useState({ name: '', phone: '', membershipType: '' });
  const [profileMsg, setProfileMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Get user from localStorage
  const user = JSON.parse(localStorage.getItem('user') || '{"name":"Користувач"}');

  // Fetch weight entries on mount
  useEffect(() => {
    fetchWeights();
  }, []);

  useEffect(() => {
    if (activeTab === 'bookings') {
      fetchBookings();
      fetchClasses();
    } else if (activeTab === 'profile') {
      fetchProfile();
    }
  }, [activeTab]);

  const fetchWeights = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get('http://localhost:3000/api/weights', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setWeightHistory(response.data);
    } catch (error) {
      console.error('Error fetching weights:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchBookings = async () => {
    setIsBookingLoading(true);
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get('http://localhost:3000/api/bookings/me', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setBookings(response.data.bookings || []);
    } catch (error) {
      console.error('Error fetching bookings:', error);
    } finally {
      setIsBookingLoading(false);
    }
  };

  const fetchClasses = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get('http://localhost:3000/api/classes', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setClasses(response.data.classes || []);
    } catch (error) {
      console.error('Error fetching classes:', error);
    }
  };

  const handleCreateBooking = async () => {
    if (!newBooking.classId || !newBooking.date) return;
    setBookingMsg(null);
    try {
      const token = localStorage.getItem('token');
      await axios.post('http://localhost:3000/api/bookings',
        { classId: newBooking.classId, date: newBooking.date },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setBookingMsg({ type: 'success', text: 'Бронювання успішно створено!' });
      setNewBooking({ classId: '', date: '' });
      setIsNewBookingOpen(false);
      await fetchBookings();
    } catch (error: any) {
      const msg = error?.response?.data?.error || 'Помилка бронювання';
      setBookingMsg({ type: 'error', text: msg });
    }
  };

  const handleCancelBooking = async (id: string) => {
    if (!confirm('Скасувати бронювання?')) return;
    try {
      const token = localStorage.getItem('token');
      await axios.delete(`http://localhost:3000/api/bookings/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      await fetchBookings();
    } catch (error) {
      console.error('Error cancelling booking:', error);
      alert('Помилка скасування');
    }
  };

  const fetchProfile = async () => {
    setIsProfileLoading(true);
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get('http://localhost:3000/api/users/profile', {
        headers: { Authorization: `Bearer ${token}` }
      });
      const p = response.data.user;
      setProfile(p);
      setProfileForm({ name: p.name || '', phone: p.phone || '', membershipType: p.membershipType || '' });
    } catch (error) {
      console.error('Error fetching profile:', error);
    } finally {
      setIsProfileLoading(false);
    }
  };

  const handleSaveProfile = async () => {
    setProfileMsg(null);
    try {
      const token = localStorage.getItem('token');
      const response = await axios.put('http://localhost:3000/api/users/profile',
        { name: profileForm.name, phone: profileForm.phone, membershipType: profileForm.membershipType || undefined },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const updated = response.data.user;
      setProfile(updated);
      setProfileForm({ name: updated.name || '', phone: updated.phone || '', membershipType: updated.membershipType || '' });
      // Update localStorage name
      const storedUser = JSON.parse(localStorage.getItem('user') || '{}');
      localStorage.setItem('user', JSON.stringify({ ...storedUser, name: updated.name }));
      setIsEditingProfile(false);
      setProfileMsg({ type: 'success', text: 'Профіль успішно оновлено!' });
    } catch (error: any) {
      const msg = error?.response?.data?.error || 'Помилка збереження';
      setProfileMsg({ type: 'error', text: msg });
    }
  };

  const [workouts] = useState<Workout[]>([
    { id: 1, date: '2026-01-28', className: 'Йога', duration: '60 хв', calories: 250 },
    { id: 2, date: '2026-01-27', className: 'Кросфіт', duration: '45 хв', calories: 450 },
    { id: 3, date: '2026-01-25', className: 'Пілатес', duration: '50 хв', calories: 280 },
  ]);

  // Fitness data from HealthKit (simulated)
  const [timerSecs, setTimerSecs] = useState(60);
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerLeft, setTimerLeft] = useState(60);

  const healthKitData = {
    calories: [2100, 2350, 1950, 2420, 2200, 1880, 2550],
    steps: [8420, 11350, 7950, 14220, 9200, 5880, 12550],
    water: [2.1, 2.5, 1.8, 2.8, 2.0, 1.5, 2.6],
    sleep: [7.5, 8.2, 7.1, 8.5, 7.2, 6.8, 8.0],
    heartRate: 72,
  };

  const WEEK_DAYS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд'];
  const todayIndex = new Date().getDay() === 0 ? 6 : new Date().getDay() - 1;

  const startTimer = (secs: number) => {
    setTimerLeft(secs);
    setTimerRunning(true);
    const interval = setInterval(() => {
      setTimerLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          setTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const stopTimer = () => {
    setTimerRunning(false);
    setTimerLeft(timerSecs);
  };

  const handleAddWeight = async () => {
    if (newWeight.weight) {
      try {
        const token = localStorage.getItem('token');
        await axios.post('http://localhost:3000/api/weights', 
          { weight: parseFloat(newWeight.weight), note: newWeight.note },
          { headers: { Authorization: `Bearer ${token}` } }
        );
        await fetchWeights();
        setNewWeight({ weight: '', note: '' });
        setIsAddWeightOpen(false);
      } catch (error) {
        console.error('Error adding weight:', error);
        alert('Помилка додавання ваги');
      }
    }
  };

  const handleDeleteWeight = async (id: number | string) => {
    try {
      const token = localStorage.getItem('token');
      await axios.delete(`http://localhost:3000/api/weights/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      await fetchWeights();
    } catch (error) {
      console.error('Error deleting weight:', error);
      alert('Помилка видалення');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/');
  };

  const weeklyActivity = [
    { day: 'Пн', value: 310 },
    { day: 'Вт', value: 420 },
    { day: 'Ср', value: 380 },
    { day: 'Чт', value: 510 },
    { day: 'Пт', value: 460 },
    { day: 'Сб', value: 290 },
    { day: 'Нд', value: 340 },
  ];

  const weekdayIndex = new Date().getDay();
  const activeDayIndex = weekdayIndex === 0 ? 6 : weekdayIndex - 1;

  // Weight and Progress calculations
  const weightProgress = (() => {
    if (!weightHistory.length) {
      return {
        latest: null,
        oldest: null,
        change: null,
        average: null,
        entries: 0
      };
    }

    const latest = weightHistory[0]?.weight ?? null;
    const oldest = weightHistory[weightHistory.length - 1]?.weight ?? null;
    const change = latest !== null && oldest !== null ? latest - oldest : null;
    const total = weightHistory.reduce((sum, entry) => sum + (entry.weight || 0), 0);
    const average = weightHistory.length ? total / weightHistory.length : null;

    return {
      latest,
      oldest,
      change,
      average,
      entries: weightHistory.length
    };
  })();

  const currentWeight = weightHistory[0]?.weight ?? null;
  const targetWeight = 70;
  const progressValue = weightProgress.change;

  const getWorkoutBadge = (name: string) => {
    const lower = name.toLowerCase();
    if (lower.includes('йога') || lower.includes('пілатес')) {
      return { label: 'Йога', classes: 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30' };
    }
    if (lower.includes('кросфіт') || lower.includes('сил')) {
      return { label: 'Силове', classes: 'bg-lime-500/20 text-lime-300 border border-lime-400/30' };
    }
    return { label: 'Кардіо', classes: 'bg-cyan-500/20 text-cyan-300 border border-cyan-400/30' };
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950">
      {/* Header */}
      <header className="bg-slate-900/80 backdrop-blur-xl border-b border-slate-700/50 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <Link to="/" className="flex items-center space-x-3">
              <div className="p-2 bg-gradient-to-br from-green-500 to-green-600 rounded-xl">
                <Dumbbell className="w-6 h-6 text-white" />
              </div>
              <span className="text-lg font-bold" style={{ color: '#00ff87' }}>
                ELITE FITNESS
              </span>
            </Link>
            <div className="flex items-center space-x-4">
              <span className="text-slate-300">{user.name}</span>
              <button
                onClick={handleLogout}
                className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
              >
                <LogOut className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Tabs */}
        <div className="flex space-x-2 mb-8 overflow-x-auto">
          {[
            { id: 'profile', label: 'Профіль', icon: Settings },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center space-x-2 px-4 py-2 rounded-lg font-medium transition-colors whitespace-nowrap ${
                activeTab === tab.id
                  ? 'bg-gradient-to-r from-green-500 to-green-600 text-white'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              <tab.icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          ))}
        </div>


        {/* Profile Tab */}
        {activeTab === 'profile' && (
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-bold text-white">Налаштування профілю</h2>
              <p className="text-slate-400 mt-1">Керуйте своїми особистими даними</p>
            </div>

            {isProfileLoading ? (
              <div className="flex justify-center py-12">
                <div className="w-8 h-8 border-2 border-green-500 border-t-transparent rounded-full animate-spin" />
              </div>
            ) : (
              <>
                {/* Feedback message */}
                {profileMsg && (
                  <div className={`flex items-center space-x-2 p-4 rounded-xl border ${profileMsg.type === 'success' ? 'bg-green-500/10 border-green-400/30 text-green-300' : 'bg-red-500/10 border-red-400/30 text-red-300'}`}>
                    {profileMsg.type === 'success' ? <CheckCircle className="w-5 h-5 flex-shrink-0" /> : <XCircle className="w-5 h-5 flex-shrink-0" />}
                    <span>{profileMsg.text}</span>
                  </div>
                )}

                <div className="bg-white/[0.03] backdrop-blur-xl rounded-2xl border border-white/[0.05] p-6 shadow-[0_20px_40px_rgba(0,0,0,0.35)]">
                  {/* Avatar row */}
                  <div className="flex items-center space-x-4 mb-6 pb-6 border-b border-white/[0.05]">
                    <div className="w-16 h-16 bg-gradient-to-br from-green-500 to-green-600 rounded-2xl flex items-center justify-center text-2xl font-bold text-white">
                      {(profile?.name || user.name || 'U')[0].toUpperCase()}
                    </div>
                    <div>
                      <p className="text-xl font-bold text-white">{profile?.name || user.name}</p>
                      <p className="text-sm text-slate-400">{profile?.role === 'ADMIN' ? 'Адміністратор' : 'Клієнт'}</p>
                      {profile?.createdAt && (
                        <p className="text-xs text-slate-500 mt-1">
                          Реєстрація: {new Date(profile.createdAt).toLocaleDateString('uk-UA')}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Fields */}
                  {isEditingProfile ? (
                    <div className="space-y-4">
                      <div>
                        <label className="block text-sm font-medium text-slate-300 mb-2 flex items-center gap-2">
                          <User className="w-4 h-4" /> Ім'я
                        </label>
                        <input
                          type="text"
                          value={profileForm.name}
                          onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-green-500"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-slate-300 mb-2 flex items-center gap-2">
                          <Phone className="w-4 h-4" /> Телефон
                        </label>
                        <input
                          type="tel"
                          value={profileForm.phone}
                          onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-green-500"
                          placeholder="+380..."
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-slate-300 mb-2 flex items-center gap-2">
                          <CreditCard className="w-4 h-4" /> Тип абонемента
                        </label>
                        <select
                          value={profileForm.membershipType}
                          onChange={(e) => setProfileForm({ ...profileForm, membershipType: e.target.value })}
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-green-500"
                        >
                          <option value="">Не вказано</option>
                          <option value="basic">Базовий — 1200₴/міс</option>
                          <option value="premium">Преміум — 2000₴/міс</option>
                          <option value="vip">VIP — 3500₴/міс</option>
                        </select>
                      </div>
                      <div className="flex space-x-3 pt-2">
                        <button
                          onClick={handleSaveProfile}
                          className="flex-1 bg-gradient-to-r from-green-500 to-green-600 text-white px-4 py-2 rounded-lg font-medium hover:from-green-600 hover:to-green-700 transition-all"
                        >
                          Зберегти зміни
                        </button>
                        <button
                          onClick={() => { setIsEditingProfile(false); setProfileMsg(null); if (profile) setProfileForm({ name: profile.name || '', phone: profile.phone || '', membershipType: profile.membershipType || '' }); }}
                          className="flex-1 bg-slate-700 text-white px-4 py-2 rounded-lg font-medium hover:bg-slate-600 transition-colors"
                        >
                          Скасувати
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="p-4 bg-white/[0.02] rounded-xl border border-white/5">
                          <div className="flex items-center gap-2 mb-2">
                            <User className="w-4 h-4 text-slate-400" />
                            <p className="text-xs text-slate-400 uppercase tracking-wider">Ім'я</p>
                          </div>
                          <p className="text-white font-medium">{profile?.name || '—'}</p>
                        </div>
                        <div className="p-4 bg-white/[0.02] rounded-xl border border-white/5">
                          <div className="flex items-center gap-2 mb-2">
                            <Mail className="w-4 h-4 text-slate-400" />
                            <p className="text-xs text-slate-400 uppercase tracking-wider">Email</p>
                          </div>
                          <p className="text-white font-medium">{profile?.email || '—'}</p>
                        </div>
                        <div className="p-4 bg-white/[0.02] rounded-xl border border-white/5">
                          <div className="flex items-center gap-2 mb-2">
                            <Phone className="w-4 h-4 text-slate-400" />
                            <p className="text-xs text-slate-400 uppercase tracking-wider">Телефон</p>
                          </div>
                          <p className="text-white font-medium">{profile?.phone || '—'}</p>
                        </div>
                        <div className="p-4 bg-white/[0.02] rounded-xl border border-white/5">
                          <div className="flex items-center gap-2 mb-2">
                            <CreditCard className="w-4 h-4 text-slate-400" />
                            <p className="text-xs text-slate-400 uppercase tracking-wider">Абонемент</p>
                          </div>
                          <p className="text-white font-medium">
                            {profile?.membershipType === 'basic' ? 'Базовий — 1200₴/міс'
                              : profile?.membershipType === 'premium' ? 'Преміум — 2000₴/міс'
                              : profile?.membershipType === 'vip' ? 'VIP — 3500₴/міс'
                              : '—'}
                          </p>
                        </div>
                      </div>
                      <button
                        onClick={() => { setIsEditingProfile(true); setProfileMsg(null); }}
                        className="mt-2 flex items-center space-x-2 bg-gradient-to-r from-green-500 to-green-600 text-white px-5 py-2 rounded-lg font-medium hover:from-green-600 hover:to-green-700 transition-all"
                      >
                        <Settings className="w-4 h-4" />
                        <span>Редагувати профіль</span>
                      </button>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
