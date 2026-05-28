import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { User, Mail, Lock, Phone, Dumbbell } from 'lucide-react';
import axios from 'axios';
import '../pages/Landing.css';

export default function Register() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    const nextValue = name === 'phone'
      ? value.replace(/\D/g, '').slice(0, 12)
      : value;

    setFormData({
      ...formData,
      [name]: nextValue,
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const response = await axios.post('http://localhost:3000/api/auth/register', formData);
      const { token, user } = response.data;
      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(user));
      navigate('/client/dashboard');
    } catch (error: any) {
      alert(error.response?.data?.error || 'Помилка реєстрації');
    }
  };

  return (
    <div style={{ minHeight: '100vh', background: '#0a0a0a', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '40px 20px' }}>
      <div style={{ maxWidth: '500px', width: '100%' }}>
        <div style={{ textAlign: 'center', marginBottom: '40px' }}>
          <Link to="/" style={{ display: 'inline-flex', alignItems: 'center', gap: '12px', marginBottom: '30px', textDecoration: 'none' }}>
            <div style={{ padding: '8px', background: 'linear-gradient(135deg, #00ff87, #00cc6a)', borderRadius: '12px' }}>
              <Dumbbell style={{ width: '28px', height: '28px', color: '#0a0a0a' }} />
            </div>
            <span style={{ fontSize: '28px', fontWeight: '900', color: '#00ff87', letterSpacing: '2px' }}>
              ELITE FITNESS
            </span>
          </Link>
          <h1 style={{ fontSize: '36px', fontWeight: '900', color: '#fff', marginBottom: '12px', textTransform: 'uppercase' }}>Реєстрація</h1>
          <p style={{ color: '#b0b0b0', fontSize: '16px' }}>Створіть свій обліковий запис</p>
        </div>

        <div style={{ background: 'rgba(26, 26, 26, 0.95)', backdropFilter: 'blur(20px)', borderRadius: '20px', border: '1px solid rgba(0, 255, 135, 0.2)', padding: '40px', boxShadow: '0 20px 60px rgba(0, 255, 135, 0.1)' }}>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label style={{ display: 'block', fontSize: '14px', fontWeight: '600', color: '#b0b0b0', marginBottom: '8px' }}>
                Повне ім'я
              </label>
              <div style={{ position: 'relative' }}>
                <User style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', width: '20px', height: '20px', color: '#666' }} />
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  style={{ width: '100%', background: '#1a1a1a', border: '2px solid #2a2a2a', borderRadius: '12px', paddingLeft: '48px', paddingRight: '16px', paddingTop: '14px', paddingBottom: '14px', color: '#fff', fontSize: '16px', transition: 'all 0.3s' }}
                  placeholder="Введіть ваше ім'я"
                  required
                  onFocus={(e) => e.target.style.borderColor = '#00ff87'}
                  onBlur={(e) => e.target.style.borderColor = '#2a2a2a'}
                />
              </div>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '14px', fontWeight: '600', color: '#b0b0b0', marginBottom: '8px' }}>
                Email
              </label>
              <div style={{ position: 'relative' }}>
                <Mail style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', width: '20px', height: '20px', color: '#666' }} />
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  style={{ width: '100%', background: '#1a1a1a', border: '2px solid #2a2a2a', borderRadius: '12px', paddingLeft: '48px', paddingRight: '16px', paddingTop: '14px', paddingBottom: '14px', color: '#fff', fontSize: '16px', transition: 'all 0.3s' }}
                  placeholder="your@email.com"
                  required
                  onFocus={(e) => e.target.style.borderColor = '#00ff87'}
                  onBlur={(e) => e.target.style.borderColor = '#2a2a2a'}
                />
              </div>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '14px', fontWeight: '600', color: '#b0b0b0', marginBottom: '8px' }}>
                Телефон
              </label>
              <div style={{ position: 'relative' }}>
                <Phone style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', width: '20px', height: '20px', color: '#666' }} />
                <input
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  inputMode="numeric"
                  pattern="\d{12}"
                  maxLength={12}
                  style={{ width: '100%', background: '#1a1a1a', border: '2px solid #2a2a2a', borderRadius: '12px', paddingLeft: '48px', paddingRight: '16px', paddingTop: '14px', paddingBottom: '14px', color: '#fff', fontSize: '16px', transition: 'all 0.3s' }}
                  placeholder="+380..."
                  required
                  onFocus={(e) => e.target.style.borderColor = '#00ff87'}
                  onBlur={(e) => e.target.style.borderColor = '#2a2a2a'}
                />
              </div>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '14px', fontWeight: '600', color: '#b0b0b0', marginBottom: '8px' }}>
                Пароль
              </label>
              <div style={{ position: 'relative' }}>
                <Lock style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', width: '20px', height: '20px', color: '#666' }} />
                <input
                  type="password"
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  style={{ width: '100%', background: '#1a1a1a', border: '2px solid #2a2a2a', borderRadius: '12px', paddingLeft: '48px', paddingRight: '16px', paddingTop: '14px', paddingBottom: '14px', color: '#fff', fontSize: '16px', transition: 'all 0.3s' }}
                  placeholder="Введіть пароль"
                  required
                  onFocus={(e) => e.target.style.borderColor = '#00ff87'}
                  onBlur={(e) => e.target.style.borderColor = '#2a2a2a'}
                />
              </div>
            </div>

            <button
              type="submit"
              style={{ width: '100%', background: 'linear-gradient(135deg, #00ff87, #00cc6a)', color: '#0a0a0a', borderRadius: '12px', padding: '16px', fontSize: '18px', fontWeight: '700', border: 'none', cursor: 'pointer', transition: 'all 0.3s', textTransform: 'uppercase', letterSpacing: '1px' }}
              onMouseOver={(e) => e.currentTarget.style.transform = 'translateY(-2px)'}
              onMouseOut={(e) => e.currentTarget.style.transform = 'translateY(0)'}
            >
              Зареєструватися
            </button>
          </form>

          <div style={{ marginTop: '24px', textAlign: 'center' }}>
            <p style={{ color: '#b0b0b0' }}>
              Вже маєте акаунт?{' '}
              <Link to="/client/login" style={{ color: '#00ff87', textDecoration: 'none', fontWeight: '600', transition: 'opacity 0.3s' }}
                onMouseOver={(e) => e.currentTarget.style.opacity = '0.8'}
                onMouseOut={(e) => e.currentTarget.style.opacity = '1'}>
                Увійти
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
