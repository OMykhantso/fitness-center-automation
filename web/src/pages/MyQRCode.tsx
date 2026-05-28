import { useState, useEffect } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

interface QRData {
  qrCode: string;
  user: {
    id: string;
    name: string;
    email: string;
    membershipType: string;
  };
}

interface Stats {
  week: {
    visits: number;
    totalMinutes: number;
    averageDuration: number;
  };
  month: {
    visits: number;
    totalMinutes: number;
    averageDuration: number;
  };
  total: {
    visits: number;
    totalMinutes: number;
    averageDuration: number;
  };
  activeCheckIn: any | null;
}

interface CheckIn {
  id: string;
  checkInTime: string;
  checkOutTime: string | null;
  duration: number | null;
}

export default function MyQRCode() {
  const [loading, setLoading] = useState(true);
  const [qrData, setQrData] = useState<QRData | null>(null);
  const [stats, setStats] = useState<Stats | null>(null);
  const [recentCheckIns, setRecentCheckIns] = useState<CheckIn[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        setError('Not authenticated');
        return;
      }

      const headers = { Authorization: `Bearer ${token}` };

      // Завантажити QR-код
      const qrResponse = await axios.get(`${API_URL}/gym-check-ins/qr-code`, { headers });
      setQrData(qrResponse.data);

      // Завантажити статистику
      const statsResponse = await axios.get(`${API_URL}/gym-check-ins/stats`, { headers });
      setStats(statsResponse.data);

      // Завантажити останні відвідування
      const checkInsResponse = await axios.get(`${API_URL}/gym-check-ins/my-check-ins?limit=10`, {
        headers,
      });
      setRecentCheckIns(checkInsResponse.data.checkIns || []);
    } catch (err: any) {
      console.error('Load data error:', err);
      setError(err.response?.data?.error || 'Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('uk-UA', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatDuration = (minutes: number | null) => {
    if (!minutes) return 'In progress';
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hours > 0) {
      return `${hours}h ${mins}m`;
    }
    return `${mins}m`;
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-4xl mx-auto p-6">
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
          {error}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto p-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">My QR Code</h1>
        <p className="text-gray-600 mt-2">Show this code at the gym entrance to check in</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* QR Code Section */}
        {qrData && (
          <div className="bg-white rounded-lg shadow-lg p-8">
            <div className="flex flex-col items-center">
              <div className="bg-white p-4 rounded-lg border-4 border-blue-600">
                <QRCodeSVG value={qrData.qrCode} size={256} level="H" />
              </div>
              <div className="mt-6 text-center">
                <h2 className="text-2xl font-bold text-gray-900">{qrData.user.name}</h2>
                <p className="text-gray-600 mt-1">{qrData.user.email}</p>
                <span className="inline-block mt-3 px-4 py-2 bg-blue-600 text-white rounded-full text-sm font-semibold">
                  {qrData.user.membershipType}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Statistics Section */}
        {stats && (
          <div className="space-y-6">
            {stats.activeCheckIn && (
              <div className="bg-green-50 border-l-4 border-green-500 p-4 rounded">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <span className="text-2xl">🟢</span>
                  </div>
                  <div className="ml-3">
                    <h3 className="text-lg font-semibold text-green-900">Currently in gym</h3>
                    <p className="text-sm text-green-700 mt-1">
                      Checked in at {formatDate(stats.activeCheckIn.checkInTime)}
                    </p>
                  </div>
                </div>
              </div>
            )}

            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-xl font-bold text-gray-900 mb-4">Statistics</h3>
              <div className="grid grid-cols-3 gap-4">
                <div className="text-center">
                  <p className="text-sm text-gray-600">This Week</p>
                  <p className="text-3xl font-bold text-blue-600 mt-1">{stats.week.visits}</p>
                  <p className="text-xs text-gray-500 mt-1">visits</p>
                  {stats.week.averageDuration > 0 && (
                    <p className="text-xs text-gray-600 mt-1">
                      Avg: {formatDuration(stats.week.averageDuration)}
                    </p>
                  )}
                </div>
                <div className="text-center">
                  <p className="text-sm text-gray-600">This Month</p>
                  <p className="text-3xl font-bold text-blue-600 mt-1">{stats.month.visits}</p>
                  <p className="text-xs text-gray-500 mt-1">visits</p>
                  {stats.month.averageDuration > 0 && (
                    <p className="text-xs text-gray-600 mt-1">
                      Avg: {formatDuration(stats.month.averageDuration)}
                    </p>
                  )}
                </div>
                <div className="text-center">
                  <p className="text-sm text-gray-600">Total Time</p>
                  <p className="text-3xl font-bold text-blue-600 mt-1">
                    {Math.floor(stats.total.totalMinutes / 60)}h
                  </p>
                  <p className="text-xs text-gray-500 mt-1">{stats.total.visits} visits</p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Recent Check-ins */}
      {recentCheckIns.length > 0 && (
        <div className="mt-8 bg-white rounded-lg shadow p-6">
          <h3 className="text-xl font-bold text-gray-900 mb-4">Recent Check-ins</h3>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Check-in Time
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Check-out Time
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Duration
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {recentCheckIns.map((checkIn) => (
                  <tr key={checkIn.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {formatDate(checkIn.checkInTime)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {checkIn.checkOutTime ? formatDate(checkIn.checkOutTime) : '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {formatDuration(checkIn.duration)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {checkIn.checkOutTime ? (
                        <span className="px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full bg-gray-100 text-gray-800">
                          Completed
                        </span>
                      ) : (
                        <span className="px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full bg-green-100 text-green-800">
                          Active
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
