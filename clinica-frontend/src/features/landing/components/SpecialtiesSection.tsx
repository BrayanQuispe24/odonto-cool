import React, { useRef, useState, useEffect } from 'react';
import { flushSync } from 'react-dom';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { SPECIALTY_CARDS } from '../data/landingData';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { getPublicServiciosApi } from '../../services/services/servicioService';

interface SpecialtiesSectionProps {
  onOpenModal: () => void;
}

export const SpecialtiesSection: React.FC<SpecialtiesSectionProps> = ({
  onOpenModal,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [cardsQueue, setCardsQueue] = useState<any[]>([...SPECIALTY_CARDS]);
  const [isHovered, setIsHovered] = useState(false);

  useEffect(() => {
    const loadServicios = async () => {
      try {
        const data = await getPublicServiciosApi();
        if (data && data.length > 0) {
          const mappedCards = data.map((srv, idx) => ({
            id: srv.id,
            badge: srv.categoria || 'Odontología General',
            badgeType: idx % 2 === 0 ? 'teal' : 'dark',
            title: srv.nombre,
            description: srv.descripcion || 'Tratamiento odontológico de alta calidad y precisión.',
            precio: srv.precio,
            duracion: srv.duracion_estimada_minutos,
            cardVariant: idx % 2 === 0 ? 'dark' : 'blue',
          }));
          setCardsQueue(mappedCards);
        }
      } catch (error) {
        console.error('Error al cargar servicios públicos:', error);
      }
    };
    loadServicios();
  }, []);
  
  // States for fluid animation
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [transformOffset, setTransformOffset] = useState(0);
  const isAnimating = useRef(false);

  const getCardWidth = () => {
    const cardElement = containerRef.current?.firstElementChild as HTMLElement;
    return cardElement ? cardElement.offsetWidth + (window.innerWidth >= 640 ? 32 : 24) : 350;
  };

  const rotateLeft = () => {
    if (isAnimating.current) return;
    isAnimating.current = true;

    const shiftAmount = getCardWidth();

    // 1. Instantly rotate the queue and offset the container to hide the change
    flushSync(() => {
      setCardsQueue((prevQueue) => {
        const newQueue = [...prevQueue];
        const last = newQueue.pop();
        if (last) newQueue.unshift(last);
        return newQueue;
      });
      setIsTransitioning(false);
      setTransformOffset(-shiftAmount);
    });

    // 2. Animate the container back to 0 smoothly
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setIsTransitioning(true);
        setTransformOffset(0);
      });
    });

    setTimeout(() => {
      isAnimating.current = false;
    }, 600); // 600ms matches transition duration
  };

  const rotateRight = () => {
    if (isAnimating.current) return;
    isAnimating.current = true;

    const shiftAmount = getCardWidth();

    // 1. Smoothly slide the container to the left by one card
    flushSync(() => {
      setIsTransitioning(true);
      setTransformOffset(-shiftAmount);
    });

    // 2. After animation, instantly reset offset and rotate the queue
    setTimeout(() => {
      flushSync(() => {
        setIsTransitioning(false);
        setTransformOffset(0);
        setCardsQueue((prevQueue) => {
          const newQueue = [...prevQueue];
          const first = newQueue.shift();
          if (first) newQueue.push(first);
          return newQueue;
        });
      });
      isAnimating.current = false;
    }, 600); // 600ms matches transition duration
  };

  // Autoplay functionality
  useEffect(() => {
    if (isHovered) return;
    
    const intervalId = setInterval(() => {
      rotateRight();
    }, 3500);

    return () => clearInterval(intervalId);
  }, [isHovered]);

  return (
    <section id="especialidades" className="landing-section relative bg-dark-bg text-white border-b border-secondary/15">
      <div className="w-full max-w-[1200px] mx-auto px-4 sm:px-6 relative flex flex-col justify-center">
        {/* Section Header */}
        <div className="reveal text-center max-w-[720px] mx-auto mb-4 sm:mb-6">
          <h2 className="font-display text-2xl sm:text-4xl lg:text-[2.75rem] font-extrabold text-white mb-2 sm:mb-3 tracking-tight leading-tight">
            Tratamientos Odontológicos de Alta Gama
          </h2>
          <p className="text-xs sm:text-sm md:text-base font-bold text-slate-200 leading-relaxed">
            Explora todas nuestras especialidades clínicas. Soluciones personalizadas para tu salud dental.
          </p>
        </div>

        {/* Carousel Navigation Buttons */}
        <div className="flex justify-end gap-2.5 sm:gap-3 mb-3 sm:mb-4 pr-1 sm:pr-2">
          <button
            onClick={rotateLeft}
            className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-dark-surface hover:bg-[#0077D4] text-white border border-primary/30 flex items-center justify-center transition-all shadow-lg hover:shadow-cyan-500/20 cursor-pointer"
            aria-label="Ver tratamientos anteriores"
          >
            <ChevronLeft size={22} />
          </button>
          <button
            onClick={rotateRight}
            className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-dark-surface hover:bg-[#0077D4] text-white border border-primary/30 flex items-center justify-center transition-all shadow-lg hover:shadow-cyan-500/20 cursor-pointer"
            aria-label="Ver siguientes tratamientos"
          >
            <ChevronRight size={22} />
          </button>
        </div>

        {/* Carousel Viewport (Hides overflowing cards) */}
        <div 
          className="overflow-hidden py-2 pb-4 relative z-10"
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
        >
          {/* Animated Track */}
          <div 
            ref={containerRef}
            className="flex gap-6 sm:gap-8 w-max"
            style={{ 
              transform: `translateX(${transformOffset}px)`,
              transition: isTransitioning ? 'transform 0.6s cubic-bezier(0.25, 1, 0.5, 1)' : 'none',
              willChange: 'transform'
            }}
          >
            {cardsQueue.map((card) => {
              const isDark = card.cardVariant === 'dark';
              return (
                <div
                  key={card.id}
                  className={`shrink-0 w-[85vw] md:w-[45vw] lg:w-[350px] rounded-2xl sm:rounded-3xl p-5 sm:p-7 flex flex-col justify-between min-h-[260px] sm:min-h-[300px] max-h-[50vh] transition-all duration-300 hover:-translate-y-1.5 relative group ${
                    isDark
                      ? 'bg-dark-surface text-white border border-secondary/20 shadow-xl shadow-black/20'
                      : 'bg-gradient-to-br from-[#0840A8] to-[#0077D4] text-white shadow-xl shadow-[#0840A8]/30'
                  }`}
                >
                  <div className="absolute inset-0 rounded-3xl bg-white opacity-0 group-hover:opacity-5 transition-opacity duration-300 pointer-events-none" />

                  <div>
                    <Badge
                      variant={card.badgeType === 'teal' ? 'teal' : 'dark'}
                      className="mb-3 sm:mb-4"
                    >
                      {card.badge}
                    </Badge>
                    <h3 className="font-display text-lg sm:text-xl font-bold leading-tight mb-2 line-clamp-2">
                      {card.title}
                    </h3>
                    <p
                      className={`text-xs sm:text-sm mt-2 leading-relaxed line-clamp-4 ${
                        isDark ? 'text-cyan-100/90' : 'text-white/90'
                      }`}
                    >
                      {card.description}
                    </p>
                  </div>

                  <div className="flex flex-col gap-2 mt-5 pt-4 border-t border-white/15">
                    {card.precio !== undefined && card.precio !== null && (
                      <div className="flex justify-between items-center text-xs sm:text-sm">
                        <span className="text-white/70 font-medium">Precio de referencia:</span>
                        <span className="font-bold text-white">Bs. {Number(card.precio).toFixed(2)}</span>
                      </div>
                    )}
                    {card.duracion !== undefined && card.duracion !== null && (
                      <div className="flex justify-between items-center text-xs sm:text-sm">
                        <span className="text-white/70 font-medium">Tiempo aprox.:</span>
                        <span className="font-semibold text-white">{card.duracion} min</span>
                      </div>
                    )}
                  </div>

                </div>
              );
            })}
          </div>
        </div>

      </div>
    </section>
  );
};
