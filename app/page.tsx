'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'

interface Property {
  id: number
  title: string
  description: string
  price: number
  city: string
  rooms: number
  area: number
  type: 'sale' | 'rent'
  image_url: string
}

const NAME_REGEX = /^[A-Za-zÀ-ÖØ-öø-ÿąćęłńóśźżĄĆĘŁŃÓŚŹŻ\s-]{1,30}$/
const PHONE_REGEX = /^\d{9}$/

const AGENCY_INFO = {
  company: 'DomMarzeń Nieruchomości Sp. z o.o.',
  street: 'ul. Półwiejska 42, 61-888 Poznań',
  phone: '+48 61 842 19 30',
  email: 'biuro@dommarzen-nieruchomosci.pl',
}

export default function Home() {
  const [properties, setProperties] = useState<Property[]>([])
  const [filter, setFilter] = useState<'all' | 'sale' | 'rent'>('all')
  const [loading, setLoading] = useState(true)
  const [contactHighlighted, setContactHighlighted] = useState(false)

  const [selectedProperty, setSelectedProperty] = useState<Property | null>(null)
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [message, setMessage] = useState('')
  const [formError, setFormError] = useState<string | null>(null)
  const [submitted, setSubmitted] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    fetchProperties()
  }, [])

  function handleContactClick(e: React.MouseEvent<HTMLAnchorElement>) {
    e.preventDefault()
    const el = document.getElementById('kontakt')
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }
    setContactHighlighted(true)
    window.setTimeout(() => {
      setContactHighlighted(false)
    }, 2400)
  }

  async function fetchProperties() {
    setLoading(true)
    const { data, error } = await supabase
      .from('properties')
      .select('*')
      .order('created_at', { ascending: false })

    if (!error && data) {
      setProperties(data)
    }
    setLoading(false)
  }

  function handleNameChange(value: string) {
    const filtered = value
      .replace(/[^A-Za-zÀ-ÖØ-öø-ÿąćęłńóśźżĄĆĘŁŃÓŚŹŻ\s-]/g, '')
      .slice(0, 30)
    setName(filtered)
    if (formError) setFormError(null)
  }

  function handlePhoneChange(value: string) {
    const digitsOnly = value.replace(/\D/g, '').slice(0, 9)
    setPhone(digitsOnly)
    if (formError) setFormError(null)
  }

  function openModal(property: Property) {
    setSelectedProperty(property)
    setFormError(null)
    setSubmitted(false)
  }

  async function handleInquirySubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!selectedProperty || submitting) return

    const trimmedName = name.trim()
    if (!NAME_REGEX.test(trimmedName)) {
      setFormError('Imię może zawierać tylko litery (maks. 30 znaków).')
      return
    }

    if (!PHONE_REGEX.test(phone)) {
      setFormError('Numer telefonu musi składać się dokładnie z 9 cyfr.')
      return
    }

    setFormError(null)
    setSubmitting(true)

    const { error } = await supabase.from('inquiries').insert([
      {
        property_id: selectedProperty.id,
        name: trimmedName,
        phone: `+48 ${phone}`,
        message: message.trim(),
      },
    ])

    setSubmitting(false)

    if (!error) {
      setSubmitted(true)
      setTimeout(() => {
        setSubmitted(false)
        setSelectedProperty(null)
        setName('')
        setPhone('')
        setMessage('')
        setFormError(null)
      }, 1800)
    } else {
      setFormError('Błąd podczas wysyłania formularza!')
    }
  }

  const filteredProperties = properties.filter((p) =>
    filter === 'all' ? true : p.type === filter
  )

  return (
    <div className="min-h-screen bg-[#07090e] text-white relative flex flex-col justify-between p-6 md:p-12 selection:bg-blue-500 selection:text-white">
      <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden">
        <img
          src="https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=2000&q=80"
          alt="Background"
          className="w-full h-full object-cover opacity-30 scale-105 transform-gpu"
        />
        <div className="absolute inset-0 bg-gradient-to-tr from-[#07090e] via-[#07090e]/85 to-[#07090e]/40" />
      </div>

      <header className="relative z-10 max-w-7xl w-full mx-auto px-6 py-4 flex justify-between items-center rounded-3xl bg-white/[0.03] backdrop-blur-xl border border-white/10 shadow-[0_8px_32px_0_rgba(0,0,0,0.37)] transition-colors duration-300 hover:border-white/20">
        <a href="/" className="text-lg font-bold tracking-wider flex items-center gap-3">
          <span className="w-9 h-9 rounded-2xl bg-white/10 backdrop-blur-xl flex items-center justify-center text-sm font-extrabold border border-white/20 shadow-inner">
            DM
          </span>
          <span className="tracking-wide">DomMarzeń</span>
        </a>

        <nav className="hidden md:flex items-center space-x-8 text-sm font-medium text-gray-300">
          <a href="/" className="hover:text-white transition-colors duration-200">
            Home
          </a>
          <a href="/oferty" className="hover:text-white transition-colors duration-200">
            Oferty
          </a>
          <a
            href="#kontakt"
            onClick={handleContactClick}
            className="hover:text-white transition-colors duration-200"
          >
            Kontakt
          </a>
        </nav>

        <div className="flex items-center space-x-4">
          <a
            href="/login"
            className="px-5 py-2.5 rounded-2xl bg-white/10 hover:bg-white/20 backdrop-blur-xl text-sm font-medium transition-colors transition-transform duration-200 ease-out border border-white/15 shadow-lg active:scale-95 transform-gpu"
          >
            Konto
          </a>
        </div>
      </header>

      <main className="relative z-10 max-w-7xl w-full mx-auto my-auto py-12 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center flex-grow">
        <div className="lg:col-span-7 flex items-start gap-8">
          <div className="hidden sm:flex flex-col items-center space-y-4 pt-3">
            <div className="w-2 h-2 rounded-full bg-white/40" />
            <div className="w-0.5 h-16 bg-gradient-to-b from-white/40 to-white/5" />
            <div className="w-3.5 h-3.5 rounded-full bg-white border-2 border-blue-500 shadow-[0_0_15px_rgba(59,130,246,0.8)]" />
            <div className="w-0.5 h-16 bg-gradient-to-b from-white/5 to-white/40" />
            <div className="w-2 h-2 rounded-full bg-white/40" />
          </div>

          <div>
            <h1 className="text-5xl md:text-7xl font-black tracking-tight mb-5 drop-shadow-2xl">
              POLSKA
            </h1>
            <p className="text-gray-300 text-base max-w-lg mb-8 leading-relaxed font-light">
              Odkryj unikalne apartamenty i nowoczesne domy w najlepszych lokalizacjach. Twój wymarzony dom w standardzie Liquid Glass.
            </p>
            <a
              href="/oferty"
              className="inline-flex items-center gap-3 px-8 py-4 rounded-3xl bg-white/15 hover:bg-white/25 backdrop-blur-xl text-white font-semibold transition-colors transition-transform duration-300 ease-out border border-white/20 shadow-[0_8px_32px_0_rgba(0,0,0,0.37)] group active:scale-95 transform-gpu"
            >
              <span>Eksploruj oferty</span>
              <span className="w-7 h-7 rounded-full bg-white text-gray-900 flex items-center justify-center text-xs group-hover:translate-x-1 transition-transform duration-300 ease-out shadow-md transform-gpu">
                →
              </span>
            </a>
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="flex justify-between items-center mb-5 backdrop-blur-md px-4 py-2 rounded-2xl bg-white/[0.02] border border-white/10">
            <h2 className="text-sm font-semibold tracking-wide text-gray-200">Popularne</h2>
            <div className="flex space-x-1">
              {(['all', 'sale', 'rent'] as const).map((typeKey) => (
                <button
                  key={typeKey}
                  type="button"
                  onClick={() => setFilter(typeKey)}
                  className={`text-xs px-3 py-1.5 rounded-xl transition-colors transition-transform duration-200 ease-out transform-gpu ${
                    filter === typeKey
                      ? 'bg-white/20 text-white font-semibold backdrop-blur-md border border-white/20 shadow-md scale-105'
                      : 'text-gray-400 hover:text-white'
                  }`}
                >
                  {typeKey === 'all' ? 'Wszystkie' : typeKey === 'sale' ? 'Sprzedaż' : 'Wynajem'}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="grid grid-cols-2 gap-4">
              <div className="h-60 rounded-3xl bg-white/[0.03] border border-white/10 animate-pulse" />
              <div className="h-60 rounded-3xl bg-white/[0.03] border border-white/10 animate-pulse" />
            </div>
          ) : filteredProperties.length === 0 ? (
            <div className="h-60 rounded-3xl bg-white/[0.03] border border-white/10 backdrop-blur-xl flex items-center justify-center text-sm text-gray-400 px-6 text-center">
              Brak ofert w tej kategorii. Dodaj pierwszą na swoim koncie.
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4">
              {filteredProperties.slice(0, 2).map((item) => (
                <div
                  key={item.id}
                  onClick={() => openModal(item)}
                  className="group relative h-60 rounded-3xl overflow-hidden cursor-pointer border border-white/15 bg-white/[0.04] backdrop-blur-xl shadow-[0_8px_32px_0_rgba(0,0,0,0.37)] transition-transform transition-colors duration-300 ease-out hover:scale-[1.02] hover:border-white/40 transform-gpu"
                >
                  <img
                    src={
                      item.image_url ||
                      'https://images.unsplash.com/photo-1560518883-ce09059eeffa?auto=format&fit=crop&w=800&q=80'
                    }
                    alt={item.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out opacity-75 transform-gpu"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#07090e]/95 via-[#07090e]/30 to-transparent" />
                  <div className="absolute bottom-4 left-4 right-4 transition-transform duration-300 ease-out group-hover:-translate-y-0.5 transform-gpu">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-blue-400 block mb-1">
                      {item.city} • {item.price.toLocaleString('pl-PL')} zł
                    </span>
                    <h3 className="text-sm font-bold line-clamp-1 text-white">{item.title}</h3>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>

      <section
        id="kontakt"
        className={`relative z-10 max-w-7xl w-full mx-auto mt-10 px-6 py-5 rounded-3xl backdrop-blur-xl border transition-all duration-500 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 text-xs ${
          contactHighlighted
            ? 'bg-blue-500/15 border-blue-400/70 ring-2 ring-blue-400/50 shadow-[0_0_35px_rgba(59,130,246,0.35)]'
            : 'bg-[#0b0e16]/85 border-white/10 text-gray-300'
        }`}
      >
        <div className="space-y-1">
          <div className="font-bold text-sm text-white">{AGENCY_INFO.company}</div>
          <div className="text-gray-300">{AGENCY_INFO.street}</div>
        </div>

        <div className="flex flex-wrap items-center gap-6 text-gray-200">
          <span>Tel: {AGENCY_INFO.phone}</span>
          <span>E-mail: {AGENCY_INFO.email}</span>
          <a
            href="/oferty"
            className="text-blue-400 hover:text-blue-300 font-semibold transition-colors"
          >
            Pełny katalog →
          </a>
        </div>
      </section>

      {selectedProperty && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xl flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-[#121622]/85 backdrop-blur-2xl text-white border border-white/20 rounded-3xl max-w-md w-full p-8 shadow-[0_16px_48px_0_rgba(0,0,0,0.5)] transform-gpu">
            <div className="flex justify-between items-start mb-6">
              <div>
                <h3 className="text-xl font-bold tracking-tight">Umów prezentację</h3>
                <p className="text-sm text-gray-400 mt-1">{selectedProperty.title}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedProperty(null)}
                className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-gray-300 hover:text-white hover:bg-white/20 transition-colors transition-transform duration-200 active:scale-95 transform-gpu"
              >
                ✕
              </button>
            </div>

            {submitted ? (
              <div className="py-8 text-center text-emerald-400 font-semibold bg-emerald-500/10 rounded-2xl border border-emerald-500/20 animate-fade-in">
                ✅ Dziękujemy! Skontaktujemy się z Tobą wkrótce.
              </div>
            ) : (
              <form onSubmit={handleInquirySubmit} className="space-y-4">
                {formError && (
                  <div className="p-3 bg-red-500/15 text-red-300 text-xs rounded-2xl border border-red-500/30">
                    {formError}
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium mb-1.5 text-gray-300">
                    Imię i nazwisko (tylko litery, maks. 30 znaków)
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={30}
                    value={name}
                    onChange={(e) => handleNameChange(e.target.value)}
                    placeholder="Jan Kowalski"
                    className="w-full bg-white/5 border border-white/15 rounded-2xl px-4 py-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500 backdrop-blur-md transition-colors duration-200"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium mb-1.5 text-gray-300">
                    Numer telefonu (9 cyfr)
                  </label>
                  <div className="flex items-center bg-white/5 border border-white/15 rounded-2xl px-4 py-3 focus-within:ring-2 focus-within:ring-blue-500 backdrop-blur-md transition-colors duration-200">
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

                <div>
                  <label className="block text-xs font-medium mb-1.5 text-gray-300">Wiadomość (opcjonalnie)</label>
                  <textarea
                    rows={3}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Chciałbym obejrzeć nieruchomość..."
                    className="w-full bg-white/5 border border-white/15 rounded-2xl px-4 py-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500 backdrop-blur-md resize-none transition-colors duration-200"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3.5 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-2xl transition-colors transition-transform duration-200 shadow-lg shadow-blue-600/30 text-sm mt-2 active:scale-95 disabled:opacity-50 transform-gpu"
                >
                  {submitting ? 'Wysyłanie...' : 'Wyślij zgłoszenie'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  )
}