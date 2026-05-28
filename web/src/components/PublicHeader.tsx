import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Dumbbell, Menu, X } from 'lucide-react';

export default function PublicHeader() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 bg-slate-900/95 backdrop-blur-xl border-b border-slate-700/50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center space-x-3 group flex-shrink-0">
            <div className="p-2 bg-gradient-to-br from-blue-500 via-blue-600 to-cyan-600 rounded-xl group-hover:shadow-xl group-hover:shadow-blue-500/30 transition-all duration-300">
              <Dumbbell className="w-6 h-6 text-white" />
            </div>
            <div className="hidden sm:block">
              <div className="text-lg font-bold bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">
                FitCenter
              </div>
              <div className="text-xs text-slate-400">Профільна залу</div>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center space-x-1">
            <a
              href="/#features"
              className="px-4 py-2 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 transition-all"
            >
              Переваги
            </a>
            <a
              href="/#gallery"
              className="px-4 py-2 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 transition-all"
            >
              Галерея
            </a>
            <a
              href="/#videos"
              className="px-4 py-2 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 transition-all"
            >
              Відео
            </a>
            <a
              href="/#pricing"
              className="px-4 py-2 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 transition-all"
            >
              Ціни
            </a>
            <Link
              to="/classes/booking"
              className="px-4 py-2 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 transition-all"
            >
              Записатися
            </Link>
            <Link
              to="/contact"
              className="px-4 py-2 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 transition-all"
            >
              Контакти
            </Link>
            <Link
              to="/admin"
              className="ml-4 px-4 py-2 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white rounded-lg font-medium transition-all"
            >
              Кабінет
            </Link>
          </nav>

          {/* Mobile Menu Button */}
          <button
            onClick={() => setIsOpen(!isOpen)}
            className="lg:hidden p-2 text-slate-400 hover:text-white transition-colors"
          >
            {isOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {/* Mobile Navigation */}
        {isOpen && (
          <nav className="lg:hidden pb-4 space-y-2 border-t border-slate-700/50 pt-4">
            <a
              href="/#features"
              className="flex px-4 py-3 rounded-lg text-slate-300 hover:bg-slate-800 hover:text-white transition-all"
              onClick={() => setIsOpen(false)}
            >
              Переваги
            </a>
            <a
              href="/#gallery"
              className="flex px-4 py-3 rounded-lg text-slate-300 hover:bg-slate-800 hover:text-white transition-all"
              onClick={() => setIsOpen(false)}
            >
              Галерея
            </a>
            <a
              href="/#videos"
              className="flex px-4 py-3 rounded-lg text-slate-300 hover:bg-slate-800 hover:text-white transition-all"
              onClick={() => setIsOpen(false)}
            >
              Відео
            </a>
            <a
              href="/#pricing"
              className="flex px-4 py-3 rounded-lg text-slate-300 hover:bg-slate-800 hover:text-white transition-all"
              onClick={() => setIsOpen(false)}
            >
              Ціни
            </a>
            <Link
              to="/classes/booking"
              className="flex px-4 py-3 rounded-lg text-slate-300 hover:bg-slate-800 hover:text-white transition-all"
              onClick={() => setIsOpen(false)}
            >
              Записатися
            </Link>
            <Link
              to="/contact"
              className="flex px-4 py-3 rounded-lg text-slate-300 hover:bg-slate-800 hover:text-white transition-all"
              onClick={() => setIsOpen(false)}
            >
              Контакти
            </Link>
            <Link
              to="/admin"
              className="flex px-4 py-3 bg-gradient-to-r from-blue-600 to-cyan-600 text-white rounded-lg font-medium"
              onClick={() => setIsOpen(false)}
            >
              Кабінет
            </Link>
          </nav>
        )}
      </div>
    </header>
  );
}
