'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useRouter } from 'next/navigation'

type UserRole = 'client' | 'agent'

interface Property {
  id: number
  title: string
  price: number
  city: string
  type: 'sale' | 'rent'
  building_type?: string
  area?: number
  image_url?: string
}

interface Inquiry {
  id: number
  name: string
  phone: string
  message: string
  created_at: string
  properties?: { title: string }
}

const FAVORITES_KEY = 'dommarzen_favorites'

export default function DashboardPage() {
  const router = useRouter()
  const [userLabel, setUserLabel] = useState<string | null>(null)
  const [userPhone, setUserPhone] = useState<string | null>(null)
  const [role, setRole] = useState<UserRole>('client')
  const [properties, setProperties] = useState<Property[]>([])
  const [inquiries, setInquiries] = useState<Inquiry[]>([])
  const [favoriteIds, setFavoriteIds] = useState<number[]>([])

  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [price, setPrice] = useState('')
  const [city, setCity] = useState('Poznań')
  const [rooms, setRooms] = useState('2')
  const [area, setArea] = useState('50')
  const [type, setType] = useState<'sale' | 'rent'>('sale')
  const [buildingType, setBuildingType] = useState('Apartamentowiec')
  const [floor, setFloor] = useState('2')
  const [totalFloors, setTotalFloors] = useState('4')
  const [adminFee, setAdminFee] = useState('550')
  const [heating, setHeating] = useState('Miejskie')
  const [market, setMarket] = useState('Wtórny')
  const [imageUrl, setImageUrl] = useState('')

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(FAVORITES_KEY)
      if (saved) {
        setFavoriteIds(JSON.parse(saved))
      }
    } catch {}

    async function checkUser() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        router.push('/login')
        return
      }

      const { data: profile } = await supabase
        .from('profiles')
        .select('full_name, phone, role')
        .eq('id', user.id)
        .single()

      const resolvedRole: UserRole =
        profile?.role === 'agent' || user.user_metadata?.role === 'agent' ? 'agent' : 'client'
      const resolvedName = profile?.full_name || user.user_metadata?.full_name
      const resolvedPhone = profile?.phone || user.user_metadata?.phone || null

      setRole(resolvedRole)
      setUserPhone(resolvedPhone)

      const display = resolvedName
        ? `${resolvedName} (${user.email})`
        : user.email || 'Konto'

      setUserLabel(display)
      fetchData(resolvedRole, resolvedPhone)
    }

    checkUser()
  }, [router])

  async function fetchData(activeRole: UserRole, phoneValue: string | null) {
    const { data: propsData } = await supabase
      .from('properties')
      .select('id, title, price, city, type, building_type, area, image_url')
      .order('created_at', { ascending: false })

    if (propsData) setProperties(propsData)

    if (activeRole === 'agent') {
      const { data: inqData } = await supabase
        .from('inquiries')
        .select('*, properties(title)')
        .order('created_at', { ascending: false })

      if (inqData) setInquiries(inqData as Inquiry[])
    } else if (phoneValue) {
      const { data: myInqData } = await supabase
        .from('inquiries')
        .select('*, properties(title)')
        .eq('phone', phoneValue)
        .order('created_at', { ascending: false })

      if (myInqData) setInquiries(myInqData as Inquiry[])
    } else {
      setInquiries([])
    }
  }

  async function handleAddProperty(e: React.FormEvent) {
    e.preventDefault()
    if (role !== 'agent') return

    const { error } = await supabase.from('properties').insert([
      {
        title,
        description,
        price: Number(price),
        city,
        rooms: Number(rooms),
        area: Number(area),
        type,
        building_type: buildingType,
        floor: Number(floor),
        total_floors: Number(totalFloors),
        admin_fee: Number(adminFee),
        heating,
        market,
        image_url:
          imageUrl ||
          'https://images.unsplash.com/photo-1560518883-ce09059eeffa?auto=format&fit=crop&w=800&q=80',
      },
    ])

    if (!error) {
      setTitle('')
      setDescription('')
      setPrice('')
      setImageUrl('')
      fetchData(role, userPhone)
      alert('Oferta została opublikowana!')
    } else {
      alert('Błąd podczas dodawania oferty: ' + error.message)
    }
  }

  async function handleDeleteProperty(id: number) {
    if (role !== 'agent') return
    if (!confirm('Czy na pewno chcesz usunąć tę ofertę?')) return
    await supabase.from('properties').delete().eq('id', id)
    fetchData(role, userPhone)
  }

  async function handleDeleteInquiry(id: number) {
    await supabase.from('inquiries').delete().eq('id', id)
    fetchData(role, userPhone)
  }

  function handleRemoveFavorite(id: number) {
    const next = favoriteIds.filter((item) => item !== id)
    setFavoriteIds(next)
    window.localStorage.setItem(FAVORITES_KEY, JSON.stringify(next))
  }

  async function handleLogout() {
    await supabase.auth.signOut()
    router.push('/')
  }

  if (!userLabel) {
    return (
      <div className="min-h-screen bg-[#07090e] text-gray-400 flex items-center justify-center text-sm">
        Sprawdzanie uprawnień...
      </div>
    )
  }

  const favoriteProperties = properties.filter((p) => favoriteIds.includes(p.id))

  return (
    <div className="min-h-screen bg-[#07090e] text-white relative overflow-hidden p-6 md:p-12 selection:bg-blue-500 selection:text-white">
      <div className="fixed inset-0 z-0 pointer-events-none">
        <img
          src="https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=2000&q=80"
          alt="Background"
          className="w-full h-full object-cover opacity-20 scale-105 transform-gpu"
        />
        <div className="absolute inset-0 bg-gradient-to-tr from-[#07090e] via-[#07090e]/90 to-black/40" />
      </div>

      <header className="relative z-10 max-w-7xl mx-auto px-6 py-4 flex flex-wrap gap-4 justify-between items-center rounded-3xl bg-white/[0.03] backdrop-blur-xl border border-white/10 shadow-[0_8px_32px_0_rgba(0,0,0,0.37)] mb-8">
        <div className="flex items-center gap-3">
          <span className="w-9 h-9 rounded-2xl bg-white/10 backdrop-blur-xl flex items-center justify-center text-sm font-extrabold border border-white/20">
            DM
          </span>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-base font-bold tracking-wide">Moje Konto</h1>
              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-blue-500/20 border border-blue-400/30 text-blue-200">
                {role === 'agent' ? 'Sprzedawca / Agent' : 'Klient / Gość'}
              </span>
            </div>
            <p className="text-xs text-gray-400">{userLabel}</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <a
            href="/oferty"
            className="px-4 py-2 text-xs font-medium rounded-2xl bg-white/10 hover:bg-white/20 backdrop-blur-xl border border-white/15 transition-colors"
          >
            Katalog ofert
          </a>
          <a
            href="/"
            className="px-4 py-2 text-xs font-medium rounded-2xl bg-white/10 hover:bg-white/20 backdrop-blur-xl border border-white/15 transition-colors"
          >
            Strona główna
          </a>
          <button
            type="button"
            onClick={handleLogout}
            className="px-4 py-2 text-xs font-medium bg-red-500/20 hover:bg-red-500/30 text-red-300 border border-red-500/30 rounded-2xl transition-colors"
          >
            Wyloguj się
          </button>
        </div>
      </header>

      {role === 'agent' ? (
        <main className="relative z-10 max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-5 bg-white/[0.04] backdrop-blur-xl p-6 md:p-8 rounded-3xl shadow-[0_8px_32px_0_rgba(0,0,0,0.37)] border border-white/15 h-fit">
            <h2 className="text-lg font-bold mb-5">Dodaj ogłoszenie</h2>
            <form onSubmit={handleAddProperty} className="space-y-4">
              <div>
                <label className="block text-xs font-medium mb-1 text-gray-300">Tytuł ogłoszenia</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="np. Słoneczne 2 pokoje z balkonem"
                  className="w-full bg-white/5 border border-white/15 rounded-2xl px-4 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1 text-gray-300">Typ transakcji</label>
                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value as 'sale' | 'rent')}
                    className="w-full bg-[#121622] border border-white/15 rounded-2xl px-3 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="sale">Sprzedaż</option>
                    <option value="rent">Wynajem</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1 text-gray-300">Cena (zł)</label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    placeholder="650000"
                    className="w-full bg-white/5 border border-white/15 rounded-2xl px-4 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1 text-gray-300">Rodzaj zabudowy</label>
                  <select
                    value={buildingType}
                    onChange={(e) => setBuildingType(e.target.value)}
                    className="w-full bg-[#121622] border border-white/15 rounded-2xl px-3 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="Apartamentowiec">Apartamentowiec</option>
                    <option value="Blok">Blok</option>
                    <option value="Dom">Dom</option>
                    <option value="Kamienica">Kamienica</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1 text-gray-300">Rynek</label>
                  <select
                    value={market}
                    onChange={(e) => setMarket(e.target.value)}
                    className="w-full bg-[#121622] border border-white/15 rounded-2xl px-3 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="Wtórny">Wtórny</option>
                    <option value="Pierwotny">Pierwotny</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1 text-gray-300">Miasto</label>
                  <input
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full bg-white/5 border border-white/15 rounded-2xl px-3 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1 text-gray-300">Pokoje</label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={rooms}
                    onChange={(e) => setRooms(e.target.value)}
                    className="w-full bg-white/5 border border-white/15 rounded-2xl px-3 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1 text-gray-300">Metraż (m²)</label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={area}
                    onChange={(e) => setArea(e.target.value)}
                    className="w-full bg-white/5 border border-white/15 rounded-2xl px-3 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1 text-gray-300">Piętro (0=parter)</label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={floor}
                    onChange={(e) => setFloor(e.target.value)}
                    className="w-full bg-white/5 border border-white/15 rounded-2xl px-3 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1 text-gray-300">Liczba pięter</label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={totalFloors}
                    onChange={(e) => setTotalFloors(e.target.value)}
                    className="w-full bg-white/5 border border-white/15 rounded-2xl px-3 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1 text-gray-300">Czynsz adm. (zł)</label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={adminFee}
                    onChange={(e) => setAdminFee(e.target.value)}
                    className="w-full bg-white/5 border border-white/15 rounded-2xl px-3 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1 text-gray-300">Ogrzewanie</label>
                  <select
                    value={heating}
                    onChange={(e) => setHeating(e.target.value)}
                    className="w-full bg-[#121622] border border-white/15 rounded-2xl px-3 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="Miejskie">Miejskie</option>
                    <option value="Gazowe">Gazowe</option>
                    <option value="Elektryczne">Elektryczne</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1 text-gray-300">Zdjęcie (URL)</label>
                  <input
                    type="url"
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full bg-white/5 border border-white/15 rounded-2xl px-3 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium mb-1 text-gray-300">Opis</label>
                <textarea
                  rows={3}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Szczegółowy opis nieruchomości..."
                  className="w-full bg-white/5 border border-white/15 rounded-2xl px-4 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                />
              </div>

              <button
                type="submit"
                className="w-full py-3.5 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-2xl transition-colors transition-transform duration-200 shadow-lg shadow-blue-600/30 text-sm active:scale-95 transform-gpu"
              >
                + Opublikuj ofertę
              </button>
            </form>
          </div>

          <div className="lg:col-span-7 space-y-8">
            <div className="bg-white/[0.04] backdrop-blur-xl p-6 md:p-8 rounded-3xl shadow-[0_8px_32px_0_rgba(0,0,0,0.37)] border border-white/15">
              <h2 className="text-lg font-bold mb-4">Zgłoszenia od klientów ({inquiries.length})</h2>
              {inquiries.length === 0 ? (
                <p className="text-sm text-gray-400 font-light">Brak nowych zgłoszeń.</p>
              ) : (
                <div className="space-y-3">
                  {inquiries.map((inq) => (
                    <div
                      key={inq.id}
                      className="p-4 border border-white/10 rounded-2xl flex justify-between items-start gap-4 bg-white/[0.03]"
                    >
                      <div>
                        <div className="text-xs font-semibold text-blue-400 mb-1">
                          Oferta: {inq.properties?.title || 'Nieznana oferta'}
                        </div>
                        <div className="font-bold text-sm">
                          {inq.name} • <span className="text-gray-300 font-normal">{inq.phone}</span>
                        </div>
                        {inq.message && <p className="text-xs text-gray-400 mt-1.5 leading-relaxed">{inq.message}</p>}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteInquiry(inq.id)}
                        className="text-xs px-3 py-1.5 rounded-xl bg-red-500/15 text-red-300 hover:bg-red-500/25 transition-colors shrink-0"
                      >
                        Usuń
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white/[0.04] backdrop-blur-xl p-6 md:p-8 rounded-3xl shadow-[0_8px_32px_0_rgba(0,0,0,0.37)] border border-white/15">
              <h2 className="text-lg font-bold mb-4">Zarządzanie ofertami ({properties.length})</h2>
              <div className="divide-y divide-white/10">
                {properties.map((prop) => (
                  <div key={prop.id} className="py-3.5 flex justify-between items-center gap-4">
                    <div>
                      <div className="font-semibold text-sm">{prop.title}</div>
                      <div className="text-xs text-gray-400 mt-0.5">
                        {prop.city} • {prop.building_type || 'Apartamentowiec'} •{' '}
                        {prop.type === 'sale' ? 'Sprzedaż' : 'Wynajem'} •{' '}
                        <span className="text-blue-400 font-medium">{prop.price.toLocaleString('pl-PL')} zł</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteProperty(prop.id)}
                      className="px-3.5 py-1.5 text-xs bg-red-500/15 text-red-300 rounded-xl hover:bg-red-500/25 transition-colors font-medium shrink-0"
                    >
                      Usuń
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </main>
      ) : (
        <main className="relative z-10 max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 bg-white/[0.04] backdrop-blur-xl p-6 md:p-8 rounded-3xl shadow-[0_8px_32px_0_rgba(0,0,0,0.37)] border border-white/15">
            <div className="flex justify-between items-center mb-5">
              <h2 className="text-lg font-bold">Zapisane oferty ({favoriteProperties.length})</h2>
              <a href="/oferty" className="text-xs text-blue-400 hover:text-blue-300 font-semibold">
                Przeglądaj katalog →
              </a>
            </div>

            {favoriteProperties.length === 0 ? (
              <p className="text-sm text-gray-400 font-light">
                Nie masz jeszcze zapisanych ofert. Kliknij serduszko w katalogu, aby dodać ogłoszenie.
              </p>
            ) : (
              <div className="space-y-3">
                {favoriteProperties.map((prop) => (
                  <div
                    key={prop.id}
                    className="p-4 border border-white/10 rounded-2xl flex justify-between items-center gap-4 bg-white/[0.03]"
                  >
                    <div>
                      <div className="font-semibold text-sm">{prop.title}</div>
                      <div className="text-xs text-gray-400 mt-0.5">
                        {prop.city} • {prop.type === 'sale' ? 'Sprzedaż' : 'Wynajem'} •{' '}
                        <span className="text-blue-400 font-medium">{prop.price.toLocaleString('pl-PL')} zł</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveFavorite(prop.id)}
                      className="text-xs px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-gray-200 transition-colors shrink-0"
                    >
                      Usuń z ulubionych
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-5 bg-white/[0.04] backdrop-blur-xl p-6 md:p-8 rounded-3xl shadow-[0_8px_32px_0_rgba(0,0,0,0.37)] border border-white/15 h-fit">
            <h2 className="text-lg font-bold mb-4">Moje zgłoszenia ({inquiries.length})</h2>
            {inquiries.length === 0 ? (
              <p className="text-sm text-gray-400 font-light">
                Brak wysłanych zgłoszeń dla tego numeru telefonu.
              </p>
            ) : (
              <div className="space-y-3">
                {inquiries.map((inq) => (
                  <div
                    key={inq.id}
                    className="p-4 border border-white/10 rounded-2xl flex justify-between items-start gap-4 bg-white/[0.03]"
                  >
                    <div>
                      <div className="text-xs font-semibold text-blue-400 mb-1">
                        Oferta: {inq.properties?.title || 'Nieznana oferta'}
                      </div>
                      <div className="font-bold text-sm">
                        {inq.name} • <span className="text-gray-300 font-normal">{inq.phone}</span>
                      </div>
                      {inq.message && <p className="text-xs text-gray-400 mt-1.5 leading-relaxed">{inq.message}</p>}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteInquiry(inq.id)}
                      className="text-xs px-3 py-1.5 rounded-xl bg-red-500/15 text-red-300 hover:bg-red-500/25 transition-colors shrink-0"
                    >
                      Usuń
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </main>
      )}
    </div>
  )
}