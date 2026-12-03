'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import Image from 'next/image';
import { LogIn, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { BRAND_LOGO_URL } from '@/lib/constants';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const checkUser = async () => {
      try {
        const { data: { user }, error } = await supabase.auth.getUser();
        
        if (error) {
          // Silently handle session missing error
          if (error.name === 'AuthSessionMissingError') {
            setChecking(false);
            return;
          }
          throw error;
        }
        
        const authorizedEmail = (process.env.NEXT_PUBLIC_ADMIN_EMAIL || 'marcos.patricio1998@gmail.com').toLowerCase().trim();
        
        if (user) {
          if (user.email?.toLowerCase().trim() === authorizedEmail) {
            window.location.href = '/admin';
          } else {
            await supabase.auth.signOut();
            setChecking(false);
          }
        } else {
          setChecking(false);
        }
      } catch (error: any) {
        await supabase.auth.signOut();
        setChecking(false);
      }
    };
    checkUser();
  }, [router]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Tenta pegar o IPv4 real do cliente via serviço externo para maior precisão
      let clientIp = null;
      try {
        const ipRes = await fetch('https://api4.ipify.org?format=json');
        const ipData = await ipRes.json();
        clientIp = ipData.ip;
      } catch (e) {
        console.error('Could not fetch client IPv4 from external service');
      }

      // Log the failed attempt
      await fetch('/api/admin/log-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, success: false, clientIp }),
      });
    } catch (error) {
      console.error('Error logging failed login attempt:', error);
    }

    // Simular um atraso para parecer real
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    // Mostrar erro genérico para desencorajar tentativas por e-mail/senha
    toast.error('Credenciais inválidas ou acesso via e-mail desativado.');
    setLoading(false);
  };

  const handleGoogleLogin = async () => {
    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/auth/callback?next=/admin`,
        },
      });
      if (error) throw error;
    } catch (error: any) {
      toast.error(error.message || 'Erro ao realizar login com Google');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4 py-12">
      <div className="max-w-md w-full">
        <div className="text-center mb-10">
          <div className="relative h-16 w-16 mx-auto mb-6">
            <Image 
              src={BRAND_LOGO_URL} 
              alt="AM3D" 
              fill
              className="object-contain" 
              referrerPolicy="no-referrer"
            />
          </div>
          <h1 className="text-2xl font-heading font-bold text-gray-900">Acesso Restrito</h1>
          <p className="text-gray-500 text-sm mt-2">Painel de Administração AM3D</p>
        </div>

        <div className="bg-white rounded-3xl p-8 shadow-xl shadow-gray-200/50 border border-gray-100">
          <form onSubmit={handleLogin} className="space-y-6">
            <div>
              <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-2">E-mail</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                placeholder="seu@email.com"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-2">Senha</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                placeholder="••••••••"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-primary text-white py-4 rounded-xl font-bold hover:bg-primary/90 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {loading ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <>
                  <LogIn className="h-5 w-5" />
                  Entrar no Painel
                </>
              )}
            </button>
          </form>

          <div className="relative my-8">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-gray-100"></div>
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-white px-4 text-gray-400 font-medium">Ou acesse com</span>
            </div>
          </div>

          <button
            onClick={handleGoogleLogin}
            disabled={loading}
            className="w-full bg-white border border-gray-200 text-gray-700 py-4 rounded-xl font-bold hover:bg-gray-50 transition-all flex items-center justify-center gap-3 shadow-sm disabled:opacity-50"
          >
            <Image 
              src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" 
              alt="Google" 
              width={20} 
              height={20} 
            />
            Entrar com Google
          </button>
        </div>
      </div>
    </div>
  );
}
