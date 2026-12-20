import React from 'react';
import { Globe } from 'lucide-react';
import type { SocialNetworkItem } from '../../features/landing-config/types/landingConfig';

interface FooterProps {
  redesSociales?: SocialNetworkItem[];
}

const resolveSocialImage = (rawUrl?: string): string | null => {
  const trimmed = rawUrl?.trim();
  if (!trimmed) return null;
  if (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('blob:') ||
    trimmed.startsWith('data:') ||
    trimmed.startsWith('/assets/')
  ) {
    return trimmed;
  }
  const apiBaseUrl = (import.meta.env.VITE_API_URL || 'http://localhost:8000/api').replace(/\/api\/?$/, '');
  return `${apiBaseUrl}${trimmed.startsWith('/') ? trimmed : `/${trimmed}`}`;
};

export const Footer: React.FC<FooterProps> = ({ redesSociales = [] }) => {
  const validSocials = redesSociales.filter((r) => r.nombre?.trim() && r.url?.trim());

  return (
    <footer className="landing-footer-snap bg-[#000E24] text-white pt-16 pb-20 border-t border-secondary/20 relative" id="footer">
      <div className="max-w-[1200px] mx-auto px-6">
        {/* Brand Logo & Title Header + Redes Sociales */}
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 mb-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
            <div className="p-2 bg-white/10 rounded-2xl border border-secondary/30 backdrop-blur-md">
              <img 
                src="/assets/images/image.png" 
                alt="ODONTO COOL Logo" 
                className="h-12 w-auto object-contain rounded-xl"
              />
            </div>
            <div>
              <span className="font-display text-2xl font-extrabold text-white block">ODONTO COOL</span>
              <span className="text-xs text-secondary font-medium">Excelencia & Tecnología Odontológica</span>
            </div>
          </div>

          {validSocials.length > 0 && (
            <div className="flex flex-wrap items-center gap-3">
              {validSocials.map((red) => {
                const imgSrc = resolveSocialImage(red.imagen_url);
                const href = red.url.startsWith('http') ? red.url : `https://${red.url}`;
                return (
                  <a
                    key={red.id}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-3 py-2 rounded-sm bg-white/5 hover:bg-[#0077D4]/25 border border-secondary/25 hover:border-secondary text-xs font-semibold text-white transition-all"
                  >
                    {imgSrc ? (
                      <img
                        src={imgSrc}
                        alt={red.nombre}
                        className="w-5 h-5 rounded-sm object-cover shrink-0"
                      />
                    ) : (
                      <Globe size={16} className="text-secondary shrink-0" />
                    )}
                    <span>{red.nombre}</span>
                  </a>
                );
              })}
            </div>
          )}
        </div>

        {/* Massive Brand Title */}
        <div className="font-display text-[clamp(3.5rem,8vw,7.5rem)] font-extrabold text-white/10 leading-none select-none tracking-tight">
          ODONTO COOL
        </div>

        {/* Footer Bottom Bar */}
        <div className="border-t border-white/15 pt-6 mt-8 flex flex-col md:flex-row items-center justify-between text-xs sm:text-sm text-slate-200 gap-4">
          <div>
            © 2026 ODONTO COOL Clínica Odontológica. Todos los derechos reservados. Excelencia en salud oral.
          </div>
          <div className="flex gap-5 font-medium">
            <a href="#" className="hover:text-secondary transition-colors">
              Privacidad
            </a>
            <a href="#" className="hover:text-secondary transition-colors">
              Términos Médicos
            </a>
            <a href="#" className="hover:text-secondary transition-colors">
              Soporte
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
};
