import React, { useRef } from 'react';
import { Badge } from '../../../components/ui/Badge';
import { FACILITIES } from '../data/landingData';

export const FacilitiesSection: React.FC = () => {
  const trackRef = useRef<HTMLDivElement>(null);

  const scrollLeft = () => {
    if (trackRef.current) {
      trackRef.current.scrollBy({ left: -320, behavior: 'smooth' });
    }
  };

  const scrollRight = () => {
    if (trackRef.current) {
      trackRef.current.scrollBy({ left: 320, behavior: 'smooth' });
    }
  };

  return (
    <section id="tecnologia" className="landing-section bg-[#0840A8] text-white relative">
      <div className="w-full max-w-[1200px] mx-auto px-4 sm:px-6 flex flex-col justify-center">
        {/* Section Header */}
        <div className="reveal flex flex-col md:flex-row items-start md:items-end justify-between gap-3 sm:gap-5 mb-4 sm:mb-6">
          <div>
            <h2 className="font-display text-2xl sm:text-4xl lg:text-[2.75rem] font-extrabold text-white mb-1.5 sm:mb-2 tracking-tight leading-tight">
              Nuestras Instalaciones & Tecnología Odontológica
            </h2>
            <p className="text-xs sm:text-sm md:text-base text-slate-100">
              Espacios ergonómicos diseñados para brindar la máxima tranquilidad y confort.
            </p>
          </div>

          {/* Navigation Controls */}
          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0 self-end md:self-auto">
            <button
              onClick={scrollLeft}
              className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-[#0840A8] text-white border border-secondary/25 flex items-center justify-center text-base sm:text-lg cursor-pointer hover:bg-[#0077D4] hover:border-primary transition-all"
              aria-label="Anterior"
            >
              ←
            </button>
            <button
              onClick={scrollRight}
              className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-[#0840A8] text-white border border-secondary/25 flex items-center justify-center text-base sm:text-lg cursor-pointer hover:bg-[#0077D4] hover:border-primary transition-all"
              aria-label="Siguiente"
            >
              →
            </button>
          </div>
        </div>

        {/* Carousel Track */}
        <div className="reveal relative mt-2 sm:mt-4">
          <div
            ref={trackRef}
            className="flex gap-4 sm:gap-6 overflow-x-auto scroll-smooth py-2 pb-4 scrollbar-none"
          >
            {FACILITIES.map((facility) => (
              <div
                key={facility.id}
                className="group min-w-[260px] sm:min-w-[320px] max-w-[320px] bg-dark-surface rounded-2xl overflow-hidden border border-secondary/20 hover:-translate-y-1 hover:border-secondary hover:shadow-lg transition-all duration-300 shrink-0 flex flex-col"
              >
                <div className="h-[20vh] min-h-[145px] max-h-[210px] overflow-hidden shrink-0">
                  <img
                    src={facility.image}
                    alt={facility.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                </div>
                <div className="p-4 sm:p-5 flex flex-col flex-grow">
                  <h3 className="font-display text-base sm:text-lg font-bold text-white mb-1.5 line-clamp-1">
                    {facility.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-200 leading-relaxed line-clamp-3">
                    {facility.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
