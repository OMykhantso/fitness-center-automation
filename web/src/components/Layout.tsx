import { Outlet, Link, useLocation } from 'react-router-dom';
import { Dumbbell, Users, Calendar, LogIn, Menu, X, ChevronDown } from 'lucide-react';
import { useState } from 'react';

export default function Layout() {
  const [isOpen, setIsOpen] = useState(false);
  const [userMenu, setUserMenu] = useState(false);
  const location = useLocation();

  const links = [
    { path: '/admin', label: 'Панель керування', icon: Dumbbell },
    { path: '/admin/members', label: 'Члени', icon: Users },
    { path: '/admin/classes', label: 'Заняття', icon: Calendar },
    { path: '/admin/management', label: '⚙️ Адміністрація', icon: Dumbbell },
  ];

  const isActive = (path: string) => {
    return location.pathname === path;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0a0a0a] via-[#0d0d0d] to-[#0a0a0a]">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-[#0d0d0d]/80 backdrop-blur-xl border-b border-[rgba(255,255,255,0.07)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            {/* Logo */}
            <Link to="/" className="flex items-center space-x-3 group flex-shrink-0">
              <div className="p-2 bg-gradient-to-br from-blue-500 via-blue-600 to-cyan-600 rounded-xl group-hover:shadow-xl group-hover:shadow-blue-500/30 transition-all duration-300">
                <Dumbbell className="w-6 h-6 text-white" />
              </div>
              <div className="hidden sm:block">
                <div className="text-lg font-bold bg-gradient-to-r from-[#00ff87] to-cyan-400 bg-clip-text text-transparent">FitCenter</div>
                <div className="text-xs text-slate-400">Management System</div>
              </div>
            </Link>

            {/* Desktop Navigation */}
            <nav className="hidden lg:flex items-center space-x-1">
              {links.map((link) => {
                const Icon = link.icon;
                const active = isActive(link.path);
                return (
                  <Link
                    key={link.path}
                    to={link.path}
                    className={`px-4 py-2 rounded-lg flex items-center space-x-2 transition-all duration-200 font-medium text-sm ${
                      active
                        ? 'bg-gradient-to-r from-[#00ff87] to-[#00cc6f] text-[#0a0a0a] shadow-lg shadow-[#00ff87]/30'
                        : 'text-slate-300 hover:bg-[rgba(255,255,255,0.06)] hover:text-white'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{link.label}</span>
                  </Link>
                );
              })}
            </nav>

            {/* User Menu & Mobile */}
            <div className="flex items-center space-x-4">
              <div className="relative">
                <button 
                  onClick={() => setUserMenu(!userMenu)}
                  className="hidden sm:inline-flex items-center space-x-2 px-4 py-2 rounded-lg bg-[rgba(255,255,255,0.06)] hover:bg-[rgba(255,255,255,0.10)] text-slate-300 hover:text-white transition-all"
                >
                  <span className="text-sm font-medium">Профіль</span>
                  <ChevronDown className="w-4 h-4" />
                </button>

                {userMenu && (
                  <div className="absolute right-0 mt-2 w-48 bg-[#0d0d0d] rounded-lg border border-[rgba(255,255,255,0.07)] shadow-xl z-50">
                    <Link
                      to="/"
                      className="block px-4 py-2 text-sm text-slate-300 hover:bg-[rgba(255,255,255,0.06)] hover:text-white rounded-t-lg"
                      onClick={() => setUserMenu(false)}
                    >
                      На головну
                    </Link>
                    <button
                      onClick={() => {
                        localStorage.removeItem('authToken');
                        window.location.href = '/admin/login';
                      }}
                      className="w-full text-left px-4 py-2 text-sm text-red-400 hover:bg-[rgba(255,255,255,0.06)] hover:text-red-300 rounded-b-lg border-t border-[rgba(255,255,255,0.07)]"
                    >
                      Вийти
                    </button>
                  </div>
                )}
              </div>
              <button
                onClick={() => setIsOpen(!isOpen)}
                className="lg:hidden p-2 text-slate-400 hover:text-white transition-colors"
              >
                {isOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>
            </div>
          </div>

          {/* Mobile Navigation */}
          {isOpen && (
            <nav className="lg:hidden pb-4 space-y-2 border-t border-[rgba(255,255,255,0.07)] pt-4">
              {links.map((link) => {
                const Icon = link.icon;
                const active = isActive(link.path);
                return (
                  <Link
                    key={link.path}
                    to={link.path}
                    onClick={() => setIsOpen(false)}
                    className={`flex px-4 py-3 rounded-lg items-center space-x-3 transition-all font-medium ${
                      active
                        ? 'bg-gradient-to-r from-[#00ff87] to-[#00cc6f] text-[#0a0a0a]'
                        : 'text-slate-300 hover:bg-[rgba(255,255,255,0.06)] hover:text-white'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                    <span>{link.label}</span>
                  </Link>
                );
              })}
            </nav>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="border-t border-[rgba(255,255,255,0.07)] bg-[#0d0d0d]/50 mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-8">
            <div>
              <div className="flex items-center space-x-2 mb-4">
                <Dumbbell className="w-5 h-5 text-[#00ff87]" />
                <span className="font-bold text-white">FitCenter</span>
              </div>
              <p className="text-slate-400 text-sm">Система управління сучасним фітнес-центром</p>
            </div>
            <div>
              <h3 className="text-white font-semibold mb-3 text-sm">Навігація</h3>
              <ul className="space-y-2 text-sm text-slate-400">
                <li><Link to="/" className="hover:text-white transition-colors">Головна</Link></li>
                <li><Link to="/admin" className="hover:text-white transition-colors">Панель керування</Link></li>
                <li><Link to="/admin/members" className="hover:text-white transition-colors">Члени</Link></li>
              </ul>
            </div>
            <div>
              <h3 className="text-white font-semibold mb-3 text-sm">Компанія</h3>
              <ul className="space-y-2 text-sm text-slate-400">
                <li><a href="#" className="hover:text-white transition-colors">Про нас</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Контакти</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Підтримка</a></li>
              </ul>
            </div>
          </div>
          <div className="border-t border-slate-700/50 pt-8 text-center text-slate-400 text-sm">
            <p>&copy; 2026 FitCenter Automation. Всі права захищені.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
