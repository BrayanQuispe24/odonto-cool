import React, { useState, useEffect, useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { ARTICLES } from '../data/landingData';
import { getPublicConsejosApi } from '../../consejos/services/consejoService';

interface ArticlesSectionProps {
  onOpenModal: () => void;
}

export const ArticlesSection: React.FC<ArticlesSectionProps> = () => {
  const [consejos, setConsejos] = useState<any[]>([...ARTICLES]);
  const trackRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const loadConsejos = async () => {
      try {
        const data = await getPublicConsejosApi();
        if (data && data.length > 0) {
          const apiBaseUrl = (import.meta.env.VITE_API_URL || 'http://localhost:8000/api').replace('/api', '');
          const mappedArticles = data.map((c) => ({
            id: c.id.toString(),
            tag: c.categoria || 'Dental',
            title: c.titulo,
            description: c.descripcion,
            image: c.imagen_url ? `${apiBaseUrl}${c.imagen_url}` : '/assets/images/dental_reception.png',
          }));
          setConsejos(mappedArticles);
        }
      } catch (e) {
        console.error('Error al cargar consejos', e);
      }
    };
    loadConsejos();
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
    <section id="historias" className="landing-section bg-dark-bg text-white border-b border-secondary/15 relative">
      <div className="w-full max-w-[1200px] mx-auto px-4 sm:px-6 flex flex-col justify-center">
        {/* Section Header + Carousel Controls */}
        <div className="reveal flex flex-col md:flex-row items-start md:items-end justify-between gap-3 sm:gap-5 mb-4 sm:mb-6">
          <div className="max-w-[720px]">
            <h2 className="font-display text-2xl sm:text-4xl lg:text-[2.75rem] font-extrabold text-white mb-1.5 sm:mb-2 tracking-tight leading-tight">
              Consejos y Salud Oral
            </h2>
            <p className="text-xs sm:text-sm md:text-base font-bold text-slate-200 leading-relaxed">
              Artículos y guías redactados por nuestros especialistas para cuidar la salud de tu boca.
            </p>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0 self-end md:self-auto">
            <button
              onClick={scrollLeft}
              className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-dark-surface hover:bg-[#0077D4] text-white border border-primary/30 flex items-center justify-center transition-all shadow-lg hover:shadow-cyan-500/20 cursor-pointer"
              aria-label="Ver consejos anteriores"
            >
              <ChevronLeft size={22} />
            </button>
            <button
              onClick={scrollRight}
              className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-dark-surface hover:bg-[#0077D4] text-white border border-primary/30 flex items-center justify-center transition-all shadow-lg hover:shadow-cyan-500/20 cursor-pointer"
              aria-label="Ver siguientes consejos"
            >
              <ChevronRight size={22} />
            </button>
          </div>
        </div>

        {/* Single-Row Horizontal Stories Track (Fits 100dvh regardless of item count) */}
        <div className="reveal relative mt-2 sm:mt-4">
          <div
            ref={trackRef}
            className="flex gap-4 sm:gap-6 overflow-x-auto scroll-smooth snap-x snap-mandatory py-2 pb-4 scrollbar-none"
          >
            {consejos.map((article) => (
              <article
                key={article.id}
                className="snap-start shrink-0 w-[84vw] max-w-[360px] sm:max-w-none sm:w-[calc(50%-12px)] lg:w-[calc((100%-48px)/3)] group bg-dark-surface rounded-2xl sm:rounded-3xl overflow-hidden border border-primary/30 shadow-sm hover:-translate-y-1.5 hover:shadow-xl hover:border-primary transition-all duration-300 flex flex-col"
              >
                <div className="h-[20vh] min-h-[145px] max-h-[200px] overflow-hidden shrink-0">
                  <img
                    src={article.image}
                    alt={article.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                </div>

                <div className="p-4 sm:p-6 flex flex-col flex-grow">
                  <span className="text-small sm:text-xs font-extrabold uppercase tracking-wider text-secondary mb-1.5 sm:mb-2">
                    {article.tag}
                  </span>
                  <h3 className="font-display text-base sm:text-lg font-extrabold text-white mb-1.5 sm:mb-2 leading-snug line-clamp-2">
                    {article.title}
                  </h3>
                  <p className="text-xs sm:text-sm font-medium text-slate-200 leading-relaxed line-clamp-3">
                    {article.description}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
