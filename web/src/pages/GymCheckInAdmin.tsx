import React, { useState, useEffect } from 'react';
import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

interface ActiveCheckIn {
  id: string;
  checkInTime: string;
  user: {
    id: string;
    name: string;
    email: string;
    membershipType: string;
  };
}

export default function GymCheckInAdmin() {
  const [qrCode, setQrCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [activeCheckIns, setActiveCheckIns] = useState<ActiveCheckIn[]>([]);
  const [mode, setMode] = useState<'check-in' | 'check-out'>('check-in');

  useEffect(() => {
    loadActiveCheckIns();
    const interval = setInterval(loadActiveCheckIns, 30000); // Оновлювати кожні 30 секунд
    return () => clearInterval(interval);
  }, []);

  const loadActiveCheckIns = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) return;

      const response = await axios.get(`${API_URL}/gym-check-ins/all?limit=100`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      setActiveCheckIns(response.data.activeCheckIns || []);
    } catch (err) {
      console.error('Failed to load active check-ins:', err);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!qrCode.trim()) {
      setError('Please enter a QR code');
      return;
    }

    setLoading(true);
    setError('');
    setMessage('');

    try {
      const endpoint = mode === 'check-in' ? '/gym-check-ins/check-in' : '/gym-check-ins/check-out';
      const response = await axios.post(`${API_URL}${endpoint}`, {
        qrCode: qrCode.trim(),
      });

      setMessage(response.data.message || 'Success!');
      setQrCode('');
      
      // Оновити список активних check-ins
      await loadActiveCheckIns();
      
      // Очистити повідомлення через 3 секунди
      setTimeout(() => {
        setMessage('');
      }, 3000);
    } catch (err: any) {
      console.error('Check-in error:', err);
      setError(err.response?.data?.error || 'Failed to process QR code');
    } finally {
      setLoading(false);
    }
  };

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString('uk-UA', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const calculateDuration = (checkInTime: string) => {
    const now = new Date();
    const checkIn = new Date(checkInTime);
    const minutes = Math.floor((now.getTime() - checkIn.getTime()) / 1000 / 60);
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hours > 0) {
      return `${hours}h ${mins}m`;
    }
    return `${mins}m`;
  };

  return (
    <div className="max-w-6xl mx-auto p-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Gym Check-In System</h1>
        <p className="text-gray-600 mt-2">Scan member QR codes to check in/out</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Scanner Section */}
        <div className="bg-white rounded-lg shadow-lg p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4">QR Scanner</h2>
          
          {/* Mode Toggle */}
          <div className="flex bg-gray-100 rounded-lg p-1 mb-6">
            <button
              onClick={() => setMode('check-in')}
              className={`flex-1 py-2 px-4 rounded-md font-semibold transition-colors ${
                mode === 'check-in'
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              Check In
            </button>
            <button
              onClick={() => setMode('check-out')}
              className={`flex-1 py-2 px-4 rounded-md font-semibold transition-colors ${
                mode === 'check-out'
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              Check Out
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="qrCode" className="block text-sm font-medium text-gray-700 mb-2">
                QR Code
              </label>
              <input
                type="text"
                id="qrCode"
                value={qrCode}
                onChange={(e) => setQrCode(e.target.value)}
                placeholder="Scan or enter QR code..."
                className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                autoFocus
                disabled={loading}
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className={`w-full py-3 px-4 rounded-md font-semibold text-white transition-colors ${
                loading
                  ? 'bg-gray-400 cursor-not-allowed'
                  : mode === 'check-in'
                  ? 'bg-green-600 hover:bg-green-700'
                  : 'bg-red-600 hover:bg-red-700'
              }`}
            >
              {loading ? 'Processing...' : mode === 'check-in' ? 'Check In' : 'Check Out'}
            </button>
          </form>

          {message && (
            <div className="mt-4 p-4 bg-green-100 border border-green-400 text-green-700 rounded">
              {message}
            </div>
          )}

          {error && (
            <div className="mt-4 p-4 bg-red-100 border border-red-400 text-red-700 rounded">
              {error}
            </div>
          )}

          <div className="mt-6 p-4 bg-blue-50 rounded-lg">
            <h3 className="font-semibold text-blue-900 mb-2">Instructions:</h3>
            <ol className="text-sm text-blue-700 space-y-1">
              <li>1. Select Check In or Check Out mode</li>
              <li>2. Scan the member's QR code or manually enter it</li>
              <li>3. The system will automatically process the request</li>
            </ol>
          </div>
        </div>

        {/* Active Check-ins Section */}
        <div className="bg-white rounded-lg shadow-lg p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-gray-900">
              Currently in Gym ({activeCheckIns.length})
            </h2>
            <button
              onClick={loadActiveCheckIns}
              className="text-blue-600 hover:text-blue-700 text-sm font-medium"
            >
              Refresh
            </button>
          </div>

          {activeCheckIns.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <p>No one is currently checked in</p>
            </div>
          ) : (
            <div className="space-y-3 max-h-[600px] overflow-y-auto">
              {activeCheckIns.map((checkIn) => (
                <div
                  key={checkIn.id}
                  className="border border-gray-200 rounded-lg p-4 hover:border-blue-300 transition-colors"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <h3 className="font-semibold text-gray-900">{checkIn.user.name}</h3>
                      <p className="text-sm text-gray-600">{checkIn.user.email}</p>
                      <div className="flex items-center mt-2 space-x-3">
                        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                          {checkIn.user.membershipType}
                        </span>
                        <span className="text-xs text-gray-500">
                          Checked in: {formatTime(checkIn.checkInTime)}
                        </span>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="flex items-center space-x-2">
                        <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
                        <span className="text-sm font-semibold text-green-600">Active</span>
                      </div>
                      <p className="text-xs text-gray-500 mt-1">
                        {calculateDuration(checkIn.checkInTime)}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
