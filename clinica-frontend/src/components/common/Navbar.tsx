import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { LogIn, LayoutDashboard, LogOut } from 'lucide-react';
import { Button } from '../ui/Button';
import { useAuthStore } from '../../features/auth/store/authStore';

import type { AnuncioTopConfig } from '../../features/landing-config/types/landingConfig';

interface NavbarProps {
  onOpenModal?: () => void;
  onToggleMobileMenu: () => void;
  isMobileMenuOpen: boolean;
  anuncio?: AnuncioTopConfig;
}

export const Navbar: React.FC<NavbarProps> = ({
  onToggleMobileMenu,
  isMobileMenuOpen,
  anuncio,
}) => {
  const headerRef = useRef<HTMLElement>(null);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [isScrolled, setIsScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState('hero');
  const { isAuthenticated, logout } = useAuthStore();

  useEffect(() => {
    const headerEl = headerRef.current;
    if (!headerEl) return;

    const updateNavbarHeight = () => {
      const height = headerEl.getBoundingClientRect().height;
      if (height > 0) {
        document.documentElement.style.setProperty('--navbar-height', `${Math.ceil(height)}px`);
      }
    };

    updateNavbarHeight();
    const resizeObserver = new ResizeObserver(updateNavbarHeight);
    resizeObserver.observe(headerEl);

    return () => {
      resizeObserver.disconnect();
    };
  }, [anuncio?.activo, anuncio?.mensaje]);

  useEffect(() => {
    const handleScroll = () => {
      const scrollTop = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const progress = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;
      setScrollProgress(progress);
      setIsScrolled(scrollTop > 30);

      const sections = ['hero', 'especialidades', 'especialistas', 'tecnologia', 'sucursales', 'historias', 'faq'];
      const scrollPosition = window.scrollY + window.innerHeight * 0.35;

      for (const sectionId of sections) {
        const element = document.getElementById(sectionId);
        if (element) {
          const top = element.offsetTop;
          const height = element.offsetHeight;
          if (scrollPosition >= top && scrollPosition < top + height) {
            setActiveSection(sectionId);
            break;
          }
        }
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navLinks = [
    { href: '#hero', label: 'Inicio', id: 'hero' },
    { href: '#especialidades', label: 'Tratamientos', id: 'especialidades' },
    { href: '#especialistas', label: 'Especialistas', id: 'especialistas' },
    { href: '#tecnologia', label: 'Tecnología', id: 'tecnologia' },
    { href: '#sucursales', label: 'Sucursales', id: 'sucursales' },
    { href: '#historias', label: 'Consejos', id: 'historias' },
    { href: '#faq', label: 'Preguntas', id: 'faq' },
  ];

  return (
    <header
      ref={headerRef}
      className={`fixed top-0 left-0 w-full z-[1000] bg-[#001433]/90 dark:bg-[#001026]/90 backdrop-blur-xl border-b border-secondary/30 transition-all duration-300 ${
        isScrolled ? 'shadow-[0_12px_40px_rgba(0,10,36,0.6)] bg-[#000E24]/95 border-b border-secondary/45' : 'shadow-[0_8px_32px_rgba(0,16,41,0.4)]'
      }`}
    >
      {anuncio?.activo && anuncio?.mensaje && (
        <div className="bg-[#0077D4] text-white text-xs font-semibold py-1.5 px-4 text-center border-b border-secondary/20 flex items-center justify-center gap-2">
          <span>{anuncio.mensaje}</span>
          {anuncio.enlace && (
            <a
              href={anuncio.enlace}
              className="underline text-[#00C2E0] hover:text-white transition-colors"
            >
              Más información ➔
            </a>
          )}
        </div>
      )}

      <div
        className="absolute bottom-0 left-0 h-[3px] bg-gradient-to-r from-primary to-secondary transition-[width] duration-100 ease-linear z-[1001]"
        style={{ width: `${scrollProgress}%` }}
      />

      <div className="max-w-[1440px] mx-auto px-6 lg:px-10 h-[68px] flex items-center justify-between">
        <a href="#hero" className="flex items-center gap-3 font-display text-2xl font-extrabold text-white shrink-0">
          <div className="p-1 rounded-xl bg-white/10 shadow-sm border border-secondary/30 backdrop-blur-xs">
            <img 
              src="/assets/images/image.png" 
              alt="ODONTO COOL Logo" 
              className="h-9 w-auto object-contain rounded-lg"
            />
          </div>
          <span>ODONTO COOL</span>
        </a>

        <nav className="hidden lg:flex items-center gap-4 xl:gap-7 ml-6 xl:ml-10">
          {navLinks.map((link) => {
            const isActive = activeSection === link.id;
            return (
              <a
                key={link.id}
                href={link.href}
                className={`text-sm whitespace-nowrap py-1.5 relative transition-colors duration-200 ${
                  isActive
                    ? 'text-secondary font-extrabold'
                    : 'text-slate-200 hover:text-secondary font-bold'
                }`}
              >
                {link.label}
                {isActive ? (
                  <span className="absolute bottom-0 left-0 w-full h-[2.5px] bg-[#00C2E0] rounded-full shadow-[0_0_8px_#00C2E0]" />
                ) : null}
              </a>
            );
          })}
        </nav>

        <div className="hidden sm:flex items-center gap-3 shrink-0 ml-auto">
          {isAuthenticated ? (
            <>
              <Link to="/dashboard">
                <Button variant="teal" className="gap-2">
                  <LayoutDashboard size={15} />
                  <span>Dashboard</span>
                </Button>
              </Link>
              <Button
                variant="dark"
                onClick={logout}
                className="gap-1.5 bg-white/10 hover:bg-white/20 border-secondary/30"
              >
                <LogOut size={15} />
                <span>Salir</span>
              </Button>
            </>
          ) : (
            <Link to="/login">
              <Button variant="teal" className="gap-2 px-4">
                <LogIn size={15} />
                <span>Acceso</span>
              </Button>
            </Link>
          )}
        </div>

        <button
          onClick={onToggleMobileMenu}
          className="lg:hidden flex flex-col justify-between w-[26px] h-[18px] bg-transparent cursor-pointer z-[1002]"
          aria-label="Abrir menú de navegación"
        >
          <span
            className={`block w-full h-[2px] bg-[#0840A8] dark:bg-white rounded-sm transition-all duration-300 ${
              isMobileMenuOpen ? 'translate-y-[8px] rotate-45' : ''
            }`}
          />
          <span
            className={`block w-full h-[2px] bg-[#0840A8] dark:bg-white rounded-sm transition-all duration-300 ${
              isMobileMenuOpen ? 'opacity-0' : ''
            }`}
          />
          <span
            className={`block w-full h-[2px] bg-[#0840A8] dark:bg-white rounded-sm transition-all duration-300 ${
              isMobileMenuOpen ? '-translate-y-[8px] -rotate-45' : ''
            }`}
          />
        </button>
      </div>
    </header>

  );
};
