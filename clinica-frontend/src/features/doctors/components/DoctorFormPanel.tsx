import React, { useState, useEffect, useRef } from 'react';
import { X, Plus, Trash2, Stethoscope, Save, Camera } from 'lucide-react';
import { toast } from 'sonner';
import type { Doctor, DoctorFormData } from '../types/doctor';
import type { User } from '../../auth/store/authStore';
import type { Sucursal } from '../../sucursales/types/sucursal';
import { getUsersApi } from '../../users/services/userService';
import { getSucursalesApi } from '../../sucursales/services/sucursalService';
import { getDoctoresApi, uploadDoctorFotoApi, deleteDoctorFotoApi } from '../services/doctorService';
import { UserAvatar } from '../../../components/common/UserAvatar';
import { useAuthStore } from '../../auth/store/authStore';

interface DoctorFormPanelProps {
  onSubmit: (data: DoctorFormData, fotoFile?: File | null) => Promise<void>;
  onCancel: () => void;
  onDoctorUpdated?: (doctor: Doctor) => void;
  doctor?: Doctor | null;
  isReadOnly?: boolean;
}

export const DoctorFormPanel: React.FC<DoctorFormPanelProps> = ({
  onSubmit,
  onCancel,
  onDoctorUpdated,
  doctor,
  isReadOnly = false,
}) => {
  const currentUser = useAuthStore((state) => state.user);
  const updateCurrentUserState = useAuthStore((state) => state.updateUser);
  const [users, setUsers] = useState<User[]>([]);
  const [linkedDoctorUserIds, setLinkedDoctorUserIds] = useState<Set<number>>(new Set());
  const [sucursales, setSucursales] = useState<Sucursal[]>([]);
  const [usuarioId, setUsuarioId] = useState<number | ''>('');
  const [sucursalId, setSucursalId] = useState<number | ''>('');
  const [nombre, setNombre] = useState('');
  const [apellido, setApellido] = useState('');
  const [telefonos, setTelefonos] = useState<string[]>(['']);
  const [especialidades, setEspecialidades] = useState<string[]>(['Ortodoncia']);
  const [nuevaEspecialidad, setNuevaEspecialidad] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fotoUrl, setFotoUrl] = useState<string | null>(null);
  const [pendingFotoFile, setPendingFotoFile] = useState<File | null>(null);
  const [pendingPreviewUrl, setPendingPreviewUrl] = useState<string | null>(null);
  const [isFotoLoading, setIsFotoLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    Promise.all([getUsersApi(), getSucursalesApi(), getDoctoresApi()])
      .then(([uList, sList, dList]) => {
        setUsers(uList);
        setSucursales(sList);
        setLinkedDoctorUserIds(new Set(dList.map((d) => Number(d.usuario_id))));
      })
      .catch(() => {});
  }, [doctor]);

  useEffect(() => {
    if (doctor) {
      setUsuarioId(doctor.usuario_id);
      setSucursalId(doctor.sucursal_id || '');
      setNombre(doctor.nombre || '');
      setApellido(doctor.apellido || '');
      setTelefonos(doctor.telefonos && doctor.telefonos.length > 0 ? doctor.telefonos : ['']);
      setEspecialidades(
        doctor.especialidades && doctor.especialidades.length > 0
          ? doctor.especialidades
          : ['Ortodoncia']
      );
      setFotoUrl(doctor.usuario?.foto_perfil || null);
      setPendingFotoFile(null);
      setPendingPreviewUrl(null);
    } else {
      setUsuarioId('');
      setSucursalId('');
      setNombre('');
      setApellido('');
      setTelefonos(['']);
      setEspecialidades(['Ortodoncia']);
      setFotoUrl(null);
      setPendingFotoFile(null);
      setPendingPreviewUrl(null);
    }
    setError(null);
  }, [doctor]);

  useEffect(() => {
    return () => {
      if (pendingPreviewUrl) {
        URL.revokeObjectURL(pendingPreviewUrl);
      }
    };
  }, [pendingPreviewUrl]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const validTypes = ['image/jpeg', 'image/png', 'image/jpg', 'image/webp'];
    if (!validTypes.includes(file.type)) {
      toast.error('Solo se permiten imágenes JPG, PNG o WEBP.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.error('La imagen no debe superar los 2MB.');
      return;
    }

    if (doctor) {
      setIsFotoLoading(true);
      try {
        const updated = await uploadDoctorFotoApi(doctor.id, file);
        setFotoUrl(updated.usuario?.foto_perfil || null);
        if (updated.usuario && currentUser && Number(updated.usuario_id) === Number(currentUser.id)) {
          updateCurrentUserState(updated.usuario);
        }
        onDoctorUpdated?.(updated);
        toast.success('Foto del doctor actualizada');
      } catch (err: any) {
        toast.error(getSafeErrorMessage(err, 'Error al subir la foto del doctor'));
      } finally {
        setIsFotoLoading(false);
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    } else {
      if (pendingPreviewUrl) URL.revokeObjectURL(pendingPreviewUrl);
      setPendingFotoFile(file);
      setPendingPreviewUrl(URL.createObjectURL(file));
    }
  };

  const handleDeleteFoto = async () => {
    if (doctor) {
      setIsFotoLoading(true);
      try {
        const updated = await deleteDoctorFotoApi(doctor.id);
        setFotoUrl(null);
        if (updated.usuario && currentUser && Number(updated.usuario_id) === Number(currentUser.id)) {
          updateCurrentUserState(updated.usuario);
        }
        onDoctorUpdated?.(updated);
        toast.info('Foto del doctor eliminada');
      } catch (err: any) {
        toast.error(getSafeErrorMessage(err, 'Error al eliminar la foto'));
      } finally {
        setIsFotoLoading(false);
      }
    } else {
      if (pendingPreviewUrl) URL.revokeObjectURL(pendingPreviewUrl);
      setPendingFotoFile(null);
      setPendingPreviewUrl(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleAddTelefono = () => {
    setTelefonos((prev) => [...prev, '']);
  };

  const handleRemoveTelefono = (index: number) => {
    setTelefonos((prev) => prev.filter((_, i) => i !== index));
  };

  const handleTelefonoChange = (index: number, value: string) => {
    setTelefonos((prev) => {
      const next = [...prev];
      next[index] = value;
      return next;
    });
  };

  const handleAddEspecialidad = () => {
    if (nuevaEspecialidad.trim() && !especialidades.includes(nuevaEspecialidad.trim())) {
      setEspecialidades((prev) => [...prev, nuevaEspecialidad.trim()]);
      setNuevaEspecialidad('');
    }
  };

  const handleRemoveEspecialidad = (spec: string) => {
    setEspecialidades((prev) => prev.filter((s) => s !== spec));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isReadOnly) {
      onCancel();
      return;
    }

    if (!usuarioId) {
      setError('Debes seleccionar un usuario del sistema para vincular al doctor.');
      return;
    }
    if (!sucursalId) {
      setError('Debes seleccionar la sucursal a la que se asignará el doctor.');
      return;
    }
    if (!nombre.trim() || !apellido.trim()) {
      setError('Nombre y apellido son campos obligatorios.');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      await onSubmit(
        {
          usuario_id: Number(usuarioId),
          sucursal_id: Number(sucursalId),
          nombre: nombre.trim(),
          apellido: apellido.trim(),
          telefonos: telefonos.filter((t) => t.trim() !== ''),
          especialidades: especialidades,
        },
        pendingFotoFile
      );
    } catch (err: any) {
      setError(getSafeErrorMessage(err, 'Error al guardar el doctor'));
      setIsSubmitting(false);
    }
  };

  const isEdit = Boolean(doctor);

  const availableUsers = users.filter((u) => {
    if (isEdit && doctor && Number(u.id) === Number(doctor.usuario_id)) {
      return true;
    }
    return !u.doctor && !linkedDoctorUserIds.has(Number(u.id));
  });

  return (
    <div className="bg-white dark:bg-dark-surface border border-slate-200 dark:border-slate-800 rounded-sm shadow-sm flex flex-col">
      {/* Header */}
      <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-dark-bg flex items-center justify-between">
        <h3 className="text-sm font-bold flex items-center gap-2 text-primary-dark dark:text-white uppercase tracking-wider">
          <Stethoscope className="text-primary dark:text-secondary" size={18} />
          {isReadOnly
            ? 'Detalles del Doctor'
            : isEdit
            ? 'Editar Doctor'
            : 'Registrar Nuevo Doctor'}
        </h3>
        <button
          onClick={onCancel}
          className="p-1 rounded text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer transition-colors"
        >
          <X size={18} />
        </button>
      </div>

      {/* Form Body */}
      <form onSubmit={handleSubmit} className="p-6 space-y-6">
        {error && (
          <div className="p-3 rounded-sm bg-rose-50 dark:bg-rose-900/30 border border-rose-200 dark:border-rose-800/50 text-rose-700 dark:text-rose-400 text-xs font-semibold">
            {error}
          </div>
        )}

        {/* Foto del Doctor (para perfil y landing page) */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 p-4 rounded-sm border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-dark-bg/50">
          <UserAvatar
            src={pendingPreviewUrl || fotoUrl}
            name={`${nombre} ${apellido}`.trim() || 'Doctor'}
            size="xl"
          />
          <div className="flex-1 min-w-0 space-y-1.5">
            <div className="text-small font-bold text-primary-dark dark:text-white">
              Fotografía del Especialista
            </div>
            <p className="text-tiny text-slate-500 dark:text-slate-400">
              Se mostrará en el perfil del doctor y en la sección de especialistas de la Landing Page (JPG, PNG o WEBP, máx. 2MB).
            </p>
            {!isReadOnly && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/jpg,image/webp"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={isFotoLoading}
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-sm bg-[#0077D4] hover:bg-[#0840A8] text-white text-tiny font-semibold transition-colors cursor-pointer disabled:opacity-50"
                >
                  <Camera size={13} />
                  <span>{isFotoLoading ? 'Subiendo...' : (pendingPreviewUrl || fotoUrl) ? 'Cambiar Foto' : 'Subir Foto'}</span>
                </button>
                {(pendingPreviewUrl || fotoUrl) && (
                  <button
                    type="button"
                    disabled={isFotoLoading}
                    onClick={handleDeleteFoto}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-sm border border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-900/30 text-tiny font-semibold transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <Trash2 size={12} />
                    <span>Eliminar</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Col 1 */}
          <div className="space-y-4">
            {/* Usuario del Sistema */}
            <div>
              <label className="block text-tiny font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                Usuario de Sistema Vinculado <span className="text-rose-500">*</span>
              </label>
              <select
                value={usuarioId}
                onChange={(e) => setUsuarioId(e.target.value ? Number(e.target.value) : '')}
                disabled={isReadOnly || isEdit}
                className="w-full px-2.5 py-1.5 rounded-sm text-small font-medium border border-slate-300 dark:border-slate-700 bg-white dark:bg-dark-surface text-primary-dark dark:text-white focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary disabled:opacity-60 transition-all cursor-pointer"
              >
                <option value="">-- Seleccionar Usuario --</option>
                {availableUsers.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name || u.email} ({u.rol?.nombre || 'Usuario'})
                  </option>
                ))}
              </select>
            </div>

            {/* Sucursal Asignada */}
            <div>
              <label className="block text-tiny font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                Sucursal Asignada <span className="text-rose-500">*</span>
              </label>
              <select
                value={sucursalId}
                onChange={(e) => setSucursalId(e.target.value ? Number(e.target.value) : '')}
                disabled={isReadOnly}
                className="w-full px-2.5 py-1.5 rounded-sm text-small font-medium border border-slate-300 dark:border-slate-700 bg-white dark:bg-dark-surface text-primary-dark dark:text-white focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary disabled:opacity-60 transition-all cursor-pointer"
              >
                <option value="">-- Seleccionar Sucursal --</option>
                {sucursales.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.nombre || s.ubicacion} ({s.codigo_sucursal})
                  </option>
                ))}
              </select>
            </div>

            {/* Nombre */}
            <div>
              <label className="block text-tiny font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                Nombre <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                disabled={isReadOnly}
                placeholder="Ej. Carlos"
                className="w-full px-2.5 py-1.5 rounded-sm text-small font-medium border border-slate-300 dark:border-slate-700 bg-white dark:bg-dark-surface text-primary-dark dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary disabled:opacity-60 transition-all"
              />
            </div>

            {/* Apellido */}
            <div>
              <label className="block text-tiny font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                Apellido <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={apellido}
                onChange={(e) => setApellido(e.target.value)}
                disabled={isReadOnly}
                placeholder="Ej. Mendoza"
                className="w-full px-2.5 py-1.5 rounded-sm text-small font-medium border border-slate-300 dark:border-slate-700 bg-white dark:bg-dark-surface text-primary-dark dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary disabled:opacity-60 transition-all"
              />
            </div>
          </div>

          {/* Col 2 */}
          <div className="space-y-4">
            {/* Especialidades */}
            <div>
              <label className="block text-tiny font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                Especialidades Médicas
              </label>
              <div className="flex flex-wrap gap-1.5 mb-2">
                {especialidades.map((spec, i) => (
                  <span
                    key={i}
                    className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-tiny font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700"
                  >
                    <span>{spec}</span>
                    {!isReadOnly && (
                      <button
                        type="button"
                        onClick={() => handleRemoveEspecialidad(spec)}
                        className="text-slate-400 hover:text-rose-500 cursor-pointer transition-colors"
                      >
                        <X size={12} />
                      </button>
                    )}
                  </span>
                ))}
              </div>

              {!isReadOnly && (
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={nuevaEspecialidad}
                    onChange={(e) => setNuevaEspecialidad(e.target.value)}
                    placeholder="Ej. Endodoncia, Cirugía..."
                    className="flex-1 px-2.5 py-1.5 rounded-sm text-small font-medium border border-slate-300 dark:border-slate-700 bg-white dark:bg-dark-surface text-primary-dark dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all"
                  />
                  <button
                    type="button"
                    onClick={handleAddEspecialidad}
                    className="px-4 py-1.5 rounded-sm bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-small font-semibold border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer"
                  >
                    Añadir
                  </button>
                </div>
              )}
            </div>

            {/* Teléfonos */}
            <div>
              <label className="block text-tiny font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                Teléfono(s) de Contacto
              </label>
              <div className="space-y-2">
                {telefonos.map((tel, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={tel}
                      onChange={(e) => handleTelefonoChange(idx, e.target.value)}
                      disabled={isReadOnly}
                      placeholder="Ej. 78912345"
                      className="flex-1 px-2.5 py-1.5 rounded-sm text-small font-medium border border-slate-300 dark:border-slate-700 bg-white dark:bg-dark-surface text-primary-dark dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary disabled:opacity-60 transition-all"
                    />
                    {!isReadOnly && telefonos.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveTelefono(idx)}
                        className="p-1.5 text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-900/30 rounded-sm cursor-pointer transition-colors"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                ))}
                {!isReadOnly && (
                  <button
                    type="button"
                    onClick={handleAddTelefono}
                    className="text-tiny font-bold text-primary hover:text-primary-dark flex items-center gap-1 mt-1.5 cursor-pointer transition-colors uppercase tracking-wider"
                  >
                    <Plus size={12} />
                    <span>Agregar otro teléfono</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Buttons Footer */}
        <div className="pt-5 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-dark-surface text-slate-700 dark:text-slate-300 text-small font-semibold cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors w-full sm:w-auto"
          >
            {isReadOnly ? 'Cerrar' : 'Cancelar y Volver'}
          </button>
          
          {!isReadOnly && (
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-1.5 rounded-sm bg-[#0077D4] hover:bg-[#0840A8] text-white text-small font-semibold shadow-sm disabled:opacity-50 cursor-pointer transition-colors w-full sm:w-auto flex items-center justify-center gap-2"
            >
              <Save size={16} />
              {isSubmitting ? 'Guardando...' : isEdit ? 'Guardar Cambios' : 'Registrar Doctor'}
            </button>
          )}
        </div>
      </form>
    </div>
  );
};

import { getSafeErrorMessage } from '../../../utils/errorHandler';