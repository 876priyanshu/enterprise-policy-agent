import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck, ArrowRight, AlertCircle, Lock } from 'lucide-react';
import { apiClient } from '../api/client';

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [department, setDepartment] = useState('Engineering');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // const handleSubmit = async (e: React.FormEvent) => {
  //   e.preventDefault();
  //   setError(null);
  //   setLoading(true);

  //   try {
  //     if (isRegister) {
  //       await apiClient.post('/auth/register', {
  //         email,
  //         password,
  //         department,
  //       });
  //     }

  //     const res = await apiClient.post('/auth/login', {
  //       email,
  //       password,
  //     });

  //     localStorage.setItem('access_token', res.data.access_token);
  //     localStorage.setItem('user_email', email);
  //     navigate('/');
  //   } catch (err: any) {
  //     const detail = err.response?.data?.detail;
  //     setError(
  //       typeof detail === 'string'
  //         ? detail
  //         : 'Authentication failed. Check your credentials and try again.'
  //     );
  //   } finally {
  //     setLoading(false);
  //   }
  // };
  const handleSubmit = async (e: React.FormEvent) => {
  e.preventDefault();
  setError(null);
  setLoading(true);

  try {
    if (isRegister) {
      await apiClient.post('/auth/register', {
        email,
        password,
        department,
      });
    }

    const params = new URLSearchParams();
    params.append('username', email);
    params.append('password', password);

    const res = await apiClient.post('/auth/login', params, {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
    });

    if (!res.data?.access_token) {
      throw new Error('Missing access token in login response');
    }

    localStorage.setItem('access_token', res.data.access_token);
    localStorage.setItem('user_email', email);
    navigate('/', { replace: true });
  } catch (err: any) {
    const detail = err.response?.data?.detail;
    if (typeof detail === 'string') {
      setError(detail);
    } else if (Array.isArray(detail) && detail.length > 0) {
      setError(detail.map((item: { msg?: string }) => item.msg).filter(Boolean).join(', '));
    } else {
      setError('Authentication failed. Check your credentials and try again.');
    }
  } finally {
    setLoading(false);
  }
};

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-zinc-50">
      {/* Left Panel: Architectural Context */}
      <div className="hidden lg:flex flex-col justify-between bg-zinc-900 text-zinc-100 p-12 border-r border-zinc-800">
        <div className="flex items-center gap-2.5">
          <div className="h-8 w-8 rounded-md bg-white text-zinc-900 flex items-center justify-center font-semibold text-sm">
            P
          </div>
          <span className="font-semibold tracking-tight text-base">PolicyOS</span>
          <span className="ml-2 text-[11px] font-mono px-2 py-0.5 rounded bg-zinc-800 text-zinc-400 border border-zinc-700">
            v2.4
          </span>
        </div>

        <div className="max-w-md space-y-6">
          <h1 className="text-3xl font-semibold tracking-tight leading-snug text-white">
            Grounded policy intelligence with strict department isolation.
          </h1>
          <p className="text-sm text-zinc-400 leading-relaxed">
            Every query is scoped to your verified organizational role, retrieved from
            indexed policy vectors, and returned with verifiable source citations.
          </p>

          <div className="pt-4 border-t border-zinc-800 grid grid-cols-2 gap-4 text-xs">
            <div>
              <div className="text-zinc-500 font-mono uppercase tracking-wider mb-1">
                Access Control
              </div>
              <div className="text-zinc-200 font-medium">JWT + Metadata RBAC</div>
            </div>
            <div>
              <div className="text-zinc-500 font-mono uppercase tracking-wider mb-1">
                Retrieval Engine
              </div>
              <div className="text-zinc-200 font-medium">Chroma HNSW + Groq</div>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs text-zinc-500 font-mono">
          <Lock className="w-3.5 h-3.5" />
          <span>INTERNAL ENTERPRISE WORKSPACE</span>
        </div>
      </div>

      {/* Right Panel: Clean Auth Form */}
      <div className="flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-sm space-y-6">
          <div className="space-y-1.5">
            <div className="lg:hidden flex items-center gap-2 mb-6">
              <div className="h-7 w-7 rounded bg-zinc-900 text-white flex items-center justify-center font-semibold text-xs">
                P
              </div>
              <span className="font-semibold text-sm">PolicyOS</span>
            </div>
            <h2 className="text-xl font-semibold tracking-tight text-zinc-900">
              {isRegister ? 'Create workspace account' : 'Sign in to workspace'}
            </h2>
            <p className="text-sm text-zinc-500">
              {isRegister
                ? 'Provision credentials scoped to your department.'
                : 'Enter your corporate credentials to access policy search.'}
            </p>
          </div>

          {error && (
            <div className="flex items-start gap-2.5 p-3 rounded-md bg-red-50 border border-red-200 text-xs text-red-700">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-zinc-700">
                Work Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@company.com"
                className="w-full h-9 px-3 rounded-md bg-white border border-zinc-300 text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-zinc-900 focus:ring-1 focus:ring-zinc-900 transition"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-zinc-700">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full h-9 px-3 rounded-md bg-white border border-zinc-300 text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-zinc-900 focus:ring-1 focus:ring-zinc-900 transition"
              />
            </div>

            {isRegister && (
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-zinc-700">
                  Department Scope
                </label>
                <select
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="w-full h-9 px-3 rounded-md bg-white border border-zinc-300 text-sm text-zinc-900 focus:outline-none focus:border-zinc-900 focus:ring-1 focus:ring-zinc-900"
                >
                  <option value="Engineering">Engineering</option>
                  <option value="HR">Human Resources</option>
                  <option value="Finance">Finance & Legal</option>
                  <option value="General">General / All-Hands</option>
                </select>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full h-9 px-4 rounded-md bg-zinc-900 hover:bg-zinc-800 disabled:opacity-50 text-white text-sm font-medium flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <span>{loading ? 'Authenticating...' : isRegister ? 'Create Account' : 'Continue'}</span>
              {!loading && <ArrowRight className="w-4 h-4" />}
            </button>
          </form>

          <div className="pt-4 border-t border-zinc-200 flex items-center justify-between text-xs text-zinc-500">
            <span>{isRegister ? 'Already provisioned?' : 'Need access?'}</span>
            <button
              type="button"
              onClick={() => {
                setIsRegister(!isRegister);
                setError(null);
              }}
              className="font-medium text-zinc-900 hover:underline cursor-pointer"
            >
              {isRegister ? 'Sign in' : 'Register account'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};