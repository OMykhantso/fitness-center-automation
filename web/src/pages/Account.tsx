import React, { useState, useEffect } from 'react';
import { CheckCircle, Home, LogOut } from 'lucide-react';

const Account: React.FC = () => {
  const [membershipData, setMembershipData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Отримати дані з localStorage
    const savedData = localStorage.getItem('membershipData');
    if (savedData) {
      setMembershipData(JSON.parse(savedData));
    }
    setLoading(false);
  }, []);

  const handleBackHome = () => {
    window.location.href = '/';
  };

  const getPlanDetails = (planType: string) => {
    const plans: { [key: string]: { name: string; price: string; color: string } } = {
      basic: { name: 'Базовий', price: '1200 грн/місяць', color: '#00ff87' },
      premium: { name: 'Преміум', price: '2000 грн/місяць', color: '#FFD700' },
      vip: { name: 'VIP', price: '3500 грн/місяць', color: '#FF3366' }
    };
    return plans[planType] || plans.basic;
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh', background: '#0a0a0a', color: '#fff' }}>
        <div>Завантаження...</div>
      </div>
    );
  }

  const plan = membershipData ? getPlanDetails(membershipData.plan) : getPlanDetails('basic');

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #0a0a0a 0%, #1a1a2e 100%)',
      color: '#fff',
      padding: '40px 20px',
      fontFamily: "'Segoe UI', Tahoma, Geneva, Verdana, sans-serif"
    }}>
      <div style={{ maxWidth: '600px', margin: '0 auto' }}>
        {/* Success Badge */}
        <div style={{
          display: 'flex',
          justifyContent: 'center',
          marginBottom: '40px'
        }}>
          <CheckCircle size={80} color="#00ff87" strokeWidth={1.5} />
        </div>

        {/* Success Message */}
        <h1 style={{
          fontSize: '32px',
          fontWeight: 'bold',
          textAlign: 'center',
          marginBottom: '10px',
          color: '#00ff87'
        }}>
          Оплата успішна!
        </h1>
        <p style={{
          fontSize: '16px',
          textAlign: 'center',
          color: '#aaa',
          marginBottom: '40px'
        }}>
          Ваш абонемент активовано
        </p>

        {/* Membership Details Card */}
        <div style={{
          background: 'rgba(255, 255, 255, 0.05)',
          border: `2px solid ${plan.color}`,
          borderRadius: '12px',
          padding: '30px',
          marginBottom: '30px',
          backdropFilter: 'blur(10px)'
        }}>
          <h2 style={{
            fontSize: '20px',
            marginBottom: '20px',
            color: plan.color,
            fontWeight: 'bold'
          }}>
            Ваш абонемент
          </h2>

          {membershipData && (
            <div style={{ marginBottom: '20px' }}>
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                marginBottom: '15px',
                paddingBottom: '15px',
                borderBottom: '1px solid rgba(255, 255, 255, 0.1)'
              }}>
                <span style={{ color: '#aaa' }}>ПІБ:</span>
                <span style={{ color: '#fff', fontWeight: '500' }}>{membershipData.fullName || 'N/A'}</span>
              </div>

              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                marginBottom: '15px',
                paddingBottom: '15px',
                borderBottom: '1px solid rgba(255, 255, 255, 0.1)'
              }}>
                <span style={{ color: '#aaa' }}>Email:</span>
                <span style={{ color: '#fff', fontWeight: '500' }}>{membershipData.email || 'N/A'}</span>
              </div>

              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                marginBottom: '15px',
                paddingBottom: '15px',
                borderBottom: '1px solid rgba(255, 255, 255, 0.1)'
              }}>
                <span style={{ color: '#aaa' }}>Телефон:</span>
                <span style={{ color: '#fff', fontWeight: '500' }}>{membershipData.phone || 'N/A'}</span>
              </div>
            </div>
          )}

          <div style={{
            background: 'rgba(0, 255, 135, 0.1)',
            border: '1px solid #00ff87',
            borderRadius: '8px',
            padding: '20px',
            marginTop: '20px'
          }}>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '10px'
            }}>
              <span style={{ fontSize: '16px', color: '#aaa' }}>План:</span>
              <span style={{ fontSize: '18px', fontWeight: 'bold', color: plan.color }}>
                {plan.name}
              </span>
            </div>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center'
            }}>
              <span style={{ fontSize: '16px', color: '#aaa' }}>Ціна:</span>
              <span style={{ fontSize: '20px', fontWeight: 'bold', color: '#00ff87' }}>
                {plan.price}
              </span>
            </div>
          </div>
        </div>

        {/* Benefits Message */}
        <div style={{
          background: 'rgba(255, 255, 255, 0.05)',
          borderRadius: '12px',
          padding: '20px',
          marginBottom: '30px',
          textAlign: 'center'
        }}>
          <p style={{ color: '#aaa', marginBottom: '10px', fontSize: '14px' }}>
            ✓ Ви отримаєте доступ до всіх переваг вашого плану
          </p>
          <p style={{ color: '#aaa', marginBottom: '10px', fontSize: '14px' }}>
            ✓ Завантажте мобільний додаток для реєстрації на заняття
          </p>
          <p style={{ color: '#aaa', fontSize: '14px' }}>
            ✓ Відвідуйте займатися в тренажерній залі з 6:00 до 23:00
          </p>
        </div>

        {/* Action Buttons */}
        <div style={{
          display: 'flex',
          gap: '15px',
          flexDirection: 'column'
        }}>
          <button
            onClick={handleBackHome}
            style={{
              background: 'linear-gradient(135deg, #00ff87 0%, #00cc6f 100%)',
              color: '#000',
              border: 'none',
              padding: '15px 30px',
              borderRadius: '8px',
              fontSize: '16px',
              fontWeight: 'bold',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '10px',
              transition: 'transform 0.2s ease'
            }}
            onMouseOver={(e) => {
              const target = e.target as HTMLButtonElement;
              target.style.transform = 'translateY(-2px)';
            }}
            onMouseOut={(e) => {
              const target = e.target as HTMLButtonElement;
              target.style.transform = 'translateY(0)';
            }}
          >
            <Home size={20} />
            На головну
          </button>

          <button
            onClick={() => window.location.href = '/'}
            style={{
              background: 'transparent',
              color: '#00ff87',
              border: '2px solid #00ff87',
              padding: '15px 30px',
              borderRadius: '8px',
              fontSize: '16px',
              fontWeight: 'bold',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '10px',
              transition: 'all 0.2s ease'
            }}
            onMouseOver={(e) => {
              const target = e.target as HTMLButtonElement;
              target.style.background = 'rgba(0, 255, 135, 0.1)';
            }}
            onMouseOut={(e) => {
              const target = e.target as HTMLButtonElement;
              target.style.background = 'transparent';
            }}
          >
            <LogOut size={20} />
            На сайт
          </button>
        </div>

        {/* Support Text */}
        <p style={{
          textAlign: 'center',
          marginTop: '30px',
          color: '#666',
          fontSize: '14px'
        }}>
          Якщо у вас виникли питання, зв'яжіться з нами: support@fitnesscentre.ua
        </p>
      </div>
    </div>
  );
};

export default Account;
