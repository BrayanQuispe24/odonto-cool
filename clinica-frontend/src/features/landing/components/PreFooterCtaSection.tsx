import React from 'react';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';

interface PreFooterCtaSectionProps {
  onOpenModal: () => void;
}

export const PreFooterCtaSection: React.FC<PreFooterCtaSectionProps> = ({
  onOpenModal,
}) => {
  return (
    <section id="cta-prefooter" className="landing-section bg-[#001433] text-white border-b border-secondary/15 relative">
      <div className="w-full max-w-[1200px] mx-auto px-4 sm:px-6 flex flex-col justify-center">
        <div className="reveal bg-[#0840A8] rounded-2xl sm:rounded-3xl overflow-hidden grid grid-cols-1 lg:grid-cols-2 items-center text-white border border-[#062F7D] shadow-xl max-h-[76vh]">
          <div className="reveal-left p-6 sm:p-10 md:p-12">
            <h2 className="font-display text-2xl sm:text-3xl lg:text-[2.6rem] font-extrabold text-white mb-3 sm:mb-4 leading-tight">
              Tu consulta diagnóstica + Evaluación Digital con 50% OFF
            </h2>
            <p className="text-xs sm:text-sm md:text-base text-cyan-100 mb-5 sm:mb-7 leading-relaxed">
              Incluye valoración clínica completa por especialista, radiografía digital panorámica y plan de tratamiento personalizado sin compromiso.
            </p>
            <Button variant="teal" size="lg" onClick={onOpenModal} className="w-full sm:w-auto">
              Agendar Cita Diagnóstica ➔
            </Button>
          </div>

          <div className="reveal-right h-full max-h-[34vh] lg:max-h-[76vh]">
            <img
              src="/assets/images/dental_reception.png"
              alt="Recepción confortable de ODONTO COOL"
              className="w-full h-full min-h-[200px] sm:min-h-[260px] lg:min-h-[380px] object-cover"
            />
          </div>
        </div>
      </div>
    </section>
  );
};
