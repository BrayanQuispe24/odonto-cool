import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Calendar,
  Clock,
  User,
  UserPlus,
  Stethoscope,
  Building2,
  AlertTriangle,
  CheckCircle2,
  Info,
  XCircle,
  PlusCircle,
  Edit3,
  RotateCcw,
  Search,
  X,
} from 'lucide-react';
import type { Cita, CitaFormData, CitaEstado } from '../types/cita';
import type { Doctor } from '../../doctors/types/doctor';
import type { Paciente } from '../../patients/types/patient';
import type { Sucursal } from '../../sucursales/types/sucursal';
import { getDoctoresApi } from '../../doctors/services/doctorService';
import { getPacientesApi } from '../../patients/services/patientService';
import { getSucursalesApi } from '../../sucursales/services/sucursalService';
import { checkDisponibilidadApi, type DisponibilidadResponse } from '../services/citaService';
import { useAuthStore } from '../../auth/store/authStore';

interface CitaFormPanelProps {
  onSubmit: (data: CitaFormData) => Promise<void>;
  cita?: Cita | null;
  onCancelEdit?: () => void;
}

const timeToMinutes = (timeStr: string): number => {
  const [h, m] = timeStr.slice(0, 5).split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return 0;
  return h * 60 + m;
};

const minutesToTime = (totalMins: number): string => {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, Math.round(totalMins)));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
};

const parseSucursalRange = (rangeStr?: string): { start: number; end: number } => {
  if (!rangeStr) return { start: 8 * 60, end: 20 * 60 };
  const matches = rangeStr.match(/\d{2}:\d{2}/g);
  if (!matches || matches.length < 2) return { start: 8 * 60, end: 20 * 60 };
  const start = timeToMinutes(matches[0]);
  const end = timeToMinutes(matches[1]);
  return end > start ? { start, end } : { start: 8 * 60, end: 20 * 60 };
};

export const CitaFormPanel: React.FC<CitaFormPanelProps> = ({
  onSubmit,
  cita,
  onCancelEdit,
}) => {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const isDoctorRole = user?.rol?.nombre === 'Doctor';

  const [doctores, setDoctores] = useState<Doctor[]>([]);
  const [pacientes, setPacientes] = useState<Paciente[]>([]);
  const [sucursales, setSucursales] = useState<Sucursal[]>([]);

  const [doctorId, setDoctorId] = useState<number | ''>('');
  const [pacienteId, setPacienteId] = useState<number | ''>('');
  const [patientSearch, setPatientSearch] = useState('');
  const [isPatientDropdownOpen, setIsPatientDropdownOpen] = useState(false);
  const patientComboboxRef = useRef<HTMLDivElement>(null);
  const [isUnregisteredPatient, setIsUnregisteredPatient] = useState(false);
  const [nombreUnregistered, setNombreUnregistered] = useState('');
  const [sucursalId, setSucursalId] = useState<number | ''>('');
  const [fecha, setFecha] = useState(new Date().toISOString().split('T')[0]);
  const [horaInicio, setHoraInicio] = useState('09:00');
  const [horaFin, setHoraFin] = useState('09:30');
  const [durationPreset, setDurationPreset] = useState<number | null>(30);
  const [estado, setEstado] = useState<CitaEstado>('confirmada');

  const [disponibilidad, setDisponibilidad] = useState<DisponibilidadResponse | null>(null);
  const [checkingAvailability, setCheckingAvailability] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const resetFormState = (dList: Doctor[] = doctores) => {
    const today = new Date().toISOString().split('T')[0];
    setFecha(today);
    setHoraInicio('09:00');
    setHoraFin('09:30');
    setDurationPreset(30);
    setEstado('confirmada');
    setIsUnregisteredPatient(false);
    setNombreUnregistered('');
    setPacienteId('');
    setPatientSearch('');
    setIsPatientDropdownOpen(false);

    let defaultDoctorId: number | '' = '';
    if (isDoctorRole && user?.id) {
      const matchingDoctor = dList.find(d => String(d.usuario_id) === String(user.id));
      if (matchingDoctor) {
        defaultDoctorId = matchingDoctor.id;
      }
    }
    setDoctorId(defaultDoctorId);

    setSucursalId(isDoctorRole && user?.sucursal_id ? user.sucursal_id : '');
    setDisponibilidad(null);
    setError(null);
  };

  useEffect(() => {
    setError(null);
    setDisponibilidad(null);

    Promise.all([getDoctoresApi(), getPacientesApi(), getSucursalesApi()])
      .then(([dList, pList, sList]) => {
        setDoctores(dList);
        setPacientes(pList);
        setSucursales(sList);

        if (cita) {
          setDoctorId(cita.doctor_id);
          setSucursalId(cita.sucursal_id);
          setFecha(cita.fecha ? String(cita.fecha).split('T')[0] : new Date().toISOString().split('T')[0]);
          setHoraInicio(cita.hora_inicio ? String(cita.hora_inicio).substring(0, 5) : '09:00');
          setHoraFin(cita.hora_fin ? String(cita.hora_fin).substring(0, 5) : '09:30');
          setEstado(cita.estado || 'confirmada');

          if (cita.paciente_id) {
            setIsUnregisteredPatient(false);
            setPacienteId(cita.paciente_id);
            const matched = pList.find((p) => p.id === cita.paciente_id);
            setPatientSearch(matched ? `${matched.nombre} ${matched.apellido} (${matched.codigo_paciente})` : '');
            setNombreUnregistered('');
          } else {
            setIsUnregisteredPatient(true);
            setPacienteId('');
            setPatientSearch('');
            setNombreUnregistered(cita.nombre_paciente_unregistered || '');
          }
        } else {
          resetFormState(dList);
        }
      })
      .catch(() => {});
  }, [cita]);

  const verifyAvailability = useCallback(async () => {
    if (!doctorId || !sucursalId || !fecha) {
      setDisponibilidad(null);
      return;
    }

    setCheckingAvailability(true);
    try {
      const res = await checkDisponibilidadApi({
        doctor_id: Number(doctorId),
        sucursal_id: Number(sucursalId),
        fecha,
        hora_inicio: horaInicio,
        hora_fin: horaFin,
        ignore_cita_id: cita?.id,
      });
      setDisponibilidad(res);
    } catch {
      setDisponibilidad(null);
    } finally {
      setCheckingAvailability(false);
    }
  }, [doctorId, sucursalId, fecha, horaInicio, horaFin, cita]);

  useEffect(() => {
    if (doctorId && sucursalId && fecha) {
      const timer = setTimeout(() => {
        verifyAvailability();
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [doctorId, sucursalId, fecha, horaInicio, horaFin, verifyAvailability]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isDoctorRole && !cita) {
      setError('Solo los usuarios con rol Doctor están autorizados para registrar nuevas citas.');
      return;
    }

    if (!doctorId || !sucursalId || !fecha || !horaInicio || !horaFin) {
      setError('Doctor, Sucursal, Fecha y Horario son obligatorios.');
      return;
    }

    if (disponibilidad && !disponibilidad.disponible) {
      setError(disponibilidad.mensaje || 'El horario seleccionado no está disponible.');
      return;
    }

    if (!isUnregisteredPatient && !pacienteId) {
      setError('Debes seleccionar un paciente registrado o marcar la casilla de paciente no registrado.');
      return;
    }

    if (isUnregisteredPatient && !nombreUnregistered.trim()) {
      setError('Escribe el nombre del paciente no registrado.');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      await onSubmit({
        doctor_id: Number(doctorId),
        sucursal_id: Number(sucursalId),
        paciente_id: !isUnregisteredPatient && pacienteId ? Number(pacienteId) : null,
        nombre_paciente_unregistered: isUnregisteredPatient ? nombreUnregistered.trim() : null,
        fecha,
        hora_inicio: horaInicio,
        hora_fin: horaFin,
        estado,
      });
      if (!cita) {
        resetFormState();
      }
    } catch (err: any) {
      setError(getSafeErrorMessage(err, 'Error al guardar la cita médica.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        patientComboboxRef.current &&
        !patientComboboxRef.current.contains(event.target as Node)
      ) {
        setIsPatientDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filteredPacientes = useMemo(() => {
    const query = patientSearch.trim().toLowerCase();
    if (!query) return pacientes;
    return pacientes.filter((p) => {
      const fullName = `${p.nombre} ${p.apellido}`.toLowerCase();
      const code = (p.codigo_paciente || '').toLowerCase();
      const phone = (p.celular || '').toLowerCase();
      return fullName.includes(query) || code.includes(query) || phone.includes(query);
    });
  }, [pacientes, patientSearch]);

  const handleSelectPaciente = (p: Paciente) => {
    setPacienteId(p.id);
    setPatientSearch(`${p.nombre} ${p.apellido} (${p.codigo_paciente})`);
    setIsPatientDropdownOpen(false);
  };

  const handleClearPaciente = () => {
    setPacienteId('');
    setPatientSearch('');
    setIsPatientDropdownOpen(true);
  };

  const filteredDoctores = useMemo(() => {
    if (!sucursalId) return [];
    return doctores.filter((d) => Number(d.sucursal_id) === Number(sucursalId));
  }, [doctores, sucursalId]);

  useEffect(() => {
    if (doctorId && sucursalId) {
      const belongs = doctores.some(
        (d) => Number(d.id) === Number(doctorId) && Number(d.sucursal_id) === Number(sucursalId)
      );
      if (!belongs) {
        setDoctorId('');
      }
    }
  }, [sucursalId, doctores, doctorId]);

  const isInvalidTimeRange = timeToMinutes(horaFin) <= timeToMinutes(horaInicio);

  const timelineData = useMemo(() => {
    const { start: dayStart, end: dayEnd } = parseSucursalRange(disponibilidad?.horario_sucursal);
    const totalMinutes = Math.max(dayEnd - dayStart, 60);

    const occupied = (disponibilidad?.citas_ocupadas || [])
      .map((c) => ({
        id: c.id,
        paciente: c.paciente,
        hora_inicio: c.hora_inicio.slice(0, 5),
        hora_fin: c.hora_fin.slice(0, 5),
        start: Math.max(dayStart, timeToMinutes(c.hora_inicio)),
        end: Math.min(dayEnd, timeToMinutes(c.hora_fin)),
      }))
      .filter((c) => c.end > c.start)
      .sort((a, b) => a.start - b.start);

    type Segment =
      | { type: 'free'; start: number; end: number }
      | { type: 'busy'; start: number; end: number; id: number; paciente: string; hora_inicio: string; hora_fin: string };

    const segments: Segment[] = [];
    let cursor = dayStart;

    for (const item of occupied) {
      if (item.start > cursor) {
        segments.push({ type: 'free', start: cursor, end: item.start });
      }
      if (item.end > cursor) {
        segments.push({
          type: 'busy',
          start: Math.max(cursor, item.start),
          end: item.end,
          id: item.id,
          paciente: item.paciente,
          hora_inicio: item.hora_inicio,
          hora_fin: item.hora_fin,
        });
        cursor = item.end;
      }
    }

    if (cursor < dayEnd) {
      segments.push({ type: 'free', start: cursor, end: dayEnd });
    }

    const selStart = timeToMinutes(horaInicio);
    const selEnd = timeToMinutes(horaFin);
    const clampedSelStart = Math.max(dayStart, Math.min(dayEnd, selStart));
    const clampedSelEnd = Math.max(clampedSelStart, Math.min(dayEnd, selEnd));

    const ticks: number[] = [];
    for (let t = dayStart; t <= dayEnd; t += 120) {
      ticks.push(t);
    }
    if (ticks[ticks.length - 1] !== dayEnd) {
      ticks.push(dayEnd);
    }

    return {
      dayStart,
      dayEnd,
      totalMinutes,
      segments,
      ticks,
      selectionLeftPct: ((clampedSelStart - dayStart) / totalMinutes) * 100,
      selectionWidthPct: ((clampedSelEnd - clampedSelStart) / totalMinutes) * 100,
    };
  }, [disponibilidad, horaInicio, horaFin]);

  const handleSelectDuration = (mins: number) => {
    setDurationPreset(mins);
    const startMins = timeToMinutes(horaInicio);
    setHoraFin(minutesToTime(startMins + mins));
  };

  const handleHoraInicioChange = (newStart: string) => {
    setHoraInicio(newStart);
    if (durationPreset && newStart) {
      setHoraFin(minutesToTime(timeToMinutes(newStart) + durationPreset));
    }
  };

  const handleHoraFinChange = (newEnd: string) => {
    setHoraFin(newEnd);
    const diff = timeToMinutes(newEnd) - timeToMinutes(horaInicio);
    setDurationPreset([30, 45, 60].includes(diff) ? diff : null);
  };

  const handleTimelineSegmentClick = (
    e: React.MouseEvent<HTMLButtonElement>,
    segStart: number,
    segEnd: number
  ) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = rect.width > 0 ? Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)) : 0;
    const rawMinute = segStart + ratio * (segEnd - segStart);
    // Snap to 15-minute increments while staying inside the free gap
    const duration = durationPreset || Math.max(15, timeToMinutes(horaFin) - timeToMinutes(horaInicio)) || 30;
    const maxStart = Math.max(segStart, segEnd - Math.min(duration, segEnd - segStart));
    const snappedStart = Math.max(segStart, Math.min(maxStart, Math.floor(rawMinute / 15) * 15));
    const endMins = Math.min(segEnd, snappedStart + duration);

    setHoraInicio(minutesToTime(snappedStart));
    setHoraFin(minutesToTime(endMins));
  };

  const handleSelectNextFreeSlot = () => {
    const duration = durationPreset || Math.max(15, timeToMinutes(horaFin) - timeToMinutes(horaInicio)) || 30;
    const freeSeg = timelineData.segments.find(
      (s) => s.type === 'free' && s.end - s.start >= duration
    );
    if (freeSeg) {
      setHoraInicio(minutesToTime(freeSeg.start));
      setHoraFin(minutesToTime(freeSeg.start + duration));
    }
  };

  const nextFreeSlotStart = useMemo(() => {
    const duration = durationPreset || Math.max(15, timeToMinutes(horaFin) - timeToMinutes(horaInicio)) || 30;
    const freeSeg = timelineData.segments.find(
      (s) => s.type === 'free' && s.end - s.start >= duration
    );
    return freeSeg ? minutesToTime(freeSeg.start) : null;
  }, [timelineData.segments, durationPreset, horaInicio, horaFin]);

  const hourlySlots = useMemo(() => {
    const slots: number[] = [];
    for (let t = timelineData.dayStart; t < timelineData.dayEnd; t += 60) {
      slots.push(t);
    }
    return slots;
  }, [timelineData.dayStart, timelineData.dayEnd]);

  const isFormDisabled =
    isSubmitting ||
    (!isDoctorRole && !cita) ||
    isInvalidTimeRange ||
    (disponibilidad !== null && !disponibilidad.disponible);

  return (
    <div className="bg-white dark:bg-dark-surface rounded-sm border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col sticky top-6">
      {/* Panel Header */}
      <div className="p-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-dark-bg flex items-center justify-between">
        <h3 className="text-small font-bold uppercase tracking-wider text-primary-dark dark:text-slate-300 flex items-center gap-1.5">
          {cita ? (
            <>
              <Edit3 size={13} className="text-primary dark:text-secondary" />
              <span>Editar Cita {cita.numero_cita ? `#${cita.numero_cita}` : ''}</span>
            </>
          ) : (
            <>
              <PlusCircle size={13} className="text-primary dark:text-secondary" />
              <span>Registrar Nueva Cita Médica</span>
            </>
          )}
        </h3>

        {cita && onCancelEdit && (
          <button
            type="button"
            onClick={onCancelEdit}
            className="px-2 py-1 rounded bg-slate-200 hover:bg-slate-300 dark:bg-dark-surface dark:hover:bg-[#0840A8] border border-slate-300 dark:border-slate-700 text-tiny font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1 transition-colors cursor-pointer"
            title="Cancelar edición"
          >
            <RotateCcw size={11} />
            <span>Cancelar</span>
          </button>
        )}
      </div>

      {/* Form Body */}
      <form onSubmit={handleSubmit} className="p-4 flex flex-col gap-4">
        {!isDoctorRole && !cita && (
          <div className="p-2.5 rounded-sm bg-amber-50 dark:bg-amber-900/30 border border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-400 text-small font-semibold flex items-center gap-2 shadow-sm">
            <AlertTriangle size={14} className="shrink-0" />
            <span>Solo usuarios con rol Doctor están autorizados para registrar nuevas citas.</span>
          </div>
        )}

        {error && (
          <div className="p-2.5 rounded-sm bg-rose-50 dark:bg-rose-900/30 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-400 text-small font-semibold shadow-sm">
            {error}
          </div>
        )}

        {/* TWO-COLUMN GRID */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          
          {/* COLUMN 1: General Info */}
          <div className="space-y-3">
            {/* Paciente Selector / Input */}
            <div>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-1">
                <label className="text-small font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                  <User size={11} className="text-primary" />
                  Paciente <span className="text-rose-500">*</span>
                </label>
                <label className="flex items-center gap-1.5 text-tiny text-slate-600 dark:text-slate-400 font-semibold cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={isUnregisteredPatient}
                    onChange={(e) => {
                      setIsUnregisteredPatient(e.target.checked);
                      setPacienteId('');
                      setPatientSearch('');
                      setIsPatientDropdownOpen(false);
                      setNombreUnregistered('');
                    }}
                    className="rounded border-slate-300 text-primary focus:ring-primary"
                  />
                  <span>No registrado</span>
                </label>
              </div>

              {isUnregisteredPatient ? (
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={nombreUnregistered}
                    onChange={(e) => setNombreUnregistered(e.target.value)}
                    required={isUnregisteredPatient}
                    placeholder="Escriba nombre completo del paciente..."
                    className="flex-1 min-w-0 px-2.5 py-1.5 rounded-sm border border-slate-300 dark:border-slate-700 bg-white dark:bg-dark-bg text-primary-dark dark:text-white text-small font-medium focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      navigate('/dashboard/patients', {
                        state: {
                          openRegisterForm: true,
                          prefillNombre: nombreUnregistered.trim(),
                        },
                      })
                    }
                    title="Ir al formulario de registro de pacientes"
                    className="shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-sm bg-[#0077D4] hover:bg-[#0840A8] text-white text-tiny font-bold transition-colors cursor-pointer"
                  >
                    <UserPlus size={13} />
                    <span>Registrar paciente</span>
                  </button>
                </div>
              ) : (
                <div ref={patientComboboxRef} className="relative">
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-2.5 flex items-center pointer-events-none text-slate-400">
                      <Search size={13} />
                    </div>
                    <input
                      type="text"
                      value={patientSearch}
                      onFocus={() => setIsPatientDropdownOpen(true)}
                      onChange={(e) => {
                        setPatientSearch(e.target.value);
                        if (pacienteId) setPacienteId('');
                        setIsPatientDropdownOpen(true);
                      }}
                      placeholder="Buscar paciente por nombre, código o celular..."
                      className="w-full pl-8 pr-7 py-1.5 rounded-sm border border-slate-300 dark:border-slate-700 bg-white dark:bg-dark-bg text-primary-dark dark:text-white text-small font-medium placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                    />
                    {(patientSearch || pacienteId) && (
                      <button
                        type="button"
                        onClick={handleClearPaciente}
                        title="Limpiar selección"
                        className="absolute inset-y-0 right-0 pr-2 flex items-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                      >
                        <X size={13} />
                      </button>
                    )}
                  </div>

                  {isPatientDropdownOpen && (
                    <div className="absolute z-30 mt-1 w-full max-h-52 overflow-y-auto rounded-sm border border-slate-300 dark:border-slate-700 bg-white dark:bg-dark-surface shadow-sm divide-y divide-slate-100 dark:divide-slate-800">
                      {filteredPacientes.length === 0 ? (
                        <div className="px-3 py-2.5 text-tiny text-slate-500 dark:text-slate-400">
                          No se encontraron pacientes registrados.
                        </div>
                      ) : (
                        filteredPacientes.map((p) => {
                          const isSelected = pacienteId === p.id;
                          return (
                            <button
                              key={p.id}
                              type="button"
                              onClick={() => handleSelectPaciente(p)}
                              className={`w-full text-left px-3 py-2 flex items-center justify-between gap-2 text-small cursor-pointer transition-colors ${
                                isSelected
                                  ? 'bg-[#0077D4]/10 dark:bg-[#0077D4]/30 text-primary dark:text-secondary font-bold'
                                  : 'text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-dark-bg/70 font-medium'
                              }`}
                            >
                              <span className="truncate">
                                {p.nombre} {p.apellido}
                              </span>
                              <span className="text-tiny font-mono text-slate-500 dark:text-slate-400 shrink-0">
                                {p.codigo_paciente}
                                {p.celular ? ` • ${p.celular}` : ''}
                              </span>
                            </button>
                          );
                        })
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Doctor */}
            <div>
              <label className="block text-small font-bold text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-1">
                <Stethoscope size={11} className="text-primary" />
                Doctor Asignado <span className="text-rose-500">*</span>
              </label>
              <select
                value={doctorId}
                onChange={(e) => setDoctorId(e.target.value ? Number(e.target.value) : '')}
                required
                disabled={!sucursalId}
                className="w-full px-2.5 py-1.5 rounded-sm border border-slate-300 dark:border-slate-700 bg-white dark:bg-dark-bg text-primary-dark dark:text-white text-small font-medium focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary disabled:opacity-60"
              >
                <option value="">
                  {!sucursalId
                    ? '-- Selecciona primero una sucursal --'
                    : filteredDoctores.length === 0
                    ? '-- No hay doctores asignados a esta sucursal --'
                    : '-- Seleccionar Doctor --'}
                </option>
                {filteredDoctores.map((d) => (
                  <option key={d.id} value={d.id}>
                    Dr. {d.nombre} {d.apellido}
                  </option>
                ))}
              </select>
            </div>

            {/* Sucursal */}
            <div>
              <label className="block text-small font-bold text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-1">
                <Building2 size={11} className="text-primary" />
                Sucursal <span className="text-rose-500">*</span>
              </label>
              <select
                value={sucursalId}
                onChange={(e) => setSucursalId(e.target.value ? Number(e.target.value) : '')}
                required
                disabled={isDoctorRole}
                className="w-full px-2.5 py-1.5 rounded-sm border border-slate-300 dark:border-slate-700 bg-white dark:bg-dark-bg text-primary-dark dark:text-white text-small font-medium focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary disabled:opacity-60"
              >
                <option value="">-- Seleccionar Sucursal --</option>
                {sucursales.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.nombre || s.ubicacion} ({s.codigo_sucursal})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* COLUMN 2: Fecha y Estado */}
          <div className="space-y-3">
            {/* Fecha */}
            <div>
              <label className="block text-small font-bold text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-1">
                <Calendar size={11} className="text-primary" />
                Fecha de la Cita <span className="text-rose-500">*</span>
              </label>
              <input
                type="date"
                value={fecha}
                onChange={(e) => setFecha(e.target.value)}
                required
                className="w-full px-2.5 py-1.5 rounded-sm border border-slate-300 dark:border-slate-700 bg-white dark:bg-dark-bg text-primary-dark dark:text-white text-small font-medium focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
              />
            </div>

            {/* Horarios + Duración rápida integrada en el label */}
            <div className="space-y-1">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-small font-bold text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-1">
                    <Clock size={11} className="text-primary" />
                    Hora Inicio <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="time"
                    value={horaInicio}
                    onChange={(e) => handleHoraInicioChange(e.target.value)}
                    required
                    className="w-full px-2.5 py-1.5 rounded-sm border border-slate-300 dark:border-slate-700 bg-white dark:bg-dark-bg text-primary-dark dark:text-white text-small font-medium focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between gap-1 mb-1">
                    <label className="text-small font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                      <Clock size={11} className="text-primary" />
                      Hora Fin <span className="text-rose-500">*</span>
                    </label>
                    <div className="flex items-center gap-0.5">
                      {[30, 45, 60].map((mins) => (
                        <button
                          key={mins}
                          type="button"
                          onClick={() => handleSelectDuration(mins)}
                          title={`Duración rápida: ${mins} minutos`}
                          className={`px-1.5 py-0.5 rounded-sm text-[10px] leading-none font-bold border transition-colors cursor-pointer ${
                            durationPreset === mins
                              ? 'bg-[#0077D4] border-[#0077D4] text-white'
                              : 'bg-white dark:bg-dark-bg border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-primary'
                          }`}
                        >
                          {mins}m
                        </button>
                      ))}
                    </div>
                  </div>
                  <input
                    type="time"
                    value={horaFin}
                    onChange={(e) => handleHoraFinChange(e.target.value)}
                    required
                    className={`w-full px-2.5 py-1.5 rounded-sm border bg-white dark:bg-dark-bg text-primary-dark dark:text-white text-small font-medium focus:outline-none focus:ring-1 ${
                      isInvalidTimeRange
                        ? 'border-rose-500 focus:border-rose-500 focus:ring-rose-500'
                        : 'border-slate-300 dark:border-slate-700 focus:border-primary focus:ring-primary'
                    }`}
                  />
                </div>
              </div>

              {isInvalidTimeRange && (
                <p className="text-tiny font-semibold text-rose-600 dark:text-rose-400">
                  La hora de fin debe ser mayor a la hora de inicio.
                </p>
              )}
            </div>

            {/* Estado */}
            <div>
              <label className="block text-small font-bold text-slate-700 dark:text-slate-300 mb-1">
                Estado de la Cita
              </label>
              <select
                value={estado}
                onChange={(e) => setEstado(e.target.value as CitaEstado)}
                disabled={!isDoctorRole}
                className="w-full px-2.5 py-1.5 rounded-sm border border-slate-300 dark:border-slate-700 bg-white dark:bg-dark-bg text-primary-dark dark:text-white text-small font-medium focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary disabled:opacity-60"
              >
                <option value="confirmada">Confirmada (Aprobada)</option>
                <option value="pendiente">Pendiente</option>
                <option value="finalizada">Finalizada</option>
                <option value="cancelada">Cancelada</option>
              </select>
              {!isDoctorRole && (
                <p className="text-micro text-amber-600 dark:text-amber-400 mt-1">
                  * Solo doctores pueden cambiar el estado.
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Interactive Enterprise Timeline Bar (1-click Hourly Blocks + Next Free Slot) */}
        {doctorId && sucursalId && fecha && (
          <div className="p-3 rounded-sm bg-slate-50 dark:bg-dark-bg border border-slate-200 dark:border-slate-800 space-y-2">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <span className="text-tiny font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                Agenda del Día ({minutesToTime(timelineData.dayStart)} - {minutesToTime(timelineData.dayEnd)})
              </span>
              {nextFreeSlotStart && (
                <button
                  type="button"
                  onClick={handleSelectNextFreeSlot}
                  className="px-2.5 py-1 rounded-sm bg-[#0077D4]/10 hover:bg-[#0077D4] text-primary dark:text-secondary hover:text-white border border-primary/30 text-tiny font-bold transition-colors cursor-pointer self-start sm:self-auto"
                >
                  Usar próximo libre ({nextFreeSlotStart})
                </button>
              )}
            </div>

            {/* Single-row Hourly Timeline Bar */}
            <div className="relative h-9 w-full rounded-sm border border-slate-300 dark:border-slate-700 bg-white dark:bg-dark-surface overflow-hidden">
              {/* Clickable 1-hour columns with visible labels */}
              <div className="grid h-full w-full" style={{ gridTemplateColumns: `repeat(${hourlySlots.length}, minmax(0, 1fr))` }}>
                {hourlySlots.map((slotStart) => {
                  const slotEnd = Math.min(timelineData.dayEnd, slotStart + 60);
                  const isFullyBusy = timelineData.segments.some(
                    (s) => s.type === 'busy' && s.start <= slotStart && s.end >= slotEnd
                  );
                  const hourLabel = `${String(Math.floor(slotStart / 60)).padStart(2, '0')}:00`;

                  return (
                    <button
                      key={slotStart}
                      type="button"
                      disabled={isFullyBusy}
                      onClick={(e) => handleTimelineSegmentClick(e, slotStart, slotEnd)}
                      title={isFullyBusy ? `${hourLabel} Ocupado` : `Elegir desde ${hourLabel}`}
                      className={`h-full border-r border-slate-200 dark:border-slate-700/80 last:border-r-0 text-[10px] font-mono font-semibold flex items-center justify-center transition-colors ${
                        isFullyBusy
                          ? 'bg-slate-100 dark:bg-slate-900/50 text-slate-400 cursor-not-allowed'
                          : 'text-slate-600 dark:text-slate-300 hover:bg-[#0077D4]/15 dark:hover:bg-[#0077D4]/25 cursor-pointer'
                      }`}
                    >
                      {String(Math.floor(slotStart / 60)).padStart(2, '0')}h
                    </button>
                  );
                })}
              </div>

              {/* Occupied Appointment Overlays */}
              {timelineData.segments
                .filter((s): s is Extract<typeof s, { type: 'busy' }> => s.type === 'busy')
                .map((seg, idx) => {
                  const leftPct = ((seg.start - timelineData.dayStart) / timelineData.totalMinutes) * 100;
                  const widthPct = ((seg.end - seg.start) / timelineData.totalMinutes) * 100;
                  return (
                    <div
                      key={`busy-${seg.id}-${idx}`}
                      style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                      title={`Ocupado: ${seg.hora_inicio} - ${seg.hora_fin} (${seg.paciente})`}
                      className="absolute top-0 bottom-0 bg-rose-500/30 dark:bg-rose-800/70 border-x border-rose-500/70 cursor-not-allowed flex items-center justify-center overflow-hidden"
                    >
                      {widthPct >= 6 && (
                        <span className="text-[9px] font-mono font-bold text-rose-800 dark:text-rose-200 truncate px-0.5">
                          Ocup.
                        </span>
                      )}
                    </div>
                  );
                })}

              {/* Current Selection Overlay */}
              {!isInvalidTimeRange && timelineData.selectionWidthPct > 0 && (
                <div
                  style={{
                    left: `${timelineData.selectionLeftPct}%`,
                    width: `${timelineData.selectionWidthPct}%`,
                  }}
                  className={`absolute top-0 bottom-0 pointer-events-none flex items-center justify-center border-x transition-all duration-150 ${
                    disponibilidad && !disponibilidad.disponible
                      ? 'bg-rose-600 border-rose-400 text-white'
                      : 'bg-[#0077D4] border-[#00C2E0] text-white'
                  }`}
                >
                  {timelineData.selectionWidthPct >= 5 && (
                    <span className="text-[9px] font-mono font-bold truncate px-1">
                      {horaInicio}
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* Compact Legend */}
            <div className="flex flex-wrap items-center gap-4 pt-1 text-micro text-slate-600 dark:text-slate-400">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#0077D4] inline-block" />
                Tu cita ({horaInicio} - {horaFin})
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-rose-500/50 border border-rose-500/70 inline-block" />
                Ocupado ({disponibilidad?.citas_ocupadas?.length ?? 0})
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-white dark:bg-dark-surface border border-slate-300 dark:border-slate-700 inline-block" />
                Haz clic en una hora para elegirla
              </span>
            </div>
          </div>
        )}

        {/* Live Availability verification output */}
        {disponibilidad && (
          <div className="space-y-1.5 mt-2">
            {disponibilidad.disponible ? (
              <div className="p-2.5 rounded-sm bg-cyan-50 dark:bg-cyan-900/30 border border-cyan-200 dark:border-cyan-800 text-primary dark:text-secondary text-small font-semibold flex items-center gap-2 shadow-sm">
                <CheckCircle2 size={14} className="shrink-0" />
                <div>
                  <div>Horario Disponible para la Cita</div>
                  <div className="text-micro font-normal opacity-80">
                    Atención sucursal: {disponibilidad.horario_sucursal}
                  </div>
                </div>
              </div>
            ) : disponibilidad.fuera_horario_sucursal ? (
              <div className="p-2.5 rounded-sm bg-amber-50 dark:bg-amber-900/30 border border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-400 text-small font-semibold flex items-center gap-2 shadow-sm">
                <AlertTriangle size={14} className="shrink-0" />
                <div>
                  <div>{disponibilidad.mensaje}</div>
                  <div className="text-micro font-normal opacity-80">
                    Horario de sucursal: {disponibilidad.horario_sucursal}
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-2.5 rounded-sm bg-rose-50 dark:bg-rose-900/30 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-400 text-small font-semibold flex items-center gap-2 shadow-sm">
                <XCircle size={14} className="shrink-0" />
                <div>
                  <div>Conflicto de Horario</div>
                  <div className="text-micro font-normal opacity-80">
                    {disponibilidad.mensaje}
                  </div>
                </div>
              </div>
            )}

            {disponibilidad.citas_ocupadas && disponibilidad.citas_ocupadas.length > 0 && (
              <div className="p-2.5 rounded-sm bg-slate-50 dark:bg-dark-bg border border-slate-200 dark:border-slate-800 space-y-1.5">
                <div className="text-tiny font-bold text-slate-700 dark:text-slate-300 flex items-center justify-between">
                  <span>Citas agendadas en la fecha:</span>
                  <span className="font-mono">({disponibilidad.citas_ocupadas.length})</span>
                </div>
                <div className="flex flex-wrap gap-1">
                  {disponibilidad.citas_ocupadas.map((c) => (
                    <span
                      key={c.id}
                      className="px-1.5 py-0.5 rounded-sm bg-rose-50 border border-rose-200 text-rose-700 dark:bg-rose-900/30 dark:border-rose-800 dark:text-rose-400 text-micro font-mono font-bold flex items-center gap-1"
                    >
                      <Clock size={9} />
                      {c.hora_inicio} - {c.hora_fin} ({c.paciente})
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {checkingAvailability && (
          <div className="text-tiny text-primary dark:text-secondary font-medium flex items-center gap-1 mt-1">
            <Info size={11} className="animate-spin" />
            <span>Verificando disponibilidad...</span>
          </div>
        )}

        {/* Action Buttons */}
        <div className="pt-3 mt-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-2">
          {cita && onCancelEdit && (
            <button
              type="button"
              onClick={onCancelEdit}
              className="px-4 py-1.5 rounded bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-600 text-small font-semibold transition-colors"
            >
              Cancelar
            </button>
          )}

          <button
            type="submit"
            disabled={isFormDisabled}
            className="px-6 py-1.5 rounded bg-[#0077D4] hover:bg-[#0840A8] text-white text-small font-bold shadow-sm disabled:opacity-50 transition-colors flex items-center justify-center gap-1.5"
          >
            <CheckCircle2 size={13} />
            <span>{isSubmitting ? 'Guardando...' : cita ? 'Guardar Cambios' : 'Registrar Cita'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};

import { getSafeErrorMessage } from '../../../utils/errorHandler';