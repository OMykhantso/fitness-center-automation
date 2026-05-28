import React, { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, Search, Shield, Users, BookOpen, Calendar } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { Card, Button } from '../components';

type BookingStatus = 'PENDING' | 'CONFIRMED' | 'CANCELLED';

interface AdminUser {
  id: string;
  email: string;
  name: string;
  role: 'ADMIN' | 'TRAINER' | 'USER';
  phone?: string;
  membershipType?: string;
  createdAt: string;
}

interface AdminClass {
  id: string;
  name: string;
  description?: string;
  instructor: string;
  level: string;
  schedule: string;
  time?: string;
  duration?: number;
  capacity: number;
  enrolled?: number;
  price?: number;
}

interface AdminBooking {
  id: string;
  userId: string;
  classId: string;
  date: string;
  status: BookingStatus;
  user?: { name: string; email: string };
  class?: { name: string; time?: string; schedule?: string };
}

const BOOKING_STATUSES: BookingStatus[] = ['PENDING', 'CONFIRMED', 'CANCELLED'];

export default function AdminDashboard() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = (searchParams.get('tab') as 'users' | 'classes' | 'bookings' | null) || 'users';
  const [activeTab, setActiveTab] = useState<'users' | 'classes' | 'bookings'>(
    initialTab === 'classes' || initialTab === 'bookings' ? initialTab : 'users'
  );
  const [searchTerm, setSearchTerm] = useState('');
  const [bookingStatusFilter, setBookingStatusFilter] = useState<'ALL' | BookingStatus>('ALL');
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [classes, setClasses] = useState<AdminClass[]>([]);
  const [bookings, setBookings] = useState<AdminBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingClass, setEditingClass] = useState<AdminClass | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    instructor: '',
    level: 'Beginner',
    schedule: '',
    time: '09:00',
    duration: 60,
    capacity: 20,
    price: 0,
  });

  const API_BASE = 'http://localhost:3000';

  useEffect(() => {
    if (activeTab === 'users') {
      fetchUsers();
    } else if (activeTab === 'classes') {
      fetchClasses();
    } else if (activeTab === 'bookings') {
      fetchBookings();
    }
    setSearchParams({ tab: activeTab }, { replace: true });
  }, [activeTab]);

  useEffect(() => {
    // Прелоад даних для верхніх KPI-карток
    fetchUsers();
    fetchClasses();
    fetchBookings();
  }, []);

  const getToken = () => localStorage.getItem('authToken') || localStorage.getItem('token');

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const token = getToken();
      if (!token) {
        setError('Токен авторизації не знайдений. Будь ласка, авторизуйтесь.');
        setLoading(false);
        return;
      }

      const response = await fetch(`${API_BASE}/api/users`, {
        headers: { 'Authorization': `Bearer ${token}` },
      });

      if (!response.ok) throw new Error('Failed to fetch users');
      const data = await response.json();
      
      const transformedUsers: AdminUser[] = data.users.map((user: any) => ({
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role || 'USER',
        phone: user.phone || '',
        membershipType: user.membershipType || 'BASIC',
        createdAt: new Date(user.createdAt).toISOString().split('T')[0],
      }));
      setUsers(transformedUsers);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error fetching users');
    } finally {
      setLoading(false);
    }
  };

  const fetchClasses = async () => {
    try {
      setLoading(true);
      const response = await fetch(`${API_BASE}/api/classes`);
      if (!response.ok) throw new Error('Failed to fetch classes');
      const data = await response.json();
      setClasses(data.classes || []);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error fetching classes');
    } finally {
      setLoading(false);
    }
  };

  const fetchBookings = async () => {
    try {
      setLoading(true);
      const token = getToken();
      if (!token) {
        setError('Токен авторизації не знайдений. Будь ласка, авторизуйтесь.');
        setLoading(false);
        return;
      }

      const response = await fetch(`${API_BASE}/api/bookings`, {
        headers: { 'Authorization': `Bearer ${token}` },
      });

      if (!response.ok) throw new Error('Failed to fetch bookings');
      const data = await response.json();
      setBookings(data.bookings || []);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error fetching bookings');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveClass = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const token = getToken();
      if (!token) {
        setError('Токен не знайдений');
        return;
      }

      const dataToSend = {
        ...formData,
        capacity: Number(formData.capacity) || 20,
        duration: Number(formData.duration) || 60,
        price: Number(formData.price) || 0,
      };

      const method = editingClass ? 'PUT' : 'POST';
      const url = editingClass 
        ? `${API_BASE}/api/classes/${editingClass.id}`
        : `${API_BASE}/api/classes`;

      const response = await fetch(url, {
        method,
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(dataToSend),
      });

      if (!response.ok) throw new Error('Failed to save class');
      const data = await response.json();

      const displayData = { ...dataToSend };
      if (editingClass) {
        setClasses(classes.map(c => c.id === editingClass.id ? { ...c, ...displayData } : c));
      } else {
        setClasses([...classes, { id: data.class.id, ...displayData }]);
      }

      setIsModalOpen(false);
      setEditingClass(null);
      setFormData({
        name: '',
        description: '',
        instructor: '',
        level: 'Beginner',
        schedule: '',
        time: '09:00',
        duration: 60,
        capacity: 20,
        price: 0,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error saving class');
    }
  };

  const handleDeleteClass = async (classId: string) => {
    if (!confirm('Ви впевнені?')) return;
    try {
      const token = getToken();
      if (!token) {
        setError('Токен авторизації не знайдений');
        return;
      }

      const response = await fetch(`${API_BASE}/api/classes/${classId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` },
      });

      if (!response.ok) throw new Error('Failed to delete class');
      setClasses(classes.filter(c => c.id !== classId));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error deleting class');
    }
  };

  const handleChangeUserRole = async (userId: string, newRole: string) => {
    try {
      const token = getToken();
      if (!token) {
        setError('Токен авторизації не знайдений');
        return;
      }

      const response = await fetch(`${API_BASE}/api/users/role`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ userId, newRole }),
      });

      if (!response.ok) throw new Error('Failed to update user role');
      
      // Update users list
      setUsers(users.map(u => u.id === userId ? { ...u, role: newRole as any } : u));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error updating user role');
    }
  };

  const handleDeleteUser = async (userId: string, userName: string) => {
    if (!confirm(`Видалити користувача ${userName}?`)) return;
    try {
      const token = getToken();
      if (!token) {
        setError('Токен авторизації не знайдений');
        return;
      }

      const response = await fetch(`${API_BASE}/api/users/${userId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` },
      });

      if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        throw new Error(body.error || 'Failed to delete user');
      }

      setUsers(users.filter((u) => u.id !== userId));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error deleting user');
    }
  };

  const handleUpdateBookingStatus = async (bookingId: string, status: BookingStatus) => {
    try {
      const token = getToken();
      if (!token) {
        setError('Токен авторизації не знайдений');
        return;
      }

      const response = await fetch(`${API_BASE}/api/bookings/${bookingId}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status }),
      });

      if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        throw new Error(body.error || 'Failed to update booking status');
      }

      setBookings(bookings.map((b) => (b.id === bookingId ? { ...b, status } : b)));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error updating booking status');
    }
  };

  const handleDeleteBooking = async (bookingId: string) => {
    if (!confirm('Видалити цей запис?')) return;
    try {
      const token = getToken();
      if (!token) {
        setError('Токен авторизації не знайдений');
        return;
      }

      const response = await fetch(`${API_BASE}/api/bookings/${bookingId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` },
      });

      if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        throw new Error(body.error || 'Failed to delete booking');
      }

      setBookings(bookings.filter((b) => b.id !== bookingId));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error deleting booking');
    }
  };

  const handleEditClass = (cls: AdminClass) => {
    setEditingClass(cls);
    setFormData({
      name: cls.name,
      description: cls.description || '',
      instructor: cls.instructor,
      level: cls.level,
      schedule: cls.schedule,
      time: cls.time || '09:00',
      duration: cls.duration || 60,
      capacity: cls.capacity,
      price: cls.price || 0,
    });
    setIsModalOpen(true);
  };

  const refreshActiveTab = () => {
    if (activeTab === 'users') fetchUsers();
    if (activeTab === 'classes') fetchClasses();
    if (activeTab === 'bookings') fetchBookings();
  };

  const filteredUsers = users.filter(u =>
    u.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    u.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredClasses = classes.filter(c =>
    c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.instructor.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredBookings = bookings.filter(b =>
    (bookingStatusFilter === 'ALL' || b.status === bookingStatusFilter) &&
    (
      (b.user?.name?.toLowerCase().includes(searchTerm.toLowerCase()) || false) ||
      (b.user?.email?.toLowerCase().includes(searchTerm.toLowerCase()) || false) ||
      (b.class?.name?.toLowerCase().includes(searchTerm.toLowerCase()) || false)
    )
  );

  const stats = {
    totalUsers: users.length,
    admins: users.filter((u) => u.role === 'ADMIN').length,
    trainers: users.filter((u) => u.role === 'TRAINER').length,
    activeClasses: classes.length,
    bookingsTotal: bookings.length,
    bookingsConfirmed: bookings.filter((b) => b.status === 'CONFIRMED').length,
  };

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-4xl font-bold bg-gradient-to-r from-[#00ff87] to-cyan-400 bg-clip-text text-transparent mb-2 flex items-center gap-3">
            <Shield className="w-10 h-10 text-[#00ff87]" />
            Адміністративна панель
          </h1>
          <p className="text-slate-400">Управління користувачами, заняттями та записами</p>
        </div>
        <Button onClick={refreshActiveTab} className="bg-[#1d1d1d] text-white hover:bg-[#2a2a2a] border border-[rgba(255,255,255,0.1)]">
          Оновити
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        <Card className="p-4 bg-[#0d0d0d]/50 border border-[rgba(255,255,255,0.07)]">
          <p className="text-slate-400 text-sm">Користувачів</p>
          <p className="text-2xl font-bold text-white">{stats.totalUsers}</p>
          <p className="text-xs text-slate-500">Адмінів: {stats.admins} · Тренерів: {stats.trainers}</p>
        </Card>
        <Card className="p-4 bg-[#0d0d0d]/50 border border-[rgba(255,255,255,0.07)]">
          <p className="text-slate-400 text-sm">Занять</p>
          <p className="text-2xl font-bold text-white">{stats.activeClasses}</p>
          <p className="text-xs text-slate-500">Активний розклад</p>
        </Card>
        <Card className="p-4 bg-[#0d0d0d]/50 border border-[rgba(255,255,255,0.07)]">
          <p className="text-slate-400 text-sm">Записів</p>
          <p className="text-2xl font-bold text-white">{stats.bookingsTotal}</p>
          <p className="text-xs text-slate-500">Підтверджено: {stats.bookingsConfirmed}</p>
        </Card>
        <Card className="p-4 bg-[#0d0d0d]/50 border border-[rgba(255,255,255,0.07)]">
          <p className="text-slate-400 text-sm">Система</p>
          <p className="text-2xl font-bold text-[#00ff87]">Online</p>
          <p className="text-xs text-slate-500">API: {API_BASE}</p>
        </Card>
      </div>

      <div className="flex gap-4 border-b border-[rgba(255,255,255,0.07)] overflow-x-auto">
        {['users', 'classes', 'bookings'].map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab as any)}
            className={`px-4 py-3 font-semibold transition-colors whitespace-nowrap ${
              activeTab === tab
                ? 'text-[#00ff87] border-b-2 border-[#00ff87]'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            {tab === 'users' && <><Users className="w-5 h-5 inline mr-2" />Користувачі</>}
            {tab === 'classes' && <><BookOpen className="w-5 h-5 inline mr-2" />Заняття</>}
            {tab === 'bookings' && <><Calendar className="w-5 h-5 inline mr-2" />Записи</>}
          </button>
        ))}
      </div>

      {error && (
        <Card className="bg-red-900/30 border border-red-700/50 p-6">
          <div className="text-red-300">⚠️ {error}</div>
        </Card>
      )}

      {/* Users Tab */}
      {activeTab === 'users' && (
        <div className="space-y-6">
          <div className="flex gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-3 w-5 h-5 text-slate-500" />
              <input
                type="text"
                placeholder="Пошук користувачів..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-[#0d0d0d] border border-[rgba(255,255,255,0.07)] rounded-lg text-white"
              />
            </div>
          </div>

          {loading ? (
            <Card className="p-6 text-center text-slate-300">Завантаження...</Card>
          ) : (
            <Card className="bg-[#0d0d0d]/50 border border-[rgba(255,255,255,0.07)] overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-[rgba(255,255,255,0.07)] bg-[rgba(255,255,255,0.03)]">
                      <th className="px-6 py-4 text-left text-slate-300 font-semibold">Ім'я</th>
                      <th className="px-6 py-4 text-left text-slate-300 font-semibold">Email</th>
                      <th className="px-6 py-4 text-left text-slate-300 font-semibold">Телефон</th>
                      <th className="px-6 py-4 text-left text-slate-300 font-semibold">Роль</th>
                      <th className="px-6 py-4 text-left text-slate-300 font-semibold">Абонемент</th>
                      <th className="px-6 py-4 text-left text-slate-300 font-semibold">Дата</th>
                      <th className="px-6 py-4 text-left text-slate-300 font-semibold">Дії</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredUsers.map((user) => (
                      <tr key={user.id} className="border-b border-[rgba(255,255,255,0.07)] hover:bg-[rgba(255,255,255,0.03)]">
                        <td className="px-6 py-4 text-white">{user.name}</td>
                        <td className="px-6 py-4 text-slate-400">{user.email}</td>
                        <td className="px-6 py-4 text-slate-400">{user.phone || '—'}</td>
                        <td className="px-6 py-4">
                          <select
                            value={user.role}
                            onChange={(e) => handleChangeUserRole(user.id, e.target.value)}
                            className={`px-2 py-1 rounded text-xs border cursor-pointer ${
                              user.role === 'ADMIN' ? 'bg-red-900/50 text-red-300 border-red-700' :
                              user.role === 'TRAINER' ? 'bg-blue-900/50 text-blue-300 border-blue-700' :
                              'bg-slate-700/50 text-slate-300 border-slate-600'
                            }`}
                          >
                            <option value="USER">USER</option>
                            <option value="TRAINER">TRAINER</option>
                            <option value="ADMIN">ADMIN</option>
                          </select>
                        </td>
                        <td className="px-6 py-4 text-slate-400">{user.membershipType || 'BASIC'}</td>
                        <td className="px-6 py-4 text-slate-400 text-sm">{user.createdAt}</td>
                        <td className="px-6 py-4">
                          <button
                            onClick={() => handleDeleteUser(user.id, user.name || user.email)}
                            className="p-2 hover:bg-red-900/30 rounded text-red-400 hover:text-red-300"
                            title="Видалити користувача"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}
        </div>
      )}

      {/* Classes Tab */}
      {activeTab === 'classes' && (
        <div className="space-y-6">
          <div className="flex gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-3 w-5 h-5 text-slate-500" />
              <input
                type="text"
                placeholder="Пошук занять..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-[#0d0d0d] border border-[rgba(255,255,255,0.07)] rounded-lg text-white"
              />
            </div>
            <Button
              onClick={() => {
                setEditingClass(null);
                setFormData({
                  name: '',
                  description: '',
                  instructor: '',
                  level: 'Beginner',
                  schedule: '',
                  time: '09:00',
                  duration: 60,
                  capacity: 20,
                  price: 0,
                });
                setIsModalOpen(true);
              }}
              className="bg-[#00ff87] text-[#0a0a0a] hover:bg-[#00dd7f] font-semibold"
            >
              <Plus className="w-5 h-5" />
              Додати
            </Button>
          </div>

          {loading ? (
            <Card className="p-6 text-center text-slate-300">Завантаження...</Card>
          ) : (
            <div className="grid gap-4">
              {filteredClasses.map((cls) => (
                <Card key={cls.id} className="bg-[#0d0d0d]/50 border border-[rgba(255,255,255,0.07)] p-6">
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <h3 className="text-lg font-bold text-white mb-2">{cls.name}</h3>
                      <div className="grid grid-cols-2 gap-2 text-sm text-slate-400">
                        <p>👨‍🏫 Тренер: {cls.instructor}</p>
                        <p>📊 Рівень: {cls.level}</p>
                        <p>👥 Місця: {cls.enrolled || 0}/{cls.capacity}</p>
                        <p>📅 Розклад: {cls.schedule}</p>
                        <p>🕐 Час: {cls.time || '09:00'}</p>
                        <p>⏱️ Тривалість: {cls.duration || 60} хв</p>
                        {cls.price && <p>💰 Ціна: {cls.price}₴</p>}
                      </div>
                      {cls.description && <p className="text-slate-300 mt-2">{cls.description}</p>}
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleEditClass(cls)}
                        className="p-2 hover:bg-blue-900/30 rounded text-slate-400 hover:text-blue-300"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteClass(cls.id)}
                        className="p-2 hover:bg-red-900/30 rounded text-red-400 hover:text-red-300"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Bookings Tab */}
      {activeTab === 'bookings' && (
        <div className="space-y-6">
          <div className="flex gap-4 items-center">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-3 w-5 h-5 text-slate-500" />
              <input
                type="text"
                placeholder="Пошук записів..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-[#0d0d0d] border border-[rgba(255,255,255,0.07)] rounded-lg text-white"
              />
            </div>
            <select
              value={bookingStatusFilter}
              onChange={(e) => setBookingStatusFilter(e.target.value as 'ALL' | BookingStatus)}
              className="px-3 py-2 bg-[#0d0d0d] border border-[rgba(255,255,255,0.07)] rounded-lg text-white"
            >
              <option value="ALL">Усі статуси</option>
              {BOOKING_STATUSES.map((status) => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </div>

          {loading ? (
            <Card className="p-6 text-center text-slate-300">Завантаження...</Card>
          ) : (
            <Card className="bg-[#0d0d0d]/50 border border-[rgba(255,255,255,0.07)] overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-[rgba(255,255,255,0.07)] bg-[rgba(255,255,255,0.03)]">
                      <th className="px-6 py-4 text-left text-slate-300 font-semibold">Користувач</th>
                      <th className="px-6 py-4 text-left text-slate-300 font-semibold">Заняття</th>
                      <th className="px-6 py-4 text-left text-slate-300 font-semibold">Дата</th>
                      <th className="px-6 py-4 text-left text-slate-300 font-semibold">Час</th>
                      <th className="px-6 py-4 text-left text-slate-300 font-semibold">Статус</th>
                      <th className="px-6 py-4 text-left text-slate-300 font-semibold">Дії</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredBookings.map((booking) => (
                      <tr key={booking.id} className="border-b border-[rgba(255,255,255,0.07)] hover:bg-[rgba(255,255,255,0.03)]">
                        <td className="px-6 py-4 text-white">{booking.user?.name || 'N/A'}</td>
                        <td className="px-6 py-4 text-white">{booking.class?.name || 'N/A'}</td>
                        <td className="px-6 py-4 text-slate-400">{new Date(booking.date).toLocaleDateString('uk-UA')}</td>
                        <td className="px-6 py-4 text-slate-400">{booking.class?.time || '09:00'}</td>
                        <td className="px-6 py-4">
                          <select
                            value={booking.status}
                            onChange={(e) => handleUpdateBookingStatus(booking.id, e.target.value as BookingStatus)}
                            className="px-2 py-1 rounded text-xs border bg-slate-900/70 text-slate-200 border-slate-700"
                          >
                            {BOOKING_STATUSES.map((status) => (
                              <option key={status} value={status}>{status}</option>
                            ))}
                          </select>
                        </td>
                        <td className="px-6 py-4">
                          <button
                            onClick={() => handleDeleteBooking(booking.id)}
                            className="p-2 hover:bg-red-900/30 rounded text-red-400 hover:text-red-300"
                            title="Видалити запис"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}
        </div>
      )}

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <Card className="bg-[#0d0d0d] border border-[rgba(255,255,255,0.07)] p-8 w-full max-w-md">
            <h2 className="text-2xl font-bold text-white mb-6">
              {editingClass ? 'Редагувати заняття' : 'Додати заняття'}
            </h2>
            <form onSubmit={handleSaveClass} className="space-y-4">
              <div>
                <label className="block text-slate-300 font-semibold mb-2">Назва</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-4 py-2 bg-[#0d0d0d] border border-[rgba(255,255,255,0.07)] rounded-lg text-white"
                  required
                />
              </div>
              <div>
                <label className="block text-slate-300 font-semibold mb-2">Тренер</label>
                <input
                  type="text"
                  value={formData.instructor}
                  onChange={(e) => setFormData({ ...formData, instructor: e.target.value })}
                  className="w-full px-4 py-2 bg-[#0d0d0d] border border-[rgba(255,255,255,0.07)] rounded-lg text-white"
                  required
                />
              </div>
              <div>
                <label className="block text-slate-300 font-semibold mb-2">Рівень</label>
                <input
                  type="text"
                  value={formData.level}
                  onChange={(e) => setFormData({ ...formData, level: e.target.value })}
                  className="w-full px-4 py-2 bg-[#0d0d0d] border border-[rgba(255,255,255,0.07)] rounded-lg text-white"
                />
              </div>
              <div>
                <label className="block text-slate-300 font-semibold mb-2">Розклад</label>
                <input
                  type="text"
                  value={formData.schedule}
                  onChange={(e) => setFormData({ ...formData, schedule: e.target.value })}
                  className="w-full px-4 py-2 bg-[#0d0d0d] border border-[rgba(255,255,255,0.07)] rounded-lg text-white text-sm"
                  placeholder="Приклад: Пн, Ср, Пт"
                  required
                />
                <p className="text-slate-500 text-xs mt-1">Формат: дні тижня (Пн, Вт, Ср...)</p>
              </div>
              <div>
                <label className="block text-slate-300 font-semibold mb-2">Час</label>
                <input
                  type="time"
                  value={formData.time}
                  onChange={(e) => setFormData({ ...formData, time: e.target.value })}
                  className="w-full px-4 py-2 bg-[#0d0d0d] border border-[rgba(255,255,255,0.07)] rounded-lg text-white"
                  required
                />
              </div>
              <div>
                <label className="block text-slate-300 font-semibold mb-2">Тривалість (хв)</label>
                <input
                  type="number"
                  min={15}
                  step={5}
                  value={formData.duration}
                  onChange={(e) => setFormData({ ...formData, duration: parseInt(e.target.value) || 60 })}
                  className="w-full px-4 py-2 bg-[#0d0d0d] border border-[rgba(255,255,255,0.07)] rounded-lg text-white"
                />
              </div>
              <div>
                <label className="block text-slate-300 font-semibold mb-2">Місця</label>
                <input
                  type="number"
                  value={formData.capacity}
                  onChange={(e) => setFormData({ ...formData, capacity: parseInt(e.target.value) })}
                  className="w-full px-4 py-2 bg-[#0d0d0d] border border-[rgba(255,255,255,0.07)] rounded-lg text-white"
                />
              </div>
              <div>
                <label className="block text-slate-300 font-semibold mb-2">Ціна (₴)</label>
                <input
                  type="number"
                  value={formData.price}
                  onChange={(e) => setFormData({ ...formData, price: parseInt(e.target.value) })}
                  className="w-full px-4 py-2 bg-[#0d0d0d] border border-[rgba(255,255,255,0.07)] rounded-lg text-white"
                />
              </div>
              <div className="flex gap-4 pt-4">
                <Button type="submit" className="flex-1 bg-[#00ff87] text-[#0a0a0a] hover:bg-[#00dd7f]">
                  {editingClass ? 'Оновити' : 'Додати'}
                </Button>
                <Button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 bg-slate-700 text-white hover:bg-slate-600"
                >
                  Скасувати
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}
