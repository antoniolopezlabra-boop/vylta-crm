'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Loader2, MailCheck } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

// ══════════════════════════════════════════════════════════════════════
// Confirmación del correo con código de 6 dígitos (dic 2026).
// Sustituye al formulario dentro de la misma tarjeta, tanto en el registro
// como en el login de una cuenta que nunca confirmó. Al confirmar, la sesión
// queda iniciada y se llama a onVerified.
// ══════════════════════════════════════════════════════════════════════

const CODE_LENGTH = 6;
const RESEND_SECONDS = 60;

export function VerifyEmailForm({ email, onVerified, onBack }: {
  email: string;
  onVerified: () => void;
  onBack: () => void;
}) {
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [wait, setWait] = useState(RESEND_SECONDS);

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  async function verify(token: string) {
    if (loading || token.length !== CODE_LENGTH) return;
    setLoading(true);
    setError('');
    const { error: otpError } = await createClient().auth.verifyOtp({ email, token, type: 'signup' });
    if (otpError) {
      setLoading(false);
      setCode('');
      setError(
        otpError.status === 429
          ? 'Demasiados intentos. Espera unos minutos y vuelve a probar.'
          : otpError.status === 403
          ? 'El código no es correcto o ya venció. Revísalo o pide uno nuevo.'
          : 'No pudimos confirmar tu correo. Intenta de nuevo.',
      );
      return;
    }
    onVerified();
  }

  async function resend() {
    if (wait > 0) return;
    setWait(RESEND_SECONDS);
    const { error: resendError } = await createClient().auth.resend({ type: 'signup', email });
    if (resendError) toast.error('No pudimos enviar el código. Espera un minuto e intenta de nuevo.');
    else toast.success('Te enviamos un código nuevo. El anterior ya no sirve.');
  }

  return (
    <form onSubmit={(e) => { e.preventDefault(); void verify(code); }} className="space-y-4">
      <div className="text-center">
        <MailCheck className="mx-auto h-10 w-10 text-vylta-green" aria-hidden="true" />
        <h1 className="mt-3 text-xl font-bold tracking-tight text-vylta-bone">Confirma tu correo</h1>
        <p className="mt-1 text-sm text-vylta-muted">
          Enviamos un código de {CODE_LENGTH} dígitos a{' '}
          <span className="break-all font-semibold text-vylta-bone">{email}</span>
        </p>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="code" className="text-xs font-semibold text-vylta-muted">Código</Label>
        <Input
          id="code"
          value={code}
          onChange={(e) => {
            const clean = e.target.value.replace(/\D/g, '').slice(0, CODE_LENGTH);
            setCode(clean);
            if (clean.length === CODE_LENGTH) void verify(clean);
          }}
          inputMode="numeric"
          autoComplete="one-time-code"
          autoFocus
          placeholder="000000"
          disabled={loading}
          aria-invalid={!!error}
          aria-describedby={error ? 'code-error' : undefined}
          className="h-14 text-center text-2xl font-bold tracking-[0.4em] bg-vylta-card border-border text-vylta-bone placeholder:text-vylta-subtle focus:border-vylta-green/50 focus:ring-2 focus:ring-vylta-green/15"
        />
        {error && <p id="code-error" role="alert" className="text-sm text-red-400">{error}</p>}
      </div>

      <Button
        type="submit"
        disabled={loading || code.length !== CODE_LENGTH}
        size="lg"
        className="w-full h-11 glow-primary bg-vylta-green hover:bg-vylta-green-light text-white font-semibold"
      >
        {loading ? <><Loader2 className="h-4 w-4 animate-spin" /> Confirmando...</> : 'Confirmar'}
      </Button>

      <p className="text-center text-xs text-vylta-subtle">
        ¿No te llegó? Revisa la carpeta de spam o correo no deseado.
      </p>
      <div className="flex items-center justify-between text-sm font-semibold">
        <button type="button" onClick={onBack} disabled={loading} className="text-vylta-muted transition-colors hover:text-vylta-bone">
          Volver
        </button>
        <button type="button" onClick={resend} disabled={wait > 0 || loading} className="text-vylta-green transition-colors hover:text-vylta-green-light disabled:text-vylta-subtle">
          {wait > 0 ? `Enviar otro en ${wait} s` : 'Enviar otro código'}
        </button>
      </div>
    </form>
  );
}
