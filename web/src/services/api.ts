import axios from 'axios';

const API_BASE = '/api';

export const fetchMembers = async () => {
  const token = localStorage.getItem('authToken') || localStorage.getItem('token');
  if (!token) {
    throw new Error('Токен авторизації не знайдений. Увійдіть знову.');
  }

  const res = await axios.get(`${API_BASE}/users`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const users = Array.isArray(res.data?.users) ? res.data.users : [];

  return users.map((user: any) => ({
    id: user.id,
    name: user.name || 'Без імені',
    email: user.email || '',
    phone: user.phone || '—',
    joinDate: user.createdAt,
    status: 'active',
    membershipType: user.membershipType || 'BASIC',
  }));
};

export const updateMember = async (
  memberId: string,
  payload: { name: string; email: string; phone?: string; membershipType?: string }
) => {
  const token = localStorage.getItem('authToken') || localStorage.getItem('token');
  if (!token) {
    throw new Error('Токен авторизації не знайдений. Увійдіть знову.');
  }

  const res = await axios.put(`${API_BASE}/users/${memberId}`, payload, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  return res.data;
};

export const deleteMember = async (memberId: string) => {
  const token = localStorage.getItem('authToken') || localStorage.getItem('token');
  if (!token) {
    throw new Error('Токен авторизації не знайдений. Увійдіть знову.');
  }

  const res = await axios.delete(`${API_BASE}/users/${memberId}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  return res.data;
};
