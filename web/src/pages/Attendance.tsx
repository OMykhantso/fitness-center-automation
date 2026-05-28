import { useState, useEffect } from 'react';
import { Calendar, User, CheckCircle, TrendingUp } from 'lucide-react';
import { Card, FormInput, DataTable } from '../components';
import type { Column } from '../components/DataTable';

const API_BASE = 'http://localhost:3000';

interface AttendanceRecord {
  id: string;
  type: 'class' | 'gym';
  user: {
    id: string;
    name: string;
    email: string;
  };
  class?: {
    id: string;
    name: string;
  };
  className?: string;
  date?: string;
  checkInTime?: string;
  checkOutTime?: string | null;
  duration?: number | null;
  method?: string;
  status?: string;
}

export default function Attendance() {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterDate, setFilterDate] = useState('');
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchAttendance = async () => {
      try {
        const token = localStorage.getItem('authToken');
        const response = await fetch(`${API_BASE}/api/attendance`, {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        });

        if (!response.ok) {
          throw new Error('Failed to fetch attendance');
        }

        const data = await response.json();
        setAttendance(data.attendance || []);
      } catch (err) {
        console.error('Error fetching attendance:', err);
        setError(err instanceof Error ? err.message : 'Failed to fetch attendance');
      } finally {
        setLoading(false);
      }
    };

    fetchAttendance();
  }, []);

  const formatDate = (dateString: string | undefined) => {
    if (!dateString) return '';
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('uk-UA');
    } catch {
      return dateString;
    }
  };

  const getDateKey = (dateString: string | undefined) => {
    if (!dateString) return '';
    try {
      return new Date(dateString).toISOString().slice(0, 10);
    } catch {
      return '';
    }
  };

  const formatTime = (dateString: string | undefined) => {
    if (!dateString) return '';
    try {
      const date = new Date(dateString);
      return date.toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' });
    } catch {
      return dateString;
    }
  };

  const formatDuration = (minutes: number | undefined) => {
    if (!minutes) return '-';
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hours > 0) return `${hours}год ${mins}хв`;
    return `${mins}хв`;
  };

  const filteredAttendance = attendance.filter(
    (record) =>
      (record.user?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        record.class?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        record.className?.toLowerCase().includes(searchTerm.toLowerCase())) &&
      (!filterDate || getDateKey(record.date || record.checkInTime) === filterDate)
  );

  const columns: Column<AttendanceRecord>[] = [
    {
      key: 'user',
      label: 'Ім\'я члена',
      sortable: true,
      render: (record) => record.user?.name || '-',
    },
    {
      key: 'className',
      label: 'Клас/Тип',
      sortable: true,
      render: (record) =>
        record.type === 'class'
          ? record.class?.name || '-'
          : `${record.className} (${record.method || 'NFC'})`,
    },
    {
      key: 'date',
      label: 'Дата',
      sortable: true,
      render: (record) => formatDate(record.date || record.checkInTime),
    },
    {
      key: 'checkInTime',
      label: 'Час входу',
      render: (record) => formatTime(record.checkInTime),
    },
    {
      key: 'checkOutTime',
      label: 'Час виходу',
      render: (record) =>
        record.type === 'gym' && record.checkOutTime
          ? formatTime(record.checkOutTime)
          : '-',
    },
    {
      key: 'duration',
      label: 'Тривалість',
      render: (record) =>
        record.type === 'gym' && record.duration !== null
          ? formatDuration(record.duration)
          : '-',
    },
    {
      key: 'id',
      label: 'Статус',
      render: (record) => {
        const isCheckedOut = record.type === 'gym' && record.checkOutTime;

        return (
          <span className={`flex items-center space-x-1 px-3 py-1 rounded-full text-xs font-semibold ${
            isCheckedOut
              ? 'bg-blue-900/50 text-blue-300 border border-blue-700/50'
              : 'bg-green-900/50 text-[#00ff87] border border-green-700/50'
          }`}>
            <CheckCircle className="w-4 h-4" />
            <span>{isCheckedOut ? 'Вийшов' : 'Присутній'}</span>
          </span>
        );
      },
    },
  ];

  if (loading) {
    return (
      <div className="space-y-8">
        <div>
          <h1 className="text-4xl font-bold text-white">Відвідуваність</h1>
          <p className="text-slate-400 mt-2">Журнал відвідування членів</p>
        </div>
        <Card>
          <p className="text-slate-400">Завантаження...</p>
        </Card>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-8">
        <div>
          <h1 className="text-4xl font-bold text-white">Відвідуваність</h1>
          <p className="text-slate-400 mt-2">Журнал відвідування членів</p>
        </div>
        <Card>
          <p className="text-red-400">Помилка: {error}</p>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-4xl font-bold text-white">Відвідуваність</h1>
        <p className="text-slate-400 mt-2">Журнал відвідування членів</p>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="border-green-700/30 bg-gradient-to-br from-green-900/20 to-slate-900">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-400 text-sm">Сьогодні приходило</p>
              <p className="text-3xl font-bold text-white mt-2">{filteredAttendance.length}</p>
            </div>
            <div className="p-3 bg-gradient-to-br from-green-500 to-emerald-600 rounded-lg">
              <User className="w-6 h-6 text-white" />
            </div>
          </div>
        </Card>
        <Card className="border-green-700/30 bg-gradient-to-br from-green-900/20 to-slate-900">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-400 text-sm">Процент відвідування</p>
              <p className="text-3xl font-bold text-white mt-2">87%</p>
            </div>
            <div className="p-3 bg-gradient-to-br from-green-500 to-emerald-600 rounded-lg">
              <TrendingUp className="w-6 h-6 text-white" />
            </div>
          </div>
        </Card>
        <Card className="border-green-700/30 bg-gradient-to-br from-green-900/20 to-slate-900">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-400 text-sm">Середня тривалість</p>
              <p className="text-3xl font-bold text-white mt-2">58 хв</p>
            </div>
            <div className="p-3 bg-gradient-to-br from-green-500 to-emerald-600 rounded-lg">
              <Calendar className="w-6 h-6 text-white" />
            </div>
          </div>
        </Card>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <FormInput
          type="text"
          placeholder="Пошук за ім\'ям члена або класом..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          icon={<User className="w-5 h-5" />}
        />
        <FormInput
          type="date"
          value={filterDate}
          onChange={(e) => setFilterDate(e.target.value)}
          icon={<Calendar className="w-5 h-5" />}
        />
      </div>

      {/* Attendance Table */}
      <Card>
        <h2 className="text-xl font-bold text-white mb-6">Записи про відвідування</h2>
        <DataTable data={filteredAttendance} columns={columns} />
      </Card>
    </div>
  );
}
