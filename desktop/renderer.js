const loginForm = document.getElementById('loginForm');
const loginStatus = document.getElementById('loginStatus');
const tokenValue = document.getElementById('tokenValue');
const roleValue = document.getElementById('roleValue');
const userValue = document.getElementById('userValue');
const logoutBtn = document.getElementById('logoutBtn');
const refreshData = document.getElementById('refreshData');
const usersList = document.getElementById('usersList');
const classesList = document.getElementById('classesList');
const dataStatus = document.getElementById('dataStatus');
const attendanceForm = document.getElementById('attendanceForm');
const attendanceResult = document.getElementById('attendanceResult');
const apiBaseInput = document.getElementById('apiBase');

const attendanceDate = document.getElementById('attendanceDate');

const setStatus = (el, message, type = 'info') => {
  if (!el) return;
  el.textContent = message || '';
  el.style.color = type === 'error' ? '#f87171' : type === 'success' ? '#4ade80' : '#94a3b8';
};

const getApiBase = () => apiBaseInput.value.trim().replace(/\/$/, '');

const setSession = (token, user) => {
  if (token) {
    localStorage.setItem('desktopToken', token);
  } else {
    localStorage.removeItem('desktopToken');
  }

  if (user) {
    localStorage.setItem('desktopUser', JSON.stringify(user));
  } else {
    localStorage.removeItem('desktopUser');
  }

  renderSession();
};

const renderSession = () => {
  const token = localStorage.getItem('desktopToken');
  const userRaw = localStorage.getItem('desktopUser');
  const user = userRaw ? JSON.parse(userRaw) : null;

  tokenValue.textContent = token ? `${token.slice(0, 18)}...` : '—';
  roleValue.textContent = user?.role || '—';
  userValue.textContent = user?.email || '—';
};

const login = async (email, password) => {
  const response = await fetch(`${getApiBase()}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  });

  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    throw new Error(payload.error || 'Помилка входу');
  }

  return response.json();
};

const fetchUsers = async () => {
  const token = localStorage.getItem('desktopToken');
  if (!token) throw new Error('Потрібен токен адміністратора');

  const response = await fetch(`${getApiBase()}/api/users`, {
    headers: { Authorization: `Bearer ${token}` }
  });

  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    throw new Error(payload.error || 'Не вдалося завантажити користувачів');
  }

  return response.json();
};

const fetchClasses = async () => {
  const response = await fetch(`${getApiBase()}/api/classes`);
  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    throw new Error(payload.error || 'Не вдалося завантажити класи');
  }
  return response.json();
};

const recordAttendance = async (payload) => {
  const token = localStorage.getItem('desktopToken');
  if (!token) throw new Error('Потрібен токен адміністратора');

  const response = await fetch(`${getApiBase()}/api/attendance`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data.error || 'Помилка запису відвідування');
  }

  return response.json();
};

loginForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  setStatus(loginStatus, 'Авторизація...');

  const email = document.getElementById('loginEmail').value.trim();
  const password = document.getElementById('loginPassword').value.trim();

  try {
    const data = await login(email, password);
    setSession(data.token, data.user);
    setStatus(loginStatus, 'Успішний вхід', 'success');
  } catch (error) {
    setStatus(loginStatus, error.message, 'error');
  }
});

logoutBtn.addEventListener('click', () => {
  setSession(null, null);
  setStatus(loginStatus, 'Сесію завершено');
});

refreshData.addEventListener('click', async () => {
  setStatus(dataStatus, 'Завантаження...');
  while (usersList.firstChild) usersList.removeChild(usersList.firstChild);
  while (classesList.firstChild) classesList.removeChild(classesList.firstChild);

  try {
    const [usersPayload, classesPayload] = await Promise.all([
      fetchUsers(),
      fetchClasses()
    ]);

    usersPayload.users.forEach((user) => {
      const item = document.createElement('li');
      item.textContent = `${user.name} (${user.email})`;
      item.dataset.id = user.id;
      item.addEventListener('click', () => {
        document.getElementById('attendanceUserId').value = user.id;
      });
      usersList.appendChild(item);
    });

    classesPayload.classes.forEach((classItem) => {
      const item = document.createElement('li');
      item.textContent = `${classItem.name} (${classItem.schedule})`;
      item.dataset.id = classItem.id;
      item.addEventListener('click', () => {
        document.getElementById('attendanceClassId').value = classItem.id;
      });
      classesList.appendChild(item);
    });

    setStatus(dataStatus, 'Дані оновлено', 'success');
  } catch (error) {
    setStatus(dataStatus, error.message, 'error');
  }
});

attendanceForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  setStatus(attendanceResult, 'Записуємо...');

  try {
    const payload = {
      userId: document.getElementById('attendanceUserId').value.trim(),
      classId: document.getElementById('attendanceClassId').value.trim(),
      date: new Date(attendanceDate.value).toISOString(),
      status: document.getElementById('attendanceStatus').value
    };

    const result = await recordAttendance(payload);
    setStatus(attendanceResult, result.message || 'Відвідування записано', 'success');
  } catch (error) {
    setStatus(attendanceResult, error.message, 'error');
  }
});

const setDefaultDate = () => {
  const now = new Date();
  now.setSeconds(0, 0);
  attendanceDate.value = new Date(now.getTime() - now.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
};

setDefaultDate();
renderSession();
