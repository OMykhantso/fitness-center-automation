import React, { useState, useEffect } from 'react';
import { Facebook, Instagram, Youtube, Music } from 'lucide-react';
import './Landing.css';

interface ClassSession {
  id: string;
  name: string;
  schedule: string;
  level: string;
  instructor: string;
  capacity: number;
  enrolled: number;
  time: string;
  duration: number;
  price?: number;
}

const DAYS_OF_WEEK = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд'];

const getTodayShortDay = (): string => {
  const today = new Date().getDay();
  const dayIndex = today === 0 ? 6 : today - 1;
  return DAYS_OF_WEEK[dayIndex];
};

const COLOR_MAP: Record<string, string> = {
  'Йога': '#34C759',
  'HIIT': '#FF3B30',
  'Pump': '#FF9500',
  'Бокс': '#FF3B30',
  'Пілатес': '#34C759',
  'Зумба': '#FF2D55',
};
const EMOJI_MAP: Record<string, string> = {
  'йога': '🧘',
  'hiit': '⚡',
  'body': '💪',
  'бокс': '🥊',
  'пілатес': '🧘‍♀️',
  'зумба': '💃',
};

const API_BASE = 'http://localhost:3000';

export default function Landing() {
  const [headerScrolled, setHeaderScrolled] = useState(false);
  const [scrollTop, setScrollTop] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loadHeroVideo, setLoadHeroVideo] = useState(false);
  const [selectedMembershipPlan, setSelectedMembershipPlan] = useState('');
  const [classes, setClasses] = useState<ClassSession[]>([]);
  const [loadingSchedule, setLoadingSchedule] = useState(true);
  const [selectedDay, setSelectedDay] = useState<string | null>(getTodayShortDay());
  const [showPaymentForm, setShowPaymentForm] = useState(false);
  const [membershipData, setMembershipData] = useState<any>(null);
  const [selectedPlanLabel, setSelectedPlanLabel] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');

  useEffect(() => {
    const handleScroll = () => {
      setHeaderScrolled(window.scrollY > 100);
      setScrollTop(window.scrollY > 100);
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const checkAuth = () => {
      const token = localStorage.getItem('token');
      setIsAuthenticated(Boolean(token));
    };

    checkAuth();
    window.addEventListener('storage', checkAuth);
    return () => window.removeEventListener('storage', checkAuth);
  }, []);

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) {
      setLoadHeroVideo(false);
      return;
    }

    const timer = window.setTimeout(() => setLoadHeroVideo(true), 1200);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const fetchClasses = async () => {
      try {
        setLoadingSchedule(true);
        const response = await fetch('http://localhost:3000/api/classes');
        if (!response.ok) throw new Error('Failed to fetch classes');
        const data = await response.json();
        // API возвращает { classes, total }
        setClasses(data.classes || data || []);
      } catch (error) {
        console.error('Error fetching classes:', error);
        setClasses([]);
      } finally {
        setLoadingSchedule(false);
      }
    };

    fetchClasses();
    
    // Оновлюємо розклад щожвилини для отримання змін з адмін панелі
    const interval = setInterval(fetchClasses, 60000); // 1 хвилина
    return () => clearInterval(interval);
  }, []);

  const openModal = (type: string) => {
    const modal = document.getElementById(`${type}Modal`);
    if (modal) {
      modal.classList.add('active');
      document.body.style.overflow = 'hidden';
    }
  };

  const closeModal = (type: string) => {
    const modal = document.getElementById(`${type}Modal`);
    if (modal) {
      modal.classList.remove('active');
      document.body.style.overflow = 'auto';
    }
  };

  const resetPaymentFields = () => {
    setCardNumber('');
    setCardExpiry('');
    setCardCvv('');
  };

  const parseSchedule = (classes: ClassSession[]): ScheduledClass[] => {
    const scheduled: ScheduledClass[] = [];
    
    classes.forEach((cls) => {
      // Парсимо дні "Пн,Ср,Пт" або "Пн, Ср, Пт 07:00"
      let scheduleStr = cls.schedule;
      // Видалити час з кінця, якщо є
      scheduleStr = scheduleStr.replace(/\s\d{2}:\d{2}$/, '');
      
      const days = scheduleStr.split(',').map(d => d.trim());
      
      days.forEach((dayShort) => {
        const emoji = Object.entries(EMOJI_MAP).find(([key]) => 
          cls.name.toLowerCase().includes(key)
        )?.[1] || '📌';
        
        const color = Object.entries(COLOR_MAP).find(([key]) =>
          cls.name.includes(key)
        )?.[1] || '#FF3B30';

        scheduled.push({
          time: cls.time,
          day: dayShort,
          title: `${emoji} ${cls.name}`,
          trainer: cls.instructor,
          duration: `${cls.duration} хв`,
          spots: cls.capacity - cls.enrolled,
          level: cls.level,
          color: color,
        });
      });
    });

    // Сортуємо за днями та часом
    return scheduled.sort((a, b) => {
      const dayA = DAYS_OF_WEEK.indexOf(a.day);
      const dayB = DAYS_OF_WEEK.indexOf(b.day);
      if (dayA !== dayB) return dayA - dayB;
      return a.time.localeCompare(b.time);
    });
  };

  interface ScheduledClass {
    time: string;
    day: string;
    title: string;
    trainer: string;
    duration: string;
    spots: number;
    level: string;
    color: string;
  }

  const openMembershipModal = (plan: string) => {
    setSelectedMembershipPlan(plan);
    const planLabels: { [key: string]: string } = {
      basic: 'Базовий - 1200 грн/місяць',
      premium: 'Преміум - 2000 грн/місяць',
      vip: 'VIP - 3500 грн/місяць'
    };
    setSelectedPlanLabel(planLabels[plan] || '');
    openModal('membership');
  };

  const handleFormSubmit = (e: React.FormEvent, type: string) => {
    e.preventDefault();
    
    if (type === 'membership') {
      // Зберегти дані абонемента та показати форму оплати
      const formData = new FormData(e.target as HTMLFormElement);
      setMembershipData({
        name: String(formData.get('name') || '').trim(),
        phone: String(formData.get('phone') || '').trim(),
        email: String(formData.get('email') || '').trim(),
        password: String(formData.get('password') || ''),
        plan: selectedMembershipPlan,
      });
      resetPaymentFields();
      setShowPaymentForm(true);
    } else {
      alert('Дякуємо! Наш менеджер зв\'яжеться з вами найближчим часом.');
      closeModal(type);
      (e.target as HTMLFormElement).reset();
    }
  };

  const handlePayment = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const formData = new FormData(e.currentTarget);
    const rawExpiry = String(formData.get('cardExpiry') || '').trim();
    const expiryMatch = rawExpiry.match(/^(0[1-9]|1[0-2])\/(\d{2}|\d{4})$/);

    if (!expiryMatch) {
      alert('Невірний термін дії картки. Використайте формат MM/YY.');
      return;
    }

    const month = Number(expiryMatch[1]);
    let year = Number(expiryMatch[2]);
    if (year < 100) {
      year += 2000;
    }

    // Картка дійсна до кінця вказаного місяця
    const expiryDate = new Date(year, month, 0, 23, 59, 59, 999);
    if (Number.isNaN(expiryDate.getTime()) || expiryDate < new Date()) {
      alert('Термін дії картки минув. Перевірте місяць та рік.');
      return;
    }

    if (!membershipData?.password) {
      alert('Додайте пароль у попередній формі абонемента.');
      return;
    }

    const createUserAndPurchase = async () => {
      const response = await fetch(`${API_BASE}/api/auth/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: membershipData.name,
          email: membershipData.email,
          phone: membershipData.phone,
          password: membershipData.password,
          membershipType: selectedMembershipPlan,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || 'Не вдалося створити користувача');
      }

      return response.json();
    };

    createUserAndPurchase()
      .then((data) => {
        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify(data.user));
        localStorage.setItem('membershipData', JSON.stringify({
          fullName: membershipData.name,
          email: membershipData.email,
          phone: membershipData.phone,
          plan: selectedMembershipPlan,
        }));

        alert('Дякуємо за покупку абонемента! Користувача створено в базі.');

        setShowPaymentForm(false);
        resetPaymentFields();
        closeModal('membership');
        setIsAuthenticated(true);
        window.location.href = '/client/dashboard';
      })
      .catch((error) => {
        alert(error.message || 'Не вдалося створити користувача');
      });
  };

  return (
    <>
      {/* Header */}
      <header className={`header ${headerScrolled ? 'scrolled' : ''}`} id="header">
        <div className="nav-container">
          <div className="logo">ELITE FITNESS</div>
          <nav>
            <ul className="nav-menu">
              <li><a href="#home">Головна</a></li>
              <li><a href="#features">Переваги</a></li>
              <li><a href="#gallery">Галерея</a></li>
              <li><a href="#membership">Абонементи</a></li>
              <li><a href="#schedule">Розклад</a></li>
              <li><a href="#trainers">Тренери</a></li>
              {isAuthenticated ? (
                <li><a href="/client/dashboard" className="btn-primary" style={{ textDecoration: 'none', display: 'inline-block' }}>Кабінет</a></li>
              ) : (
                <>
                  <li><a href="/client/login" style={{ color: '#64748b', textDecoration: 'none' }}>Вхід</a></li>
                </>
              )}
            </ul>
          </nav>
        </div>
      </header>

      {/* Hero Section */}
      <section className="hero" id="home">
        <video
          className="hero-video"
          autoPlay
          muted
          loop
          playsInline
          preload="none"
          poster="/assets/hero/hero-1600.webp"
          aria-hidden="true"
        >
          {loadHeroVideo && (
            <source src="https://videos.pexels.com/video-files/4761426/4761426-uhd_2560_1440_30fps.mp4" type="video/mp4" />
          )}
        </video>
        <div className="hero-overlay"></div>
        <div className="hero-content">
          <div className="hero-subtitle">Твій шлях до досконалості</div>
          <h1 className="hero-title">ПЕРЕТВОРИ СВОЄ ТІЛО</h1>
          <p className="hero-description">
            Приєднуйся до найсучаснішого фітнес-центру міста. Професійні тренери, преміум обладнання та безмежна мотивація чекають на тебе
          </p>
          <div className="hero-buttons">
            <button className="btn-secondary" onClick={() => openModal('tour')}>Віртуальний тур</button>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="features" id="features">
        <div className="section-header">
          <div className="section-subtitle">Чому обирають нас</div>
          <h2 className="section-title">Преміум можливості</h2>
          <p className="section-description">Все, що вам потрібно для досягнення своїх фітнес-цілей в одному місці</p>
        </div>
        <div className="features-grid">
          {[
            { 
              icon: '💪', 
              title: 'Сучасне обладнання', 
              desc: 'Найновіше професійне обладнання від провідних світових брендів',
              highlight: true
            },
            { 
              icon: '🎓', 
              title: 'Професійні тренери', 
              desc: 'Команда сертифікованих тренерів з великим досвідом' 
            },
            { 
              icon: '👥', 
              title: 'Групові заняття', 
              desc: 'Понад 50 різних класів щотижня для всіх рівнів' 
            },

            { 
              icon: '🥗', 
              title: 'Здорове харчування', 
              desc: 'Бар з протеїновими коктейлями та органічними снеками' 
            },
            { 
              icon: '📱', 
              title: 'Мобільний додаток', 
              desc: '24/7 запис на тренування та моніторинг прогресу' 
            },
            { 
              icon: '📊', 
              title: 'Аналітика', 
              desc: 'Детальний аналіз вашого прогресу та статистики' 
            },
          ].map((feature, idx) => (
            <div key={idx} className={`feature-card ${feature.highlight ? 'highlight' : ''}`}>
              <div className="feature-icon">{feature.icon}</div>
              <h3 className="feature-title">{feature.title}</h3>
              <p className="feature-description">{feature.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Gallery Section */}
      <section className="gallery" id="gallery">
        <div className="section-header">
          <div className="section-subtitle">Наш простір</div>
          <h2 className="section-title">Відчуй атмосферу</h2>
        </div>
        <div className="gallery-grid">
          {[
            { img: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=800&h=600&fit=crop', title: 'Тренажерна зала', icon: '💪' },
            { img: 'https://images.unsplash.com/photo-1540497077202-7c8a3999166f?w=800&h=600&fit=crop', title: 'Кардіо зона', icon: '❤️' },
            { img: 'https://images.unsplash.com/photo-1518611012118-696072aa579a?w=800&h=600&fit=crop', title: 'Студія групових занять', icon: '👥' },
            { img: 'https://images.unsplash.com/photo-1545205597-3d9d02c29597?w=800&h=600&fit=crop', title: 'Йога зал', icon: '🧘' },
            { img: 'https://images.unsplash.com/photo-1571902943202-507ec2618e8f?w=800&h=600&fit=crop', title: 'Роздягальні', icon: '🚪' },
          ].map((item, idx) => (
            <div key={idx} className="gallery-item">
              <img
                src={item.img}
                alt={item.title}
                loading="lazy"
                decoding="async"
                width={800}
                height={600}
              />
              <div className="gallery-overlay">
                <div className="gallery-icon">{item.icon}</div>
                <div className="gallery-title">{item.title}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Membership Section */}
      <section className="membership" id="membership">
        <div className="section-header">
          <div className="section-subtitle">Обери свій план</div>
          <h2 className="section-title">Абонементи</h2>
          <p className="section-description">Вибери найкращий план, що відповідає твоїм цілям</p>
        </div>
        <div className="membership-grid">
          {[
            {
              value: 'basic',
              title: 'Базовий',
              price: '1200',
              period: 'місяць',
              featured: false,
              icon: '💪',
              features: [
                '✓ Доступ до тренажерної зали 24/7',
                '✓ Безлімітні відвідування',
                '✓ Роздягальні та душові',
                '✓ WiFi в залі',
                '✓ Мобільний додаток',
                '✓ Зберігання речей'
              ],
              cta: 'Розпочати'
            },
            {
              value: 'premium',
              title: 'Преміум',
              price: '2000',
              period: 'місяць',
              featured: true,
              badge: 'Найпопулярніший',
              icon: '⭐',
              features: [
                '✓ Все з плану Базовий',
                '✓ Групові заняття (50+ класів)',
                '✓ 4 персональних тренування',

                '✓ Знижка в барі 20%',
                '✓ Консультація нутриціолога'
              ],
              cta: 'Обрати план'
            },
            {
              value: 'vip',
              title: 'VIP',
              price: '3500',
              period: 'місяць',
              featured: false,
              icon: '👑',
              features: [
                '✓ Все з плану Преміум',
                '✓ 8 персональних тренувань',
                '✓ Індивідуальна програма',
                '✓ Приоритетний запис на класи',
                '✓ VIP роздягальня'
              ],
              cta: 'Стати VIP'
            },
          ].map((plan, idx) => (
            <div key={idx} className={`membership-card ${plan.featured ? 'featured' : ''}`}>
              {plan.badge && <div className="membership-badge">{plan.badge}</div>}
              <div className="membership-icon">{plan.icon}</div>
              <h3 className="membership-title">{plan.title}</h3>
              <div className="membership-price">
                <span className="price-value">{plan.price}₴</span>
                <span className="price-period">/{plan.period}</span>
              </div>
              <ul className="membership-features">
                {plan.features.map((feature, i) => (
                  <li key={i}>{feature}</li>
                ))}
              </ul>
              <button
                className={`btn-${plan.featured ? 'primary' : 'secondary'}`}
                style={{ width: '100%', marginTop: 'auto' }}
                onClick={() => openMembershipModal(plan.value)}
              >
                {plan.cta}
              </button>
            </div>
          ))}
        </div>
        <div className="membership-note">
          <p>💡 Всі абонементи включають доступ до мобільного додатку з AI-тренером та аналітикою прогресу</p>
        </div>
      </section>

      {/* Schedule Section */}
      <section className="schedule" id="schedule">
        <div className="section-header">
          <div className="section-subtitle">Планируй тренування</div>
          <h2 className="section-title">Розклад занять</h2>
          <p className="section-description">Вибери зручний час та клас для тебе</p>
        </div>

        {/* Day selector buttons */}
        <div style={{ display: 'flex', gap: '10px', marginBottom: '40px', justifyContent: 'center', flexWrap: 'wrap' }}>
          {DAYS_OF_WEEK.map(day => (
            <button
              key={day}
              onClick={() => setSelectedDay(day)}
              style={{
                padding: '10px 18px',
                borderRadius: '25px',
                border: selectedDay === day ? 'none' : '1px solid rgba(0,255,135,0.3)',
                background: selectedDay === day ? 'linear-gradient(135deg, #00ff87, #00cc6a)' : 'transparent',
                color: selectedDay === day ? '#0a0a0a' : '#00ff87',
                fontWeight: selectedDay === day ? '600' : '500',
                cursor: 'pointer',
                transition: 'all 0.3s ease',
                fontSize: '14px',
                fontFamily: "'Montserrat', sans-serif",
              }}
            >
              {day}
            </button>
          ))}
        </div>

        <div className="schedule-grid">
          {loadingSchedule ? (
            <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '40px' }}>
              <p>Завантаження розкладу...</p>
            </div>
          ) : parseSchedule(classes).filter(s => !selectedDay || s.day === selectedDay).length > 0 ? (
            parseSchedule(classes).filter(s => !selectedDay || s.day === selectedDay).map((session, idx) => (
              <div key={idx} className="schedule-card" style={{ borderLeftColor: session.color }}>
                <div className="schedule-time">
                  <div className="schedule-hour">{session.time}</div>
                  <div className="schedule-day">{session.day}</div>
                </div>
                <div className="schedule-info">
                  <h3 className="schedule-title">{session.title}</h3>
                  <div className="schedule-details">
                    <span className="detail">👤 {session.trainer}</span>
                    <span className="detail">⏱️ {session.duration}</span>
                  </div>
                  <div className="schedule-level">
                    <span className="level-badge">{session.level}</span>
                  </div>
                </div>
                <div className="schedule-action">
                  <div className="schedule-spots">
                    <span className="spots-number">{session.spots}</span>
                    <span className="spots-text">вільних</span>
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '40px' }}>
              <p>{selectedDay ? `Немає занять у ${selectedDay}. Виберіть інший день` : 'Немає доступних занять. Спробуйте пізніше'}</p>
            </div>
          )}
        </div>
        <div className="schedule-footer">
          <p>📅 Розклад оновлюється кожні 2 тижні • 🔔 Отримуй сповіщення про нові класи в додатку</p>
        </div>
      </section>

      {/* Trainers Section */}
      <section className="trainers" id="trainers">
        <div className="section-header">
          <div className="section-subtitle">Наша команда</div>
          <h2 className="section-title">Професійні тренери</h2>
        </div>
        <div className="trainers-grid">
          {[
            {
              img: 'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?w=600&h=800&fit=crop',
              name: 'Дмитро Петренко',
              specialty: 'HIIT & CrossFit',
              bio: 'Майстер спорту з легкої атлетики. 8 років досвіду.'
            },
            {
              img: 'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?w=600&h=800&fit=crop',
              name: 'Олена Коваль',
              specialty: 'Йога & Пілатес',
              bio: 'Сертифікований інструктор йоги (RYT-500). Практикує 12 років.'
            },
            {
              img: 'https://images.unsplash.com/photo-1567013127542-490d757e51fc?w=600&h=800&fit=crop',
              name: 'Марія Сидоренко',
              specialty: 'Body Sculpt',
              bio: 'КМС з бодібілдингу. 6 років досвіду.'
            },
            {
              img: 'https://images.unsplash.com/photo-1566753323558-f4e0952af115?w=600&h=800&fit=crop',
              name: 'Андрій Кличко',
              specialty: 'Бокс & MMA',
              bio: 'Майстер спорту з боксу. 10 років на рингу.'
            },
          ].map((trainer, idx) => (
            <div key={idx} className="trainer-card">
              <img
                src={trainer.img}
                alt={trainer.name}
                className="trainer-image"
                loading="lazy"
                decoding="async"
                width={600}
                height={800}
              />
              <div className="trainer-overlay">
                <h3 className="trainer-name">{trainer.name}</h3>
                <div className="trainer-specialty">{trainer.specialty}</div>
                <p className="trainer-bio">{trainer.bio}</p>
                <div className="trainer-social">
                  <a href="#" title="Instagram">📷</a>
                  <a href="#" title="Facebook">f</a>
                  <a href="#" title="YouTube">▶️</a>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Stats Section */}
      <section className="stats">
        <div className="stats-grid">
          {[
            { number: '5000+', label: 'Щасливих клієнтів' },
            { number: '25+', label: 'Професійних тренерів' },
            { number: '50+', label: 'Класів щотижня' },
            { number: '8', label: 'Років досвіду' },
          ].map((stat, idx) => (
            <div key={idx} className="stat-item">
              <div className="stat-number">{stat.number}</div>
              <div className="stat-label">{stat.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="footer">
        <div className="footer-content">
          <div className="footer-section">
            <h3>ELITE FITNESS</h3>
            <p>Твій шлях до досконалості починається тут. Приєднуйся до нашої сім'ї!</p>
            <div className="footer-social">
              <a href="#" className="social-icon" aria-label="Facebook">
                <Facebook size={20} />
              </a>
              <a href="#" className="social-icon" aria-label="Instagram">
                <Instagram size={20} />
              </a>
              <a href="#" className="social-icon" aria-label="YouTube">
                <Youtube size={20} />
              </a>
              <a href="#" className="social-icon" aria-label="TikTok">
                <Music size={20} />
              </a>
            </div>
          </div>
          <div className="footer-section">
            <h3>Швидкі посилання</h3>
            <a href="#features">Переваги</a>
            <a href="#membership">Абонементи</a>
            <a href="#schedule">Розклад</a>
            <a href="#trainers">Тренери</a>
          </div>
          <div className="footer-section">
            <h3>Контакти</h3>
            <p>📍 вул. Спортивна 15, Київ</p>
            <p>☎️ +380 67 123 4567</p>
            <p>✉️ info@elitefitness.ua</p>
            <p>🕒 Пн-Нд: 06:00 - 23:00</p>
          </div>
        </div>
        <div className="footer-bottom">
          <p>&copy; 2026 Elite Fitness. Всі права захищені.</p>
        </div>
      </footer>

      {/* Scroll to top button */}
      {scrollTop && (
        <button
          className="scroll-top"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="Прокрутити догори"
          type="button"
        >
          ↑
        </button>
      )}

      {/* Modals */}
      <div className="modal" id="signupModal">
        <div className="modal-content">
          <span className="modal-close" onClick={() => closeModal('signup')}>&times;</span>
          <h2>Безкоштовне тренування</h2>
          <form onSubmit={(e) => handleFormSubmit(e, 'signup')}>
            <div className="form-group">
              <label>Ім'я</label>
              <input type="text" placeholder="Введіть ваше ім'я" required />
            </div>
            <div className="form-group">
              <label>Телефон</label>
              <input type="tel" placeholder="+380" required />
            </div>
            <div className="form-group">
              <label>Email</label>
              <input type="email" placeholder="your@email.com" required />
            </div>
            <div className="form-group">
              <label>Бажана дата</label>
              <input type="date" required />
            </div>
            <button type="submit" className="btn-submit">Отримати безкоштовне тренування</button>
          </form>
        </div>
      </div>

      <div className="modal" id="membershipModal">
        <div className="modal-content">
          <span className="modal-close" onClick={() => { closeModal('membership'); setShowPaymentForm(false); resetPaymentFields(); }}>&times;</span>
          <h2>{showPaymentForm ? 'Форма оплати' : 'Купити абонемент'}</h2>
          
          {!showPaymentForm ? (
            <form onSubmit={(e) => handleFormSubmit(e, 'membership')}>
              <div className="form-group">
                <label>Ім'я та Прізвище</label>
                <input type="text" name="name" placeholder="Іван Іваненко" required />
              </div>
              <div className="form-group">
                <label>Телефон</label>
                <input 
                  type="tel" 
                  name="phone"
                  placeholder="+380 XX XXX XXXX" 
                  pattern="(\+)?380\s?\d{2}\s?\d{3}\s?\d{4}"
                  maxLength={12}
                  title="Введіть номер у форматі: +380 XX XXX XXXX або 380 XX XXX XXXX"
                  required 
                />
              </div>
              <div className="form-group">
                <label>Email</label>
                <input type="email" name="email" placeholder="your@email.com" required />
              </div>
              <div className="form-group">
                <label>Пароль</label>
                <input type="password" name="password" placeholder="Створіть пароль для входу" minLength={6} autoComplete="new-password" required />
              </div>
              <div className="form-group">
                <label>Ваш обраний тариф</label>
                <input type="text" value={selectedPlanLabel} readOnly />
                <input type="hidden" value={selectedMembershipPlan} name="membershipPlan" />
              </div>
              <button type="submit" className="btn-submit">Перейти до оплати →</button>
            </form>
          ) : (
            <form onSubmit={handlePayment} autoComplete="off">
              <div className="form-group">
                <label>Сума до оплати</label>
                <input 
                  type="text" 
                  value={selectedMembershipPlan === 'basic' ? '1200 грн' : selectedMembershipPlan === 'premium' ? '2000 грн' : '3500 грн'} 
                  readOnly 
                  style={{ fontWeight: 'bold', fontSize: '16px', color: '#00ff87' }}
                />
              </div>
              <div className="form-group">
                <label>Номер карти</label>
                <input 
                  type="text" 
                  name="cardNumber"
                  autoComplete="cc-number"
                  placeholder="XXXX XXXX XXXX XXXX" 
                  maxLength={19}
                  title="Введіть номер карти"
                  value={cardNumber}
                  onInput={(e) => {
                    const input = e.target as HTMLInputElement;
                    let value = input.value.replace(/\s/g, '');
                    value = value.replace(/\D/g, '').slice(0, 16);
                    let formatted = '';
                    for (let i = 0; i < value.length; i++) {
                      if (i > 0 && i % 4 === 0) formatted += ' ';
                      formatted += value[i];
                    }
                    setCardNumber(formatted);
                  }}
                  required 
                />
              </div>
              <div className="form-group">
                <label>Строк дії (MM/YY)</label>
                <input 
                  type="text" 
                  name="cardExpiry"
                  autoComplete="cc-exp"
                  placeholder="MM/YY" 
                  maxLength={5}
                  pattern="^(0[1-9]|1[0-2])\/(\d{2})$"
                  title="Формат: MM/YY, де MM від 01 до 12"
                  value={cardExpiry}
                  onInput={(e) => {
                    const input = e.target as HTMLInputElement;
                    let value = input.value.replace(/\D/g, '');

                    if (value.length >= 1) {
                      const firstDigit = Number(value[0]);
                      if (firstDigit > 1) {
                        value = `0${value[0]}${value.slice(1)}`;
                      }
                    }

                    if (value.length >= 2) {
                      let mm = value.slice(0, 2);
                      const month = Number(mm);
                      if (month < 1) mm = '01';
                      if (month > 12) mm = '12';
                      value = mm + '/' + value.slice(2, 4);
                    }
                    setCardExpiry(value);
                  }}
                  required 
                />
              </div>
              <div className="form-group">
                <label>CVV</label>
                <input 
                  type="password" 
                  name="cardCvv"
                  autoComplete="cc-csc"
                  placeholder="XXX" 
                  maxLength={3}
                  title="3 цифри"
                  value={cardCvv}
                  onInput={(e) => {
                    const input = e.target as HTMLInputElement;
                    setCardCvv(input.value.replace(/\D/g, '').slice(0, 3));
                  }}
                  required 
                />
              </div>
              <button type="submit" className="btn-submit">Оплатити</button>
              <button 
                type="button" 
                onClick={() => { setShowPaymentForm(false); resetPaymentFields(); }}
                style={{ marginTop: '10px', background: 'transparent', border: '1px solid #00ff87', color: '#00ff87' }}
              >
                Назад
              </button>
            </form>
          )}
        </div>
      </div>

      <div className="modal" id="bookModal">
        <div className="modal-content">
          <span className="modal-close" onClick={() => closeModal('book')}>&times;</span>
          <h2>Запис на заняття</h2>
          <form onSubmit={(e) => handleFormSubmit(e, 'book')}>
            <div className="form-group">
              <label>Ім'я</label>
              <input type="text" placeholder="Ваше ім'я" required />
            </div>
            <div className="form-group">
              <label>Телефон</label>
              <input 
                type="tel" 
                placeholder="+380 XX XXX XXXX" 
                pattern="(\+)?380\s?\d{2}\s?\d{3}\s?\d{4}"
                maxLength={12}
                title="Введіть номер у форматі: +380 XX XXX XXXX або 380 XX XXX XXXX"
                required 
              />
            </div>
            <div className="form-group">
              <label>Номер абонементу</label>
              <input type="text" placeholder="№12345" required />
            </div>
            <div className="form-group">
              <label>Заняття</label>
              <select required>
                <option value="">Оберіть заняття</option>
                <option value="yoga">Ранкова Йога - 07:00</option>
                <option value="hiit">HIIT Training - 09:00</option>
                <option value="pump">Body Pump - 18:00</option>
                <option value="box">Бокс - 19:30</option>
              </select>
            </div>
            <button type="submit" className="btn-submit">Підтвердити запис</button>
          </form>
        </div>
      </div>

      <div className="modal" id="tourModal">
        <div className="modal-content">
          <span className="modal-close" onClick={() => closeModal('tour')}>&times;</span>
          <h2>Віртуальний тур по залу</h2>
          
          {/* Video Tour */}
          <div style={{ borderRadius: '12px', overflow: 'hidden', boxShadow: '0 10px 30px rgba(0,0,0,0.3)' }}>
            <video 
              controls 
              style={{ width: '100%', display: 'block' }}
              poster="/assets/hero/hero-1600.webp"
            >
              <source src="/assets/videos/gym-tour.mp4" type="video/mp4" />
              Ваш браузер не підтримує відео.
            </video>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes slideUp { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes fadeInUp { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes bounce { 0%, 80%, 100% { transform: translateY(0); } 40% { transform: translateY(-5px); } }
      `}</style>
    </>
  );
}
