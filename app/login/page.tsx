'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useRouter } from 'next/navigation'

const STORAGE_EMAIL_KEY = 'dommarzen_user_email'
const NAME_REGEX = /^[A-Za-zÀ-ÖØ-öø-ÿąćęłńóśźżĄĆĘŁŃÓŚŹŻ\s-]{2,30}$/
const PHONE_REGEX = /^\d{9}$/
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

type UserRole = 'client' | 'agent'

export default function LoginPage() {
  const router = useRouter()
  const [isRegister, setIsRegister] = useState(false)
  const [role, setRole] = useState<UserRole>('client')
  const [fullName, setFullName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [rememberedEmail, setRememberedEmail] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    const saved = window.localStorage.getItem(STORAGE_EMAIL_KEY)
    if (saved) {
      setRememberedEmail(saved)
      setEmail(saved)
    }

    async function checkActiveSession() {
      const { data: { session } } = await supabase.auth.getSession()
      if (session) {
        router.push('/dashboard')
      }
    }

    checkActiveSession()
  }, [router])

  function handleNameChange(value: string) {
    const filtered = value
      .replace(/[^A-Za-zÀ-ÖØ-öø-ÿąćęłńóśźżĄĆĘŁŃÓŚŹŻ\s-]/g, '')
      .slice(0, 30)
    setFullName(filtered)
    if (error) setError(null)
  }

  function handlePhoneChange(value: string) {
    setPhone(value.replace(/\D/g, '').slice(0, 9))
    if (error) setError(null)
  }

  async function handleAuth(e: React.FormEvent) {
    e.preventDefault()
    if (loading) return

    setError(null)
    const cleanEmail = email.trim().toLowerCase()

    if (!EMAIL_REGEX.test(cleanEmail)) {
      setError('Podaj poprawny adres e-mail.')
      return
    }

    if (password.length < 6) {
      setError('Hasło musi mieć co najmniej 6 znaków.')
      return
    }

    setLoading(true)

    if (isRegister) {
      const cleanName = fullName.trim()
      if (!NAME_REGEX.test(cleanName)) {
        setError('Imię i nazwisko może zawierać tylko litery (2–30 znaków).')
        setLoading(false)
        return
      }

      if (!PHONE_REGEX.test(phone)) {
        setError('Numer telefonu musi składać się dokładnie z 9 cyfr.')
        setLoading(false)
        return
      }

      const formattedPhone = `+48 ${phone}`

      const { data, error: signUpError } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: {
          data: {
            full_name: cleanName,
            phone: formattedPhone,
            role,
          },
        },
      })

      if (signUpError) {
        setError(`Błąd rejestracji: ${signUpError.message}`)
        setLoading(false)
        return
      }

      if (data.session && data.user) {
        await supabase.from('profiles').upsert([
          {
            id: data.user.id,
            email: cleanEmail,
            full_name: cleanName,
            phone: formattedPhone,
            role,
          },
        ])
      } else {
        const { data: loginData, error: loginAfterError } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        })

        if (loginAfterError) {
          setError(`Konto utworzone, ale logowanie wymaga potwierdzenia (${loginAfterError.message}).`)
          setIsRegister(false)
          setLoading(false)
          return
        }

        if (loginData.user) {
          await supabase.from('profiles').upsert([
            {
              id: loginData.user.id,
              email: cleanEmail,
              full_name: cleanName,
              phone: formattedPhone,
              role,
            },
          ])
        }
      }

      window.localStorage.setItem(STORAGE_EMAIL_KEY, cleanEmail)
      router.push('/dashboard')
    } else {
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      })

      if (signInError) {
        setError(`Błąd logowania: ${signInError.message}`)
        setLoading(false)
        return
      }

      window.localStorage.setItem(STORAGE_EMAIL_KEY, cleanEmail)
      router.push('/dashboard')
    }

    setLoading(false)
  }

  return (
    <div className="min-h-screen bg-[#07090e] text-white relative overflow-hidden flex flex-col justify-center items-center p-6 selection:bg-blue-500 selection:text-white">
      <div className="fixed inset-0 z-0 pointer-events-none">
        <img
          src="https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=2000&q=80"
          alt="Background"
          className="w-full h-full object-cover opacity-25 scale-105 transform-gpu"
        />
        <div className="absolute inset-0 bg-gradient-to-tr from-[#07090e] via-[#07090e]/85 to-black/30" />
      </div>

      <div className="relative z-10 max-w-md w-full bg-white/[0.04] backdrop-blur-2xl rounded-3xl shadow-[0_8px_32px_0_rgba(0,0,0,0.5)] border border-white/15 p-8 animate-fade-in transform-gpu">
        <a
          href="/"
          className="inline-flex items-center gap-2 text-xs font-medium text-gray-400 hover:text-white transition-colors duration-200 mb-6"
        >
          <span>←</span>
          <span>Powrót na stronę główną</span>
        </a>

        <div className="flex items-center gap-3 mb-2">
          <span className="w-9 h-9 rounded-2xl bg-white/10 backdrop-blur-xl flex items-center justify-center text-sm font-extrabold border border-white/20">
            DM
          </span>
          <h1 className="text-2xl font-bold tracking-tight">
            {isRegister ? 'Rejestracja' : 'Logowanie'}
          </h1>
        </div>

        <p className="text-gray-400 text-sm mb-5 font-light">
          {isRegister
            ? 'Wybierz typ konta i utwórz profil w serwisie DomMarzeń.'
            : 'Zaloguj się na swoje konto w serwisie DomMarzeń.'}
        </p>

        {rememberedEmail && !isRegister && (
          <div className="mb-4 p-3 rounded-2xl bg-blue-500/10 border border-blue-500/25 flex items-center justify-between gap-3 text-xs">
            <span className="text-blue-200 truncate">
              Zapamiętany e-mail: <strong>{rememberedEmail}</strong>
            </span>
            <button
              type="button"
              onClick={() => setEmail(rememberedEmail)}
              className="px-3 py-1 rounded-xl bg-blue-500/25 hover:bg-blue-500/35 text-blue-100 font-semibold shrink-0 transition-colors"
            >
              Wstaw
            </button>
          </div>
        )}

        {error && (
          <div className="mb-5 p-3.5 bg-red-500/10 text-red-400 text-xs rounded-2xl border border-red-500/20">
            {error}
          </div>
        )}

        <form onSubmit={handleAuth} className="space-y-4">
          {isRegister && (
            <>
              <div>
                <label className="block text-xs font-medium mb-1.5 text-gray-300">Typ konta</label>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setRole('client')}
                    className={`p-3 rounded-2xl border text-left transition-colors ${
                      role === 'client'
                        ? 'bg-blue-600/25 border-blue-400 text-white'
                        : 'bg-white/[0.03] border-white/10 text-gray-300 hover:bg-white/[0.06]'
                    }`}
                  >
                    <div className="text-xs font-bold">Klient / Gość</div>
                    <div className="text-[11px] text-gray-400 mt-0.5">Ulubione i zgłoszenia</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setRole('agent')}
                    className={`p-3 rounded-2xl border text-left transition-colors ${
                      role === 'agent'
                        ? 'bg-blue-600/25 border-blue-400 text-white'
                        : 'bg-white/[0.03] border-white/10 text-gray-300 hover:bg-white/[0.06]'
                    }`}
                  >
                    <div className="text-xs font-bold">Sprzedawca / Agent</div>
                    <div className="text-[11px] text-gray-400 mt-0.5">Dodawanie ofert</div>
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium mb-1.5 text-gray-300">
                  Imię i nazwisko (tylko litery, maks. 30 znaków)
                </label>
                <input
                  type="text"
                  required
                  maxLength={30}
                  value={fullName}
                  onChange={(e) => handleNameChange(e.target.value)}
                  placeholder="Jan Kowalski"
                  className="w-full bg-white/5 border border-white/15 rounded-2xl px-4 py-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500 backdrop-blur-md transition-colors duration-200"
                />
              </div>

              <div>
                <label className="block text-xs font-medium mb-1.5 text-gray-300">
                  Numer telefonu (9 cyfr)
                </label>
                <div className="flex items-center bg-white/5 border border-white/15 rounded-2xl px-4 py-3 focus-within:ring-2 focus-within:ring-blue-500 backdrop-blur-md">
                  <span className="flex items-center gap-1.5 text-sm text-gray-200 pr-3 mr-3 border-r border-white/15 select-none shrink-0">
                    <span className="inline-flex flex-col w-4 h-3 rounded-[2px] overflow-hidden border border-white/20">
                      <span className="h-1/2 bg-white" />
                      <span className="h-1/2 bg-[#dc143c]" />
                    </span>
                    <span className="font-medium">+48</span>
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    required
                    maxLength={9}
                    value={phone}
                    onChange={(e) => handlePhoneChange(e.target.value)}
                    placeholder="500600700"
                    className="w-full bg-transparent text-sm text-white focus:outline-none"
                  />
                </div>
              </div>
            </>
          )}

          <div>
            <label className="block text-xs font-medium mb-1.5 text-gray-300">Adres e-mail</label>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="jan@dommarzen.pl"
              className="w-full bg-white/5 border border-white/15 rounded-2xl px-4 py-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500 backdrop-blur-md transition-colors duration-200"
            />
          </div>

          <div>
            <label className="block text-xs font-medium mb-1.5 text-gray-300">Hasło (min. 6 znaków)</label>
            <input
              type="password"
              required
              minLength={6}
              autoComplete={isRegister ? 'new-password' : 'current-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full bg-white/5 border border-white/15 rounded-2xl px-4 py-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500 backdrop-blur-md transition-colors duration-200"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-2xl transition-colors transition-transform duration-200 shadow-lg shadow-blue-600/30 text-sm mt-2 active:scale-95 disabled:opacity-50 transform-gpu"
          >
            {loading ? 'Przetwarzanie...' : isRegister ? 'Zarejestruj się' : 'Zaloguj się'}
          </button>
        </form>

        <div className="mt-6 text-center text-xs text-gray-400">
          {isRegister ? 'Masz już konto?' : 'Nie masz jeszcze konta?'}{' '}
          <button
            type="button"
            onClick={() => {
              setIsRegister(!isRegister)
              setError(null)
            }}
            className="text-blue-400 font-semibold hover:text-blue-300 transition-colors"
          >
            {isRegister ? 'Zaloguj się' : 'Zarejestruj się'}
          </button>
        </div>
      </div>
    </div>
  )
}