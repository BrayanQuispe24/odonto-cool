import React, { useEffect, useRef, useState } from 'react';
import { MapPin, Phone, Clock, ExternalLink, ChevronLeft, ChevronRight } from 'lucide-react';
import { getPublicSucursalesApi } from '../../sucursales/services/sucursalService';
import type { Sucursal } from '../../sucursales/types/sucursal';
import { Button } from '../../../components/ui/Button';

interface BranchesSectionProps {
  onOpenModal: () => void;
}

export const BranchesSection: React.FC<BranchesSectionProps> = ({ onOpenModal }) => {
  const [sucursales, setSucursales] = useState<Sucursal[]>([]);
  const [loading, setLoading] = useState(true);
  const trackRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const loadSucursales = async () => {
      try {
        const data = await getPublicSucursalesApi();
        setSucursales(data || []);
      } catch (err) {
        console.error('Error al cargar sucursales públicas:', err);
      } finally {
        setLoading(false);
      }
    };
    loadSucursales();
  }, []);

  const getScrollStep = () => {
    const firstCard = trackRef.current?.firstElementChild as HTMLElement | null;
    if (!firstCard) return 360;
    const gap = window.innerWidth >= 640 ? 24 : 16;
    return firstCard.offsetWidth + gap;
  };

  const scrollLeft = () => {
    trackRef.current?.scrollBy({ left: -getScrollStep(), behavior: 'smooth' });
  };

  const scrollRight = () => {
    trackRef.current?.scrollBy({ left: getScrollStep(), behavior: 'smooth' });
  };

  return (
    <section id="sucursales" className="landing-section bg-[#001836] text-white border-b border-secondary/15 relative">
      <div className="w-full max-w-[1200px] mx-auto px-4 sm:px-6 flex flex-col justify-center">
        {/* Section Header + Carousel Controls */}
        <div className="reveal flex flex-col md:flex-row items-start md:items-end justify-between gap-3 sm:gap-5 mb-4 sm:mb-6">
          <div className="max-w-[720px]">
            <h2 className="font-display text-2xl sm:text-4xl lg:text-[2.75rem] font-extrabold text-white mb-1.5 sm:mb-2 tracking-tight leading-tight">
              Nuestras Sucursales & Ubicaciones
            </h2>
            <p className="text-xs sm:text-sm md:text-base font-medium text-slate-200 leading-relaxed">
              Encuentra la clínica ODONTO COOL más cercana, consulta sus horarios de atención y agenda tu visita.
            </p>
          </div>

          {sucursales.length > 1 && (
            <div className="flex items-center gap-2.5 sm:gap-3 shrink-0 self-end md:self-auto">
              <button
                onClick={scrollLeft}
                className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-dark-surface hover:bg-[#0077D4] text-white border border-primary/30 flex items-center justify-center transition-all shadow-lg cursor-pointer"
                aria-label="Ver sucursales anteriores"
              >
                <ChevronLeft size={22} />
              </button>
              <button
                onClick={scrollRight}
                className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-dark-surface hover:bg-[#0077D4] text-white border border-primary/30 flex items-center justify-center transition-all shadow-lg cursor-pointer"
                aria-label="Ver siguientes sucursales"
              >
                <ChevronRight size={22} />
              </button>
            </div>
          )}
        </div>

        {/* Horizontal Branches Track */}
        <div className="reveal relative mt-2 sm:mt-4">
          {loading ? (
            <div className="p-8 text-center text-sm text-slate-300 bg-dark-surface rounded-2xl border border-secondary/20">
              Cargando ubicaciones de nuestras sucursales...
            </div>
          ) : sucursales.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-300 bg-dark-surface rounded-2xl border border-secondary/20">
              Próximamente publicaremos nuestras sucursales disponibles.
            </div>
          ) : (
            <div
              ref={trackRef}
              className="flex gap-4 sm:gap-6 overflow-x-auto scroll-smooth snap-x snap-mandatory py-2 pb-4 scrollbar-none"
            >
              {sucursales.map((suc) => {
                const mapsQuery = encodeURIComponent(
                  `${suc.nombre || 'ODONTO COOL'} ${suc.ubicacion}`
                );
                return (
                  <div
                    key={suc.id}
                    className="snap-start shrink-0 w-[85vw] max-w-[380px] sm:max-w-none sm:w-[calc(50%-12px)] lg:w-[calc((100%-48px)/3)] bg-dark-surface rounded-2xl p-5 sm:p-6 border border-secondary/25 shadow-lg hover:-translate-y-1 hover:border-secondary transition-all duration-300 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <span className="px-2.5 py-0.5 rounded-full bg-secondary/15 border border-secondary/30 text-secondary text-tiny font-bold uppercase tracking-wider">
                          {suc.codigo_sucursal}
                        </span>
                        <span className="text-tiny font-semibold text-emerald-400">
                          ● Operativa
                        </span>
                      </div>

                      <h3 className="font-display text-lg sm:text-xl font-bold text-white mb-4 line-clamp-1">
                        {suc.nombre || suc.ubicacion}
                      </h3>

                      <div className="space-y-3 text-xs sm:text-sm text-slate-200">
                        <div className="flex items-start gap-2.5">
                          <MapPin size={16} className="text-secondary shrink-0 mt-0.5" />
                          <span className="leading-relaxed line-clamp-2">{suc.ubicacion}</span>
                        </div>

                        {suc.telefono && (
                          <div className="flex items-center gap-2.5">
                            <Phone size={15} className="text-secondary shrink-0" />
                            <span>{suc.telefono}</span>
                          </div>
                        )}

                        {suc.horario_atencion && (
                          <div className="flex items-center gap-2.5">
                            <Clock size={15} className="text-secondary shrink-0" />
                            <span>{suc.horario_atencion}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="mt-5 pt-4 border-t border-white/10 flex items-center gap-2.5">
                      <a
                        href={`https://www.google.com/maps/search/?api=1&query=${mapsQuery}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-sm bg-white/10 hover:bg-white/20 border border-secondary/30 text-white text-xs font-semibold transition-colors"
                      >
                        <ExternalLink size={13} />
                        <span>Ver Mapa</span>
                      </a>
                      <Button
                        variant="teal"
                        size="sm"
                        onClick={onOpenModal}
                        className="flex-1 justify-center py-2"
                      >
                        Agendar ➔
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

