import React, { useState, useEffect } from 'react';
import { Button } from '../../../components/ui/Button';
import type { HeroConfig } from '../../landing-config/types/landingConfig';

interface HeroSectionProps {
  config?: HeroConfig;
  onOpenModal: () => void;
}

const DEFAULT_HERO_IMAGE = '/assets/images/fondolanding.jpeg';

const resolveHeroImageUrl = (rawUrl?: string | null): string => {
  const trimmed = rawUrl?.trim();
  if (!trimmed) return DEFAULT_HERO_IMAGE;

  if (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('blob:') ||
    trimmed.startsWith('data:') ||
    trimmed.startsWith('/assets/')
  ) {
    return trimmed;
  }

  if (trimmed.startsWith('assets/')) {
    return `/${trimmed}`;
  }

  const apiBaseUrl = (import.meta.env.VITE_API_URL || 'http://localhost:8000/api').replace(/\/api\/?$/, '');
  const cleanPath = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  return `${apiBaseUrl}${cleanPath}`;
};

export const HeroSection: React.FC<HeroSectionProps> = ({ config, onOpenModal }) => {
  const resolvedImage = resolveHeroImageUrl(config?.imagen_url);
  const [imgSrc, setImgSrc] = useState<string>(resolvedImage);

  useEffect(() => {
    setImgSrc(resolvedImage);
  }, [resolvedImage]);

  return (
    <section
      id="hero"
      className="landing-section relative bg-cover bg-center transition-colors duration-300"
      style={{
        backgroundImage: `linear-gradient(to bottom, rgba(8, 64, 168, 0.85), rgba(0, 28, 61, 0.94)), url('/assets/images/fondolanding.jpeg')`
      }}
    >
      {/* Centered Full-Viewport Hero Content */}
      <div className="w-full max-w-[1200px] mx-auto px-4 sm:px-6 flex flex-col items-center justify-center gap-5 sm:gap-6 lg:gap-8 relative z-10 h-full min-h-0">
        <div className="reveal reveal-3d max-w-[880px] mx-auto flex flex-col items-center text-center shrink-0">
          {/* Hero Title */}
          <h1 className="reveal font-display text-xl sm:text-3xl md:text-4xl lg:text-[2.65rem] font-extrabold text-white mb-2.5 sm:mb-3.5 leading-tight tracking-tight drop-shadow-md">
            {config?.titulo || 'Diseñamos tu mejor sonrisa con precisión digital y sin dolor'}
          </h1>

          {/* Hero Subtitle */}
          <p className="reveal stagger-1 text-xs sm:text-sm md:text-base font-medium text-[#E5F7FF] max-w-[640px] mb-4 sm:mb-5 leading-relaxed drop-shadow-sm line-clamp-3">
            {config?.subtitulo || 'Tratamientos odontológicos integrales, ortodoncia invisible, implantes de carga inmediata y diseño de sonrisa digital con tecnología clínica de nivel internacional.'}
          </p>

          {/* CTA Buttons */}
          <div className="reveal stagger-2 flex flex-col sm:flex-row justify-center gap-2.5 sm:gap-4 w-full sm:w-auto px-4 sm:px-0">
            <Button variant="teal" size="lg" onClick={onOpenModal} className="w-full sm:w-auto">
              {config?.cta_texto || 'Agendar Cita Diagnóstica ➔'}
            </Button>
            <a href="#especialidades" className="w-full sm:w-auto">
              <Button variant="light" size="lg" className="w-full sm:w-auto">
                {config?.secundario_texto || 'Ver Tratamientos ➔'}
              </Button>
            </a>
          </div>
        </div>

        {/* Hero Showcase Frame with Radial Glow (Fluid height within 100dvh) */}
        <div className="reveal relative w-full max-w-[960px] mx-auto flex-1 min-h-0 max-h-[32vh] sm:max-h-[40vh] lg:max-h-[44vh]">
          {/* Radial Cyan Glow Aura */}
          <div className="absolute -inset-4 w-full h-full glow-cyan rounded-3xl blur-3xl opacity-80 pointer-events-none -z-10" />

          {/* Image Container */}
          <div className="w-full h-full rounded-2xl sm:rounded-3xl overflow-hidden shadow-[0_24px_60px_rgba(8,64,168,0.18)] border border-secondary/30">
            <img
              src={imgSrc}
              alt="Instalaciones de ODONTO COOL"
              onError={() => {
                if (imgSrc !== DEFAULT_HERO_IMAGE) {
                  setImgSrc(DEFAULT_HERO_IMAGE);
                }
              }}
              className="w-full h-full object-cover object-center"
            />
          </div>
        </div>
      </div>
    </section>
  );
};
