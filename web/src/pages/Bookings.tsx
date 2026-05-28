import { useState } from 'react';
import { CheckCircle, Clock, XCircle, Plus } from 'lucide-react';
import { Card, Button, FormInput, Modal, DataTable } from '../components';
import type { Column } from '../components/DataTable';

interface Booking {
  id: number;
  memberName: string;
  className: string;
  bookingDate: string;
  classTime: string;
  status: 'confirmed' | 'pending' | 'cancelled';
}

export default function Bookings() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [bookings] = useState<Booking[]>([
    { id: 1, memberName: 'Іван Петров', className: 'Йога', bookingDate: '2025-01-28', classTime: '09:00', status: 'confirmed' },
    { id: 2, memberName: 'Марія Сидоренко', className: 'Кросфіт', bookingDate: '2025-01-28', classTime: '18:00', status: 'confirmed' },
    { id: 3, memberName: 'Олег Кравченко', className: 'Пілатес', bookingDate: '2025-01-29', classTime: '19:00', status: 'pending' },
    { id: 4, memberName: 'Ірина Юзюк', className: 'Зумба', bookingDate: '2025-01-30', classTime: '18:00', status: 'confirmed' },
  ]);

  const filteredBookings = bookings.filter(
    (booking) =>
      booking.memberName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      booking.className.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const statusConfig = {
    confirmed: { icon: CheckCircle, text: 'text-[#00ff87]', bg: 'bg-green-900/50', label: 'Підтверджено' },
    pending: { icon: Clock, text: 'text-yellow-300', bg: 'bg-yellow-900/50', label: 'В очікуванні' },
    cancelled: { icon: XCircle, text: 'text-red-300', bg: 'bg-red-900/50', label: 'Скасовано' },
  };

  const columns: Column<Booking>[] = [
    { key: 'memberName', label: 'Ім\'я члена', sortable: true },
    { key: 'className', label: 'Назва класу', sortable: true },
    { key: 'classTime', label: 'Час класу' },
    { key: 'bookingDate', label: 'Дата бронювання', sortable: true },
    {
      key: 'status',
      label: 'Статус',
      render: (value) => {
        const config = statusConfig[value as keyof typeof statusConfig];
        const Icon = config.icon;
        return (
          <span className={`flex items-center space-x-2 px-3 py-1 rounded-full text-xs font-semibold ${config.bg} ${config.text} border border-current/30`}>
            <Icon className="w-4 h-4" />
            <span>{config.label}</span>
          </span>
        );
      },
    },
    {
      key: 'id',
      label: 'Дії',
      render: () => (
        <div className="flex space-x-2">
          <button className="px-3 py-1 text-xs bg-green-900/30 hover:bg-green-900/50 text-[#00ff87] rounded transition-colors">
            Схвалити
          </button>
          <button className="px-3 py-1 text-xs bg-red-900/30 hover:bg-red-900/50 text-red-300 rounded transition-colors">
            Скасувати
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-4xl font-bold text-white">Бронювання</h1>
        <p className="text-slate-400 mt-2">Управління записами на класи</p>
      </div>

      {/* Search */}
      <FormInput
        type="text"
        placeholder="Пошук за ім\'ям члена або класу..."
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
      />

      {/* Bookings Table */}
      <Card>
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-white">Усі бронювання</h2>
          <Button size="sm" icon={<Plus className="w-4 h-4" />} onClick={() => setIsModalOpen(true)}>
            Нове бронювання
          </Button>
        </div>
        <DataTable data={filteredBookings} columns={columns} />
      </Card>

      {/* Modal */}
      <Modal isOpen={isModalOpen} title="Нове бронювання" onClose={() => setIsModalOpen(false)}>
        <form className="space-y-4">
          <FormInput label="Вибрати члена" placeholder="Виберіть члена" required />
          <FormInput label="Вибрати клас" placeholder="Виберіть клас" required />
          <FormInput label="Дата" type="date" required />
          <div className="flex space-x-3 pt-4 border-t border-slate-700">
            <Button type="submit" className="flex-1">
              Забронювати
            </Button>
            <Button type="button" variant="secondary" className="flex-1" onClick={() => setIsModalOpen(false)}>
              Скасувати
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
