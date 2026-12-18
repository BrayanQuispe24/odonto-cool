import React, { useState, useEffect } from 'react';
import { FAQ_ITEMS } from '../data/landingData';
import { getPublicFaqsApi } from '../../landing-faqs/services/landingFaqService';
import type { LandingFaq } from '../../landing-faqs/types/landingFaq';
import type { ContactoConfig } from '../../landing-config/types/landingConfig';

interface FAQSectionProps {
  contacto?: ContactoConfig;
}

export const FAQSection: React.FC<FAQSectionProps> = ({ contacto }) => {
  const [faqs, setFaqs] = useState<Array<{ id: string | number; question: string; answer: string }>>([
    ...FAQ_ITEMS,
  ]);
  const [activeFaqId, setActiveFaqId] = useState<string | number | null>('faq-1');

  useEffect(() => {
    const loadFaqs = async () => {
      try {
        const data = await getPublicFaqsApi();
        if (data && data.length > 0) {
          const mapped = data.map((f) => ({
            id: f.id,
            question: f.pregunta,
            answer: f.respuesta,
          }));
          setFaqs(mapped);
          setActiveFaqId(mapped[0]?.id ?? null);
        }
      } catch (err) {
        console.error('Error al cargar preguntas frecuentes públicas', err);
      }
    };
    loadFaqs();
  }, []);

  const toggleFaq = (id: string | number) => {
    setActiveFaqId((prev) => (prev === id ? null : id));
  };

  return (
    <section id="faq" className="landing-section bg-[#001026] text-white border-b border-secondary/15 relative">
      <div className="w-full max-w-[1200px] mx-auto px-4 sm:px-6 flex flex-col justify-center">
        <div className="reveal grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-8 lg:gap-12 items-center">
          {/* Left info column */}
          <div className="reveal-left lg:col-span-5">
            <h2 className="font-display text-2xl sm:text-4xl md:text-[2.75rem] font-extrabold text-white mb-2 sm:mb-3 leading-tight">
              Preguntas Frecuentes
            </h2>
            <p className="text-xs sm:text-sm md:text-base text-slate-100 leading-relaxed">
              Resolvemos tus dudas habituales sobre nuestros tratamientos, garantías y facilidades de pago.
            </p>

            <div className="mt-4 sm:mt-6 p-4 sm:p-6 bg-dark-surface rounded-2xl border border-secondary/20 shadow-md">
              <div className="font-bold text-white mb-1.5 sm:mb-2 flex items-center gap-2 text-sm sm:text-base">
                Ubicación & Contacto
              </div>
              <div className="text-xs sm:text-sm text-slate-200 leading-relaxed space-y-1">
                <div>
                  <strong>Dirección:</strong> {contacto?.direccion || 'Av. Principal #123, Santa Cruz, Bolivia'}
                </div>
                <div>
                  <strong>Teléfono Directo:</strong> {contacto?.telefono || '+591 78494110'}
                </div>
                <div>
                  <strong>WhatsApp Citas:</strong> +{contacto?.whatsapp || '59178494110'}
                </div>
                <div>
                  <strong>Horario:</strong> {contacto?.horario || 'Lunes a Sábado: 08:30 - 20:00'}
                </div>
              </div>
            </div>
          </div>

          {/* Right accordion column (Bounded height with clean internal scroll when needed) */}
          <div className="reveal-right lg:col-span-7 flex flex-col max-h-[38vh] sm:max-h-[44vh] lg:max-h-[64vh] overflow-y-auto overscroll-contain pr-2">
            {faqs.map((faq) => {
              const isOpen = activeFaqId === faq.id;
              return (
                <div
                  key={faq.id}
                  className="border-b border-white/15 py-3.5 sm:py-4 transition-colors"
                >
                  <button
                    onClick={() => toggleFaq(faq.id)}
                    className="w-full flex items-center justify-between text-left text-sm sm:text-base md:text-lg font-semibold text-white cursor-pointer group"
                  >
                    <span className="group-hover:text-secondary transition-colors pr-2">
                      {faq.question}
                    </span>
                    <span className="text-lg sm:text-xl font-bold text-secondary ml-2 shrink-0">
                      {isOpen ? '−' : '+'}
                    </span>
                  </button>

                  <div
                    className={`grid transition-all duration-300 ease-in-out ${
                      isOpen ? 'grid-rows-[1fr] opacity-100 mt-2 sm:mt-2.5' : 'grid-rows-[0fr] opacity-0 mt-0'
                    }`}
                  >
                    <div className="overflow-hidden text-xs sm:text-sm md:text-base text-slate-200 leading-relaxed">
                      {faq.answer}
                    </div>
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
