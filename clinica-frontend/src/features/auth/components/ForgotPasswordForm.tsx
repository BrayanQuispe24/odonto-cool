import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { Button } from '../../../components/ui/Button';
import { ROUTES } from '../../../routes/routes';
import { forgotPasswordApi, resetPasswordApi } from '../services/authService';

const emailSchema = z.object({
  email: z
    .string()
    .min(1, 'El correo electrónico es obligatorio')
    .email('Ingresa un correo electrónico válido'),
});

const resetSchema = z
  .object({
    code: z
      .string()
      .trim()
      .regex(/^\d{6}$/, 'Ingresa el código de 6 dígitos enviado a tu correo'),
    password: z
      .string()
      .min(6, 'La contraseña debe tener al menos 6 caracteres'),
    password_confirmation: z
      .string()
      .min(1, 'Confirma tu nueva contraseña'),
  })
  .refine((data) => data.password === data.password_confirmation, {
    message: 'Las contraseñas no coinciden',
    path: ['password_confirmation'],
  });

type EmailFormData = z.infer<typeof emailSchema>;
type ResetFormData = z.infer<typeof resetSchema>;

const extractApiError = (err: any, fallback: string): string => {
  const errors = err?.response?.data?.errors;
  if (errors && typeof errors === 'object') {
    const firstField = Object.values(errors)[0];
    if (Array.isArray(firstField) && firstField.length > 0) {
      return String(firstField[0]);
    }
  }
  return err?.response?.data?.message || (err instanceof Error ? err.message : fallback);
};

export const ForgotPasswordForm: React.FC = () => {
  const navigate = useNavigate();
  const [step, setStep] = useState<'email' | 'reset'>('email');
  const [targetEmail, setTargetEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const emailForm = useForm<EmailFormData>({
    resolver: zodResolver(emailSchema),
    defaultValues: { email: '' },
  });

  const resetForm = useForm<ResetFormData>({
    resolver: zodResolver(resetSchema),
    defaultValues: {
      code: '',
      password: '',
      password_confirmation: '',
    },
  });

  const handleSendCode = async (data: EmailFormData) => {
    setIsLoading(true);
    setServerError(null);
    try {
      const response = await forgotPasswordApi(data.email.trim());
      setTargetEmail(data.email.trim());
      setStep('reset');
      toast.success(response.message || 'Código enviado a tu correo electrónico.');
    } catch (err: any) {
      const msg = extractApiError(err, 'No se pudo enviar el código de recuperación.');
      setServerError(msg);
      toast.error(msg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendCode = async () => {
    if (!targetEmail || isLoading) return;
    setIsLoading(true);
    setServerError(null);
    try {
      const response = await forgotPasswordApi(targetEmail);
      toast.success(response.message || 'Nuevo código enviado a tu correo.');
    } catch (err: any) {
      const msg = extractApiError(err, 'No se pudo reenviar el código.');
      setServerError(msg);
      toast.error(msg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetPassword = async (data: ResetFormData) => {
    setIsLoading(true);
    setServerError(null);
    try {
      const response = await resetPasswordApi({
        email: targetEmail,
        code: data.code.trim(),
        password: data.password,
        password_confirmation: data.password_confirmation,
      });
      toast.success(response.message || 'Contraseña restablecida exitosamente.');
      navigate(ROUTES.LOGIN, { replace: true });
    } catch (err: any) {
      const msg = extractApiError(err, 'No se pudo restablecer la contraseña.');
      setServerError(msg);
      toast.error(msg);
    } finally {
      setIsLoading(false);
    }
  };

  if (step === 'email') {
    return (
      <form
        onSubmit={emailForm.handleSubmit(handleSendCode)}
        className="flex flex-col gap-5 max-w-[380px] w-full mx-auto"
      >
        {serverError && (
          <div className="p-3 rounded-lg bg-red-50 text-red-600 border border-red-200 text-xs sm:text-sm font-medium leading-relaxed text-center">
            ⚠️ {serverError}
          </div>
        )}

        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-extrabold text-white uppercase tracking-wider">
            Correo Electrónico de la Cuenta
          </label>
          <div className="relative flex items-center bg-dark-bg border-2 border-secondary/40 rounded-xl px-3.5 py-2.5 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20 transition-all">
            <span className="text-base text-secondary mr-2.5 shrink-0">✉️</span>
            <input
              type="email"
              placeholder="correo@ejemplo.com"
              {...emailForm.register('email')}
              className="w-full bg-transparent text-sm font-semibold text-white placeholder:text-white/50 focus:outline-none"
            />
          </div>
          {emailForm.formState.errors.email && (
            <span className="text-xs text-red-400 font-bold mt-0.5">
              {emailForm.formState.errors.email.message}
            </span>
          )}
        </div>

        <div className="flex justify-center mt-1">
          <Button
            type="submit"
            variant="teal"
            size="lg"
            disabled={isLoading}
            className="w-full justify-center py-3 shadow-lg shadow-[#0077D4]/30 hover:shadow-xl hover:shadow-[#00C2E0]/40 rounded-xl text-base font-extrabold active:scale-97 transition-all duration-200"
          >
            {isLoading ? 'Enviando Código...' : 'Enviar Código al Correo'}
          </Button>
        </div>

        <div className="flex justify-center text-xs mt-1">
          <Link
            to={ROUTES.LOGIN}
            className="font-bold text-secondary hover:underline transition-colors"
          >
            ← Volver a Iniciar Sesión
          </Link>
        </div>
      </form>
    );
  }

  return (
    <form
      onSubmit={resetForm.handleSubmit(handleResetPassword)}
      className="flex flex-col gap-4 max-w-[380px] w-full mx-auto"
    >
      <div className="p-2.5 rounded-lg bg-[#001C3D] border border-secondary/30 text-xs text-cyan-100 text-center">
        Enviamos un código de 6 dígitos a <strong className="text-white">{targetEmail}</strong>.
        <div className="mt-1.5 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => {
              setStep('email');
              setServerError(null);
            }}
            className="text-secondary font-bold hover:underline cursor-pointer"
          >
            Cambiar correo
          </button>
          <span className="text-white/30">•</span>
          <button
            type="button"
            onClick={handleResendCode}
            disabled={isLoading}
            className="text-secondary font-bold hover:underline cursor-pointer disabled:opacity-50"
          >
            Reenviar código
          </button>
        </div>
      </div>

      {serverError && (
        <div className="p-3 rounded-lg bg-red-50 text-red-600 border border-red-200 text-xs font-medium leading-relaxed text-center">
          ⚠️ {serverError}
        </div>
      )}

      {/* 6-Digit Verification Code */}
      <div className="flex flex-col gap-1">
        <label className="text-xs font-extrabold text-white uppercase tracking-wider">
          Código de Verificación
        </label>
        <div className="relative flex items-center bg-dark-bg border-2 border-secondary/40 rounded-xl px-3.5 py-2 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20 transition-all">
          <span className="text-base text-secondary mr-2.5 shrink-0">🔑</span>
          <input
            type="text"
            inputMode="numeric"
            maxLength={6}
            placeholder="000000"
            {...resetForm.register('code')}
            className="w-full bg-transparent text-sm font-bold tracking-[0.35em] text-white placeholder:text-white/40 placeholder:tracking-normal focus:outline-none"
          />
        </div>
        {resetForm.formState.errors.code && (
          <span className="text-xs text-red-400 font-bold">
            {resetForm.formState.errors.code.message}
          </span>
        )}
      </div>

      {/* New Password */}
      <div className="flex flex-col gap-1">
        <label className="text-xs font-extrabold text-white uppercase tracking-wider">
          Nueva Contraseña
        </label>
        <div className="relative flex items-center bg-dark-bg border-2 border-secondary/40 rounded-xl px-3.5 py-2 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20 transition-all">
          <span className="text-base text-secondary mr-2.5 shrink-0">🔒</span>
          <input
            type={showPassword ? 'text' : 'password'}
            placeholder="Mínimo 6 caracteres"
            {...resetForm.register('password')}
            className="w-full bg-transparent text-sm font-semibold text-white placeholder:text-white/50 focus:outline-none pr-14"
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-3 text-xs font-extrabold text-secondary hover:underline cursor-pointer"
          >
            {showPassword ? 'Ocultar' : 'Mostrar'}
          </button>
        </div>
        {resetForm.formState.errors.password && (
          <span className="text-xs text-red-400 font-bold">
            {resetForm.formState.errors.password.message}
          </span>
        )}
      </div>

      {/* Confirm Password */}
      <div className="flex flex-col gap-1">
        <label className="text-xs font-extrabold text-white uppercase tracking-wider">
          Confirmar Contraseña
        </label>
        <div className="relative flex items-center bg-dark-bg border-2 border-secondary/40 rounded-xl px-3.5 py-2 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20 transition-all">
          <span className="text-base text-secondary mr-2.5 shrink-0">🔒</span>
          <input
            type={showConfirmPassword ? 'text' : 'password'}
            placeholder="Repite la contraseña"
            {...resetForm.register('password_confirmation')}
            className="w-full bg-transparent text-sm font-semibold text-white placeholder:text-white/50 focus:outline-none pr-14"
          />
          <button
            type="button"
            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
            className="absolute right-3 text-xs font-extrabold text-secondary hover:underline cursor-pointer"
          >
            {showConfirmPassword ? 'Ocultar' : 'Mostrar'}
          </button>
        </div>
        {resetForm.formState.errors.password_confirmation && (
          <span className="text-xs text-red-400 font-bold">
            {resetForm.formState.errors.password_confirmation.message}
          </span>
        )}
      </div>

      <div className="flex justify-center mt-1">
        <Button
          type="submit"
          variant="teal"
          size="lg"
          disabled={isLoading}
          className="w-full justify-center py-2.5 shadow-lg shadow-[#0077D4]/30 hover:shadow-xl hover:shadow-[#00C2E0]/40 rounded-xl text-sm sm:text-base font-extrabold active:scale-97 transition-all duration-200"
        >
          {isLoading ? 'Actualizando...' : 'Restablecer Contraseña'}
        </Button>
      </div>

      <div className="flex justify-center text-xs">
        <Link
          to={ROUTES.LOGIN}
          className="font-bold text-secondary hover:underline transition-colors"
        >
          ← Volver a Iniciar Sesión
        </Link>
      </div>
    </form>
  );
};
