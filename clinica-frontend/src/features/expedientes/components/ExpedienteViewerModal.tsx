import React, { useEffect, useState } from 'react';
import { X, ExternalLink, Loader2 } from 'lucide-react';
import type { Expediente } from '../types/expediente';
import { expedienteService } from '../services/expedienteService';

interface ExpedienteViewerModalProps {
  isOpen: boolean;
  onClose: () => void;
  expediente: Expediente | null;
}

export const ExpedienteViewerModal: React.FC<ExpedienteViewerModalProps> = ({
  isOpen,
  onClose,
  expediente,
}) => {
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [isLoadingFile, setIsLoadingFile] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen || !expediente) {
      setBlobUrl(null);
      setLoadError(null);
      return;
    }

    let active = true;
    let objectUrl: string | null = null;

    setIsLoadingFile(true);
    setLoadError(null);

    expedienteService
      .getFileBlob(expediente.id)
      .then((blob) => {
        if (!active) return;
        objectUrl = URL.createObjectURL(new Blob([blob], { type: 'application/pdf' }));
        setBlobUrl(objectUrl);
      })
      .catch(() => {
        if (!active) return;
        setLoadError('No se pudo cargar el documento PDF.');
      })
      .finally(() => {
        if (active) setIsLoadingFile(false);
      });

    return () => {
      active = false;
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [isOpen, expediente]);

  if (!isOpen || !expediente) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 sm:p-6 bg-dark-bg/80 backdrop-blur-md animate-in fade-in duration-300">
      <div className="bg-light-surface dark:bg-dark-bg w-full max-w-5xl h-[85vh] rounded-2xl flex flex-col shadow-2xl border border-primary-dark/20 dark:border-secondary/30 overflow-hidden relative">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-primary-dark/15 dark:border-secondary/30 bg-white dark:bg-dark-surface shrink-0">
          <div>
            <h2 className="text-lg font-extrabold text-primary-dark dark:text-white line-clamp-1">
              {expediente.titulo}
            </h2>
            <p className="text-xs font-semibold text-primary dark:text-secondary">
              {expediente.paciente?.nombre} {expediente.paciente?.apellido} • {expediente.tipo_documento}
            </p>
          </div>
          <div className="flex items-center gap-3">
            {blobUrl && (
              <a
                href={blobUrl}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-light-accent dark:bg-[#0077D4]/30 text-primary dark:text-secondary hover:bg-[#0077D4] hover:text-white dark:hover:bg-[#0077D4]/50 transition-colors text-xs font-bold"
              >
                <ExternalLink size={14} />
                <span>Abrir en otra pestaña</span>
              </a>
            )}
            <button
              onClick={onClose}
              className="p-1.5 rounded-xl text-primary hover:bg-light-accent dark:text-blue-200 dark:hover:bg-[#0840A8]/30 transition-colors"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* PDF Viewer Body */}
        <div className="flex-1 w-full h-full bg-light-accent dark:bg-[#001836] p-2 sm:p-4 flex items-center justify-center">
          {isLoadingFile && (
            <div className="flex items-center gap-2 text-primary dark:text-secondary font-semibold">
              <Loader2 size={20} className="animate-spin" />
              <span>Cargando documento...</span>
            </div>
          )}
          {!isLoadingFile && loadError && (
            <p className="text-sm font-semibold text-red-600 dark:text-red-400">{loadError}</p>
          )}
          {!isLoadingFile && !loadError && blobUrl && (
            <iframe
              src={blobUrl}
              title={expediente.titulo}
              className="w-full h-full rounded-xl border border-primary-dark/20 dark:border-secondary/20 shadow-inner bg-white dark:bg-dark-surface"
            />
          )}
        </div>
        
        {/* Footer info (optional) */}
        {expediente.descripcion && (
          <div className="px-6 py-3 bg-white dark:bg-dark-surface border-t border-primary-dark/15 dark:border-secondary/30 shrink-0">
            <p className="text-xs text-primary-dark dark:text-blue-100">
              <span className="font-bold text-primary dark:text-secondary">Descripción: </span>
              {expediente.descripcion}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
