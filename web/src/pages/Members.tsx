
import { useState } from 'react';
import { Plus, Edit2, Trash2, Search, Filter } from 'lucide-react';
import { Card, Button, FormInput, Modal, DataTable } from '../components';
import type { Column } from '../components/DataTable';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { deleteMember, fetchMembers, updateMember } from '../services/api';


interface Member {
  id: string;
  name: string;
  email: string;
  phone: string;
  joinDate: string;
  status: 'active' | 'inactive';
  membershipType: string;
}


export default function Members() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<Member | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    membershipType: 'BASIC',
  });
  const [searchTerm, setSearchTerm] = useState('');
  const queryClient = useQueryClient();
  const { data: members = [], isLoading, isError } = useQuery<Member[]>({
    queryKey: ['members'],
    queryFn: fetchMembers,
  });

  const updateMutation = useMutation({
    mutationFn: ({ memberId, payload }: { memberId: string; payload: { name: string; email: string; phone?: string; membershipType?: string } }) =>
      updateMember(memberId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['members'] });
      setIsModalOpen(false);
      setEditingMember(null);
    },
    onError: (error: any) => {
      alert(error?.response?.data?.error || 'Помилка оновлення члена');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (memberId: string) => deleteMember(memberId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['members'] });
    },
    onError: (error: any) => {
      alert(error?.response?.data?.error || 'Помилка видалення члена');
    },
  });

  const openEditModal = (member: Member) => {
    setEditingMember(member);
    setFormData({
      name: member.name,
      email: member.email,
      phone: member.phone === '—' ? '' : member.phone,
      membershipType: member.membershipType || 'BASIC',
    });
    setIsModalOpen(true);
  };

  const handleDelete = (member: Member) => {
    if (!window.confirm(`Видалити члена "${member.name}"?`)) return;
    deleteMutation.mutate(member.id);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMember) {
      alert('Додавання нового члена поки не реалізовано. Використовуйте редагування.');
      return;
    }

    updateMutation.mutate({
      memberId: editingMember.id,
      payload: {
        name: formData.name.trim(),
        email: formData.email.trim(),
        phone: formData.phone.trim() || undefined,
        membershipType: formData.membershipType,
      },
    });
  };

  const filteredMembers = members.filter(
    (member) =>
      member.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      member.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const columns: Column<Member>[] = [
    {
      key: 'name',
      label: 'Ім\'я',
      sortable: true,
    },
    {
      key: 'email',
      label: 'Email',
    },
    {
      key: 'phone',
      label: 'Телефон',
    },
    {
      key: 'membershipType',
      label: 'Тип членства',
      render: (value) => (
        <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
          value === 'PREMIUM' || value === 'VIP'
            ? 'bg-green-900/50 text-[#00ff87] border border-green-700/50'
            : 'bg-slate-900/50 text-slate-300 border border-slate-700/50'
        }`}>
          {value}
        </span>
      ),
    },
    {
      key: 'status',
      label: 'Статус',
      render: (value) => (
        <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
          value === 'active'
            ? 'bg-green-900/50 text-green-300 border border-green-700/50'
            : 'bg-red-900/50 text-red-300 border border-red-700/50'
        }`}>
          {value === 'active' ? 'Активний' : 'Неактивний'}
        </span>
      ),
    },
    {
      key: 'id',
      label: 'Дії',
      render: (_value, row) => (
        <div className="flex space-x-2">
          <button
            className="p-2 hover:bg-green-900/30 rounded-lg transition-colors text-slate-400 hover:text-[#00ff87]"
            onClick={(e) => {
              e.stopPropagation();
              openEditModal(row);
            }}
            title="Редагувати"
          >
            <Edit2 className="w-4 h-4" />
          </button>
          <button
            className="p-2 hover:bg-red-900/30 rounded-lg transition-colors text-red-400 hover:text-red-300"
            onClick={(e) => {
              e.stopPropagation();
              handleDelete(row);
            }}
            title="Видалити"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ),
    },
  ];

  if (isLoading) {
    return <div className="text-white p-8">Завантаження членів...</div>;
  }
  if (isError) {
    return <div className="text-red-400 p-8">Помилка завантаження членів</div>;
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-4xl font-bold text-white">Члени</h1>
        <p className="text-slate-400 mt-2">Управління членами фітнес-центру</p>
      </div>

      {/* Search and Filter */}
      <div className="flex flex-col md:flex-row gap-4">
        <FormInput
          type="text"
          placeholder="Пошук за ім\'ям або email..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          icon={<Search className="w-5 h-5" />}
          className="flex-1"
        />
        <Button variant="secondary" size="md" icon={<Filter className="w-4 h-4" />}>
          Фільтри
        </Button>
        <Button
          size="md"
          icon={<Plus className="w-4 h-4" />}
          onClick={() => {
            setEditingMember(null);
            setFormData({ name: '', email: '', phone: '', membershipType: 'BASIC' });
            setIsModalOpen(true);
          }}
        >
          Додати члена
        </Button>
      </div>

      <Card>
        <DataTable data={filteredMembers} columns={columns} />
      </Card>

      <Modal
        isOpen={isModalOpen}
        title={editingMember ? 'Редагувати члена' : 'Додати нового члена'}
        onClose={() => setIsModalOpen(false)}
        size="lg"
      >
        <form className="space-y-4" onSubmit={handleSubmit}>
          <FormInput
            label="Повне ім'я"
            placeholder="Введіть ім'я"
            value={formData.name}
            onChange={(e) => setFormData((prev) => ({ ...prev, name: e.target.value }))}
            required
          />
          <FormInput
            label="Email"
            type="email"
            placeholder="введіть@email.com"
            value={formData.email}
            onChange={(e) => setFormData((prev) => ({ ...prev, email: e.target.value }))}
            required
          />
          <FormInput
            label="Телефон"
            type="tel"
            placeholder="+380..."
            value={formData.phone}
            onChange={(e) => setFormData((prev) => ({ ...prev, phone: e.target.value }))}
          />

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">Тип членства</label>
            <select
              value={formData.membershipType}
              onChange={(e) => setFormData((prev) => ({ ...prev, membershipType: e.target.value }))}
              className="w-full px-4 py-2.5 bg-slate-800 border border-slate-700 rounded-lg text-white focus:outline-none focus:border-blue-500"
            >
              <option value="BASIC">BASIC</option>
              <option value="PREMIUM">PREMIUM</option>
              <option value="VIP">VIP</option>
            </select>
          </div>

          <div className="flex space-x-3 pt-4 border-t border-slate-700">
            <Button type="submit" className="flex-1" disabled={updateMutation.isPending}>
              {updateMutation.isPending ? 'Збереження...' : 'Зберегти'}
            </Button>
            <Button
              type="button"
              variant="secondary"
              className="flex-1"
              onClick={() => setIsModalOpen(false)}
            >
              Скасувати
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
