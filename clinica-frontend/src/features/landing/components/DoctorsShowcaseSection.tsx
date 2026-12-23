import React, { useState, useEffect } from 'react';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { DOCTORS, type Doctor } from '../data/landingData';
import { getPublicDoctoresDestacadosApi } from '../../landing-destacados/services/landingDestacadosService';
import { getFullAvatarUrl } from '../../../components/common/UserAvatar';

interface DoctorsShowcaseSectionProps {
  onOpenModal: () => void;
}

export const DoctorsShowcaseSection: React.FC<DoctorsShowcaseSectionProps> = ({
  onOpenModal,
}) => {
  const [doctorsList, setDoctorsList] = useState<Doctor[]>(DOCTORS);
  const [selectedDoctorId, setSelectedDoctorId] = useState(DOCTORS[0]?.id || '');
  const [isTransitioning, setIsTransitioning] = useState(false);

  useEffect(() => {
    let isMounted = true;
    const fetchDoctors = async () => {
      try {
        const publicDocs = await getPublicDoctoresDestacadosApi();
        if (!isMounted) return;
        if (publicDocs && publicDocs.length > 0) {
          const mapped: Doctor[] = publicDocs.map((doc, index) => {
            const fallbackImg = DOCTORS[index % DOCTORS.length]?.image || '/assets/images/dental_doctor.png';
            const fullUrl = getFullAvatarUrl(doc.usuario?.foto_perfil);
            const mainSpec = doc.especialidades && doc.especialidades.length > 0
              ? doc.especialidades[0]
              : 'Odontólogo Especialista';

            return {
              id: `doc-${doc.id}`,
              name: `Dr(a). ${doc.nombre} ${doc.apellido}`,
              shortName: `Dr(a). ${doc.apellido || doc.nombre}`,
              role: mainSpec,
              tag: doc.especialidades && doc.especialidades.length > 0 ? doc.especialidades.join(' • ') : 'Especialista Odontológico',
              bio: doc.bio_landing?.trim()
                ? `"${doc.bio_landing.trim()}"`
                : `"Especialista en ${mainSpec} comprometido con la excelencia clínica, diagnóstico de precisión y la salud dental integral."`,
              image: fullUrl || fallbackImg,
            };
          });
          setDoctorsList(mapped);
          setSelectedDoctorId(mapped[0].id);
        }
      } catch {
        // Fallback silently to static DOCTORS
      }
    };
    fetchDoctors();
    return () => {
      isMounted = false;
    };
  }, []);

  const currentDoctor = doctorsList.find((doc) => doc.id === selectedDoctorId) || doctorsList[0] || DOCTORS[0];

  const handleSelectDoctor = (id: string) => {
    if (id === selectedDoctorId) return;
    setIsTransitioning(true);
    setTimeout(() => {
      setSelectedDoctorId(id);
      setIsTransitioning(false);
    }, 500); // Aumentado para dar tiempo a desvanecer
  };

  // Efecto de carrusel automático
  useEffect(() => {
    if (doctorsList.length <= 1) return;
    const timer = setInterval(() => {
      const currentIndex = doctorsList.findIndex((doc) => doc.id === selectedDoctorId);
      const nextIndex = (currentIndex + 1) % doctorsList.length;
      handleSelectDoctor(doctorsList[nextIndex].id);
    }, 6000); // 6 segundos para que lean con calma

    return () => clearInterval(timer);
  }, [selectedDoctorId, doctorsList]);

  return (
    <section id="especialistas" className="landing-section bg-[#0840A8] text-white relative">
      <div className="w-full max-w-[1200px] mx-auto px-4 sm:px-6 flex flex-col justify-center">
        {/* Section Header */}
        <div className="reveal text-center max-w-[720px] mx-auto mb-4 sm:mb-6">
          <h2 className="font-display text-2xl sm:text-3xl lg:text-[2.6rem] font-extrabold text-white mb-1.5 sm:mb-2 tracking-tight leading-tight">
            Especialistas reconocidos. Atención personalizada.
          </h2>
          <p className="text-xs sm:text-sm md:text-base text-slate-100 leading-relaxed">
            Haz clic en los avatares para conocer el perfil, trayectoria y disponibilidad de cada especialista.
          </p>
        </div>

        {/* Doctor Character Showcase Container */}
        <div className="reveal bg-dark-surface rounded-2xl sm:rounded-3xl p-4 sm:p-6 lg:p-8 border border-secondary/20 shadow-xl">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 lg:gap-8 items-center lg:h-[38vh] lg:min-h-[260px] lg:max-h-[350px]">
            {/* Doctor Info */}
            <div className={`flex flex-col justify-center text-center lg:text-left items-center lg:items-start transition-all duration-700 ease-in-out ${
              isTransitioning ? 'opacity-0 -translate-x-8' : 'opacity-100 translate-x-0'
            }`}>
              <Badge variant="teal" className="mb-2 sm:mb-3 max-w-full truncate">
                {currentDoctor.tag}
              </Badge>
              <h3 className="font-display text-xl sm:text-2xl md:text-3xl font-extrabold text-white mt-1 mb-1 line-clamp-1">
                {currentDoctor.name}
              </h3>
              <div className="text-xs sm:text-sm md:text-base text-secondary font-semibold mb-2 sm:mb-3 line-clamp-1">
                {currentDoctor.role}
              </div>
              <p className="text-xs sm:text-sm md:text-base text-slate-200 leading-relaxed mb-4 sm:mb-5 italic max-w-[540px] line-clamp-3 sm:line-clamp-4 min-h-[3.75rem] sm:min-h-[4.5rem]">
                {currentDoctor.bio}
              </p>
              <div className="w-full sm:w-auto">
                <Button variant="teal" size="md" onClick={onOpenModal} className="w-full sm:w-auto">
                  Reservar Cita con este Especialista ➔
                </Button>
              </div>
            </div>

            {/* Doctor Image Frame */}
            <div className="reveal-right relative w-full h-[170px] sm:h-[230px] lg:h-full max-h-[340px] rounded-xl sm:rounded-2xl overflow-hidden shadow-2xl border border-secondary/25">
              <img
                src={currentDoctor.image}
                alt={currentDoctor.name}
                onError={(e) => {
                  const img = e.currentTarget;
                  if (!img.dataset.fallbackApplied) {
                    img.dataset.fallbackApplied = '1';
                    img.src = '/assets/images/dental_doctor.png';
                  }
                }}
                className={`w-full h-full object-cover object-top transition-all duration-700 ease-in-out ${
                  isTransitioning ? 'opacity-0 scale-95 blur-sm' : 'opacity-100 scale-100 blur-0'
                }`}
              />
            </div>
          </div>

          {/* Avatar Selector Strip (Single horizontal row to prevent height jumps) */}
          <div className="flex items-center justify-start sm:justify-center gap-3 sm:gap-5 mt-4 sm:mt-6 pt-5 sm:pt-6 border-t border-secondary/20 overflow-x-auto flex-nowrap scrollbar-none pb-1">
            {doctorsList.map((doc) => {
              const isActive = doc.id === selectedDoctorId;
              return (
                <button
                  key={doc.id}
                  onClick={() => handleSelectDoctor(doc.id)}
                  className={`shrink-0 flex flex-col items-center gap-1 sm:gap-1.5 cursor-pointer transition-all duration-500 ${
                    isActive ? 'opacity-100 -translate-y-1.5' : 'opacity-60 hover:opacity-100 hover:-translate-y-1'
                  }`}
                >
                  <img
                    src={doc.image}
                    alt={doc.name}
                    onError={(e) => {
                      const img = e.currentTarget;
                      if (!img.dataset.fallbackApplied) {
                        img.dataset.fallbackApplied = '1';
                        img.src = '/assets/images/dental_doctor.png';
                      }
                    }}
                    className={`w-11 h-11 sm:w-14 sm:h-14 rounded-full object-cover border-2 sm:border-3 transition-all duration-300 ${
                      isActive
                        ? 'border-primary shadow-[0_0_20px_rgba(0,194,224,0.5)]'
                        : 'border-transparent shadow-md'
                    }`}
                  />
                  <span
                    className={`text-small sm:text-xs font-semibold whitespace-nowrap ${
                      isActive ? 'text-white font-bold' : 'text-secondary'
                    }`}
                  >
                    {doc.shortName}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
