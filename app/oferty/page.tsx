'use client'

import { useEffect, useMemo, useState } from 'react'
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
  building_type?: string
  floor?: number
  total_floors?: number
  admin_fee?: number
  heating?: string
  market?: string
}

const NAME_REGEX = /^[A-Za-zÀ-ÖØ-öø-ÿąćęłńóśźżĄĆĘŁŃÓŚŹŻ\s-]{1,30}$/
const PHONE_REGEX = /^\d{9}$/
const FAVORITES_KEY = 'dommarzen_favorites'
const ITEMS_PER_PAGE = 6

export default function OffersPage() {
  const [properties, setProperties] = useState<Property[]>([])
  const [loading, setLoading] = useState(true)

  const [filterType, setFilterType] = useState<'all' | 'sale' | 'rent'>('all')
  const [buildingType, setBuildingType] = useState<string>('all')
  const [roomsFilter, setRoomsFilter] = useState<string>('all')
  const [searchCity, setSearchCity] = useState('')
  const [minPrice, setMinPrice] = useState('')
  const [maxPrice, setMaxPrice] = useState('')
  const [minArea, setMinArea] = useState('')
  const [sortBy, setSortBy] = useState<'newest' | 'price_asc' | 'price_desc' | 'sqm_asc'>('newest')
  const [onlyFavorites, setOnlyFavorites] = useState(false)
  const [favorites, setFavorites] = useState<number[]>([])
  const [currentPage, setCurrentPage] = useState(1)

  const [selectedProperty, setSelectedProperty] = useState<Property | null>(null)
  const [downPaymentPercent, setDownPaymentPercent] = useState(20)
  const [loanYears, setLoanYears] = useState(25)

  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [message, setMessage] = useState('')
  const [formError, setFormError] = useState<string | null>(null)
  const [submitted, setSubmitted] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    fetchProperties()
    try {
      const saved = window.localStorage.getItem(FAVORITES_KEY)
      if (saved) {
        setFavorites(JSON.parse(saved))
      }
    } catch {}
  }, [])

  useEffect(() => {
    setCurrentPage(1)
  }, [
    filterType,
    buildingType,
    roomsFilter,
    searchCity,
    minPrice,
    maxPrice,
    minArea,
    sortBy,
    onlyFavorites,
  ])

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

  function toggleFavorite(id: number, e?: React.MouseEvent) {
    if (e) e.stopPropagation()
    setFavorites((prev) => {
      const next = prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
      window.localStorage.setItem(FAVORITES_KEY, JSON.stringify(next))
      return next
    })
  }

  function resetFilters() {
    setFilterType('all')
    setBuildingType('all')
    setRoomsFilter('all')
    setSearchCity('')
    setMinPrice('')
    setMaxPrice('')
    setMinArea('')
    setOnlyFavorites(false)
    setSortBy('newest')
    setCurrentPage(1)
  }

  function goToPage(page: number) {
    setCurrentPage(page)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function handleNameChange(value: string) {
    const filtered = value
      .replace(/[^A-Za-zÀ-ÖØ-öø-ÿąćęłńóśźżĄĆĘŁŃÓŚŹŻ\s-]/g, '')
      .slice(0, 30)
    setName(filtered)
    if (formError) setFormError(null)
  }

  function handlePhoneChange(value: string) {
    setPhone(value.replace(/\D/g, '').slice(0, 9))
    if (formError) setFormError(null)
  }

  function openDetails(property: Property) {
    setSelectedProperty(property)
    setFormError(null)
    setSubmitted(false)
    setDownPaymentPercent(20)
    setLoanYears(25)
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
        setName('')
        setPhone('')
        setMessage('')
        setFormError(null)
      }, 2200)
    } else {
      setFormError('Błąd podczas wysyłania formularza!')
    }
  }

  const filteredAndSorted = useMemo(() => {
    const list = properties.filter((p) => {
      if (onlyFavorites && !favorites.includes(p.id)) return false
      if (filterType !== 'all' && p.type !== filterType) return false
      if (buildingType !== 'all' && (p.building_type || 'Apartamentowiec') !== buildingType) {
        return false
      }
      if (roomsFilter !== 'all') {
        if (roomsFilter === '4+' && p.rooms < 4) return false
        if (roomsFilter !== '4+' && p.rooms !== Number(roomsFilter)) return false
      }
      if (searchCity && !p.city.toLowerCase().includes(searchCity.trim().toLowerCase())) {
        return false
      }
      if (minPrice && p.price < Number(minPrice)) return false
      if (maxPrice && p.price > Number(maxPrice)) return false
      if (minArea && p.area < Number(minArea)) return false
      return true
    })

    const sorted = [...list]
    if (sortBy === 'price_asc') {
      sorted.sort((a, b) => a.price - b.price)
    } else if (sortBy === 'price_desc') {
      sorted.sort((a, b) => b.price - a.price)
    } else if (sortBy === 'sqm_asc') {
      sorted.sort((a, b) => a.price / (a.area || 1) - b.price / (b.area || 1))
    }
    return sorted
  }, [
    properties,
    onlyFavorites,
    favorites,
    filterType,
    buildingType,
    roomsFilter,
    searchCity,
    minPrice,
    maxPrice,
    minArea,
    sortBy,
  ])

  const totalPages = Math.max(1, Math.ceil(filteredAndSorted.length / ITEMS_PER_PAGE))
  const safePage = Math.min(currentPage, totalPages)

  const paginatedProperties = useMemo(() => {
    const start = (safePage - 1) * ITEMS_PER_PAGE
    return filteredAndSorted.slice(start, start + ITEMS_PER_PAGE)
  }, [filteredAndSorted, safePage])

  const monthlyMortgage = useMemo(() => {
    if (!selectedProperty || selectedProperty.type !== 'sale') return 0
    const principal = selectedProperty.price * (1 - downPaymentPercent / 100)
    const monthlyRate = 0.072 / 12
    const months = loanYears * 12
    if (principal <= 0) return 0
    const payment =
      (principal * (monthlyRate * Math.pow(1 + monthlyRate, months))) /
      (Math.pow(1 + monthlyRate, months) - 1)
    return Math.round(payment)
  }, [selectedProperty, downPaymentPercent, loanYears])

  function renderPagination() {
    if (loading || filteredAndSorted.length === 0 || totalPages <= 1) return null

    const pages = Array.from({ length: totalPages }, (_, idx) => idx + 1)

    return (
      <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-3.5 rounded-3xl bg-white/[0.03] backdrop-blur-xl border border-white/10">
        <span className="text-xs text-gray-400">
          Strona <strong className="text-white">{safePage}</strong> z{' '}
          <strong className="text-white">{totalPages}</strong>
        </span>

        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            disabled={safePage === 1}
            onClick={() => goToPage(safePage - 1)}
            className="px-3.5 py-1.5 rounded-xl text-xs font-medium bg-white/[0.04] hover:bg-white/15 border border-white/10 text-gray-200 disabled:opacity-35 disabled:pointer-events-none transition-colors"
          >
            ← Poprzednia
          </button>

          {pages.map((page) => (
            <button
              key={page}
              type="button"
              onClick={() => goToPage(page)}
              className={`w-8 h-8 rounded-xl text-xs font-semibold border transition-colors ${
                safePage === page
                  ? 'bg-blue-600 border-blue-400 text-white shadow-md'
                  : 'bg-white/[0.03] hover:bg-white/15 border-white/10 text-gray-300'
              }`}
            >
              {page}
            </button>
          ))}

          <button
            type="button"
            disabled={safePage === totalPages}
            onClick={() => goToPage(safePage + 1)}
            className="px-3.5 py-1.5 rounded-xl text-xs font-medium bg-white/[0.04] hover:bg-white/15 border border-white/10 text-gray-200 disabled:opacity-35 disabled:pointer-events-none transition-colors"
          >
            Następna →
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#07090e] text-white relative overflow-hidden flex flex-col justify-between p-6 md:p-10 selection:bg-blue-500 selection:text-white">
      <div className="fixed inset-0 z-0 pointer-events-none">
        <img
          src="https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=2000&q=80"
          alt="Background"
          className="w-full h-full object-cover opacity-20 scale-105 transform-gpu"
        />
        <div className="absolute inset-0 bg-gradient-to-tr from-[#07090e] via-[#07090e]/92 to-black/40" />
      </div>

      <header className="relative z-10 max-w-7xl w-full mx-auto px-6 py-4 flex justify-between items-center rounded-3xl bg-white/[0.03] backdrop-blur-xl border border-white/10 shadow-[0_8px_32px_0_rgba(0,0,0,0.37)] mb-8">
        <a href="/" className="text-lg font-bold tracking-wider flex items-center gap-3">
          <span className="w-9 h-9 rounded-2xl bg-white/10 backdrop-blur-xl flex items-center justify-center text-sm font-extrabold border border-white/20">
            DM
          </span>
          <span>DomMarzeń</span>
        </a>

        <div className="flex items-center space-x-3">
          <button
            type="button"
            onClick={() => setOnlyFavorites((v) => !v)}
            className={`px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-medium transition-colors border flex items-center gap-2 ${
              onlyFavorites
                ? 'bg-rose-500/20 border-rose-400/40 text-rose-200'
                : 'bg-white/[0.04] hover:bg-white/15 border-white/10 text-gray-200'
            }`}
          >
            <span>{onlyFavorites ? '♥' : '♡'}</span>
            <span>Ulubione ({favorites.length})</span>
          </button>

          <a
            href="/"
            className="hidden sm:inline-block px-4 py-2.5 rounded-2xl bg-white/10 hover:bg-white/20 backdrop-blur-xl text-sm font-medium transition-colors border border-white/15"
          >
            Strona główna
          </a>

          <a
            href="/login"
            className="px-4 py-2.5 rounded-2xl bg-blue-600/80 hover:bg-blue-500 text-xs sm:text-sm font-medium transition-colors shadow-lg"
          >
            Konto
          </a>
        </div>
      </header>

      <main className="relative z-10 max-w-7xl w-full mx-auto flex-grow">
        <section className="rounded-3xl bg-white/[0.03] backdrop-blur-2xl border border-white/10 p-5 md:p-6 mb-8 shadow-[0_8px_32px_0_rgba(0,0,0,0.35)]">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
            <div className="flex space-x-1 bg-white/[0.04] border border-white/10 p-1 rounded-2xl">
              {(['all', 'sale', 'rent'] as const).map((typeKey) => (
                <button
                  key={typeKey}
                  type="button"
                  onClick={() => setFilterType(typeKey)}
                  className={`text-xs px-4 py-2 rounded-xl transition-colors ${
                    filterType === typeKey
                      ? 'bg-blue-600 text-white font-semibold shadow-md'
                      : 'text-gray-400 hover:text-white'
                  }`}
                >
                  {typeKey === 'all' ? 'Wszystkie' : typeKey === 'sale' ? 'Na sprzedaż' : 'Na wynajem'}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-xs text-gray-400 mr-1">Pokoje:</span>
              {(['all', '1', '2', '3', '4+'] as const).map((room) => (
                <button
                  key={room}
                  type="button"
                  onClick={() => setRoomsFilter(room)}
                  className={`text-xs px-3 py-1.5 rounded-xl border transition-colors ${
                    roomsFilter === room
                      ? 'bg-white/20 border-white/30 text-white font-semibold'
                      : 'bg-white/[0.03] border-white/10 text-gray-400 hover:text-white'
                  }`}
                >
                  {room === 'all' ? 'Dowolna' : room}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={resetFilters}
              className="text-xs text-gray-400 hover:text-white underline underline-offset-4 transition-colors"
            >
              Wyczyść filtry
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <input
              type="text"
              placeholder="Lokalizacja (np. Poznań)..."
              value={searchCity}
              onChange={(e) => setSearchCity(e.target.value)}
              className="bg-white/5 border border-white/15 rounded-2xl px-4 py-2.5 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />

            <select
              value={buildingType}
              onChange={(e) => setBuildingType(e.target.value)}
              className="bg-[#121622] border border-white/15 rounded-2xl px-4 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">Rodzaj zabudowy: Wszystkie</option>
              <option value="Apartamentowiec">Apartamentowiec</option>
              <option value="Blok">Blok</option>
              <option value="Dom">Dom</option>
              <option value="Kamienica">Kamienica</option>
            </select>

            <input
              type="text"
              inputMode="numeric"
              placeholder="Cena od (zł)"
              value={minPrice}
              onChange={(e) => setMinPrice(e.target.value.replace(/\D/g, ''))}
              className="bg-white/5 border border-white/15 rounded-2xl px-4 py-2.5 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />

            <input
              type="text"
              inputMode="numeric"
              placeholder="Cena do (zł)"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value.replace(/\D/g, ''))}
              className="bg-white/5 border border-white/15 rounded-2xl px-4 py-2.5 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />

            <input
              type="text"
              inputMode="numeric"
              placeholder="Powierzchnia od (m²)"
              value={minArea}
              onChange={(e) => setMinArea(e.target.value.replace(/\D/g, ''))}
              className="bg-white/5 border border-white/15 rounded-2xl px-4 py-2.5 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </section>

        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
          <div>
            <h1 className="text-2xl md:text-3xl font-black tracking-tight">
              {onlyFavorites ? 'Zapisane oferty' : 'Nieruchomości w Polsce'}
            </h1>
            <p className="text-gray-400 text-xs mt-1">
              Znaleziono <span className="text-white font-semibold">{filteredAndSorted.length}</span> ogłoszeń
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-gray-400">Sortuj:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="bg-[#121622] border border-white/15 rounded-2xl px-3.5 py-2 text-xs text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="newest">Od najnowszych</option>
              <option value="price_asc">Cena: od najniższej</option>
              <option value="price_desc">Cena: od najwyższej</option>
              <option value="sqm_asc">Cena za m²: od najniższej</option>
            </select>
          </div>
        </div>

        <div className="mb-5">{renderPagination()}</div>

        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-52 rounded-3xl bg-white/[0.03] border border-white/10 animate-pulse"
              />
            ))}
          </div>
        ) : filteredAndSorted.length === 0 ? (
          <div className="text-center py-20 text-gray-400 text-sm bg-white/[0.02] border border-white/10 rounded-3xl backdrop-blur-xl">
            Brak ogłoszeń spełniających wybrane kryteria.
          </div>
        ) : (
          <>
            <div className="space-y-5">
              {paginatedProperties.map((item) => {
                const pricePerSqm = Math.round(item.price / (item.area || 1))
                const isFav = favorites.includes(item.id)
                const floorLabel =
                  item.floor === 0
                    ? 'Parter'
                    : `${item.floor ?? 2}/${item.total_floors ?? 4} piętro`

                return (
                  <article
                    key={item.id}
                    onClick={() => openDetails(item)}
                    className="group cursor-pointer rounded-3xl overflow-hidden border border-white/12 bg-white/[0.03] hover:bg-white/[0.06] backdrop-blur-2xl shadow-[0_8px_32px_0_rgba(0,0,0,0.35)] transition-colors transition-transform duration-300 hover:border-white/30 grid grid-cols-1 md:grid-cols-12 transform-gpu"
                  >
                    <div className="md:col-span-4 relative h-56 md:h-auto overflow-hidden">
                      <img
                        src={
                          item.image_url ||
                          'https://images.unsplash.com/photo-1560518883-ce09059eeffa?auto=format&fit=crop&w=800&q=80'
                        }
                        alt={item.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 transform-gpu"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#07090e]/70 via-transparent to-transparent" />
                      <span className="absolute top-3 left-3 text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-black/60 backdrop-blur-md border border-white/15 text-blue-300">
                        {item.type === 'sale' ? 'Sprzedaż' : 'Wynajem'}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => toggleFavorite(item.id, e)}
                        aria-label="Dodaj do ulubionych"
                        className={`absolute top-3 right-3 w-9 h-9 rounded-full backdrop-blur-md border flex items-center justify-center text-base transition-colors ${
                          isFav
                            ? 'bg-rose-500/30 border-rose-400/50 text-rose-300'
                            : 'bg-black/50 border-white/15 text-white/80 hover:text-white'
                        }`}
                      >
                        {isFav ? '♥' : '♡'}
                      </button>
                    </div>

                    <div className="md:col-span-8 p-6 flex flex-col justify-between">
                      <div>
                        <div className="flex flex-wrap justify-between items-start gap-2 mb-2">
                          <div>
                            <div className="text-xl md:text-2xl font-extrabold text-white">
                              {item.price.toLocaleString('pl-PL')} zł
                              {item.type === 'rent' && (
                                <span className="text-xs font-normal text-gray-400"> / mies.</span>
                              )}
                            </div>
                            <div className="text-xs text-blue-400 font-medium mt-0.5">
                              {pricePerSqm.toLocaleString('pl-PL')} zł/m²
                              {item.admin_fee ? ` • czynsz adm. ${item.admin_fee} zł` : ''}
                            </div>
                          </div>

                          <span className="text-xs px-3 py-1 rounded-xl bg-white/5 border border-white/10 text-gray-300">
                            {item.building_type || 'Apartamentowiec'} • Rynek {item.market || 'Wtórny'}
                          </span>
                        </div>

                        <h2 className="text-lg font-bold text-white group-hover:text-blue-300 transition-colors mt-2">
                          {item.title}
                        </h2>
                        <p className="text-xs text-gray-400 mt-1">📍 {item.city}</p>
                        <p className="text-xs text-gray-300 line-clamp-2 mt-2.5 font-light leading-relaxed">
                          {item.description}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-4 mt-4 text-xs text-gray-300">
                        <div className="flex flex-wrap items-center gap-4">
                          <span>📐 <strong>{item.area}</strong> m²</span>
                          <span>🛏 <strong>{item.rooms}</strong> {item.rooms === 1 ? 'pokój' : 'pokoje'}</span>
                          <span>🏢 {floorLabel}</span>
                          <span>🔥 {item.heating || 'Miejskie'}</span>
                        </div>
                        <span className="text-blue-400 font-semibold group-hover:translate-x-1 transition-transform">
                          Szczegóły i kontakt →
                        </span>
                      </div>
                    </div>
                  </article>
                )
              })}
            </div>

            <div className="mt-7">{renderPagination()}</div>
          </>
        )}
      </main>

      {selectedProperty && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-xl flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-[#0e121b]/95 backdrop-blur-2xl text-white border border-white/20 rounded-3xl max-w-4xl w-full my-auto overflow-hidden shadow-[0_24px_64px_0_rgba(0,0,0,0.7)] transform-gpu">
            <div className="relative h-64 sm:h-72">
              <img
                src={
                  selectedProperty.image_url ||
                  'https://images.unsplash.com/photo-1560518883-ce09059eeffa?auto=format&fit=crop&w=1200&q=80'
                }
                alt={selectedProperty.title}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0e121b] via-[#0e121b]/30 to-transparent" />

              <div className="absolute top-4 right-4 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => toggleFavorite(selectedProperty.id)}
                  className={`px-3.5 py-2 rounded-full backdrop-blur-md border text-xs font-semibold transition-colors ${
                    favorites.includes(selectedProperty.id)
                      ? 'bg-rose-500/30 border-rose-400/50 text-rose-200'
                      : 'bg-black/60 border-white/20 text-white hover:bg-black/80'
                  }`}
                >
                  {favorites.includes(selectedProperty.id) ? '♥ W ulubionych' : '♡ Zapisz'}
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedProperty(null)}
                  className="w-9 h-9 rounded-full bg-black/60 backdrop-blur-md border border-white/20 flex items-center justify-center text-white hover:bg-black/80 transition-colors"
                >
                  ✕
                </button>
              </div>

              <div className="absolute bottom-4 left-6 right-6 flex flex-wrap justify-between items-end gap-3">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-blue-400">
                    {selectedProperty.type === 'sale' ? 'Sprzedaż' : 'Wynajem'} • {selectedProperty.city}
                  </span>
                  <h2 className="text-2xl font-black mt-1">{selectedProperty.title}</h2>
                </div>
                <div className="text-right">
                  <div className="text-2xl font-extrabold text-white">
                    {selectedProperty.price.toLocaleString('pl-PL')} zł
                  </div>
                  <div className="text-xs text-blue-300">
                    {Math.round(selectedProperty.price / (selectedProperty.area || 1)).toLocaleString('pl-PL')}{' '}
                    zł/m²
                  </div>
                </div>
              </div>
            </div>

            <div className="p-6 md:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 max-h-[65vh] overflow-y-auto">
              <div className="lg:col-span-7 space-y-6">
                <div>
                  <h3 className="text-sm font-bold uppercase tracking-wider text-gray-400 mb-3">
                    Szczegóły ogłoszenia
                  </h3>
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div className="p-3 rounded-2xl bg-white/[0.03] border border-white/10">
                      <span className="text-gray-400 block">Powierzchnia</span>
                      <span className="font-bold text-sm">{selectedProperty.area} m²</span>
                    </div>
                    <div className="p-3 rounded-2xl bg-white/[0.03] border border-white/10">
                      <span className="text-gray-400 block">Liczba pokoi</span>
                      <span className="font-bold text-sm">{selectedProperty.rooms}</span>
                    </div>
                    <div className="p-3 rounded-2xl bg-white/[0.03] border border-white/10">
                      <span className="text-gray-400 block">Piętro</span>
                      <span className="font-bold text-sm">
                        {selectedProperty.floor === 0
                          ? 'Parter'
                          : `${selectedProperty.floor ?? 2} / ${selectedProperty.total_floors ?? 4}`}
                      </span>
                    </div>
                    <div className="p-3 rounded-2xl bg-white/[0.03] border border-white/10">
                      <span className="text-gray-400 block">Rodzaj zabudowy</span>
                      <span className="font-bold text-sm">
                        {selectedProperty.building_type || 'Apartamentowiec'}
                      </span>
                    </div>
                    <div className="p-3 rounded-2xl bg-white/[0.03] border border-white/10">
                      <span className="text-gray-400 block">Czynsz administracyjny</span>
                      <span className="font-bold text-sm">{selectedProperty.admin_fee ?? 550} zł/mies.</span>
                    </div>
                    <div className="p-3 rounded-2xl bg-white/[0.03] border border-white/10">
                      <span className="text-gray-400 block">Ogrzewanie / Rynek</span>
                      <span className="font-bold text-sm">
                        {selectedProperty.heating || 'Miejskie'} • {selectedProperty.market || 'Wtórny'}
                      </span>
                    </div>
                  </div>
                </div>

                <div>
                  <h3 className="text-sm font-bold uppercase tracking-wider text-gray-400 mb-2">Opis</h3>
                  <p className="text-sm text-gray-300 leading-relaxed font-light">
                    {selectedProperty.description}
                  </p>
                </div>

                {selectedProperty.type === 'sale' && (
                  <div className="p-5 rounded-3xl bg-blue-500/10 border border-blue-400/20 space-y-4">
                    <div className="flex justify-between items-center">
                      <h3 className="text-sm font-bold text-blue-200">Kalkulator kredytowy</h3>
                      <span className="text-lg font-extrabold text-white">
                        ~{monthlyMortgage.toLocaleString('pl-PL')} zł/mies.
                      </span>
                    </div>

                    <div>
                      <div className="flex justify-between text-xs text-gray-300 mb-1">
                        <span>Wkład własny: {downPaymentPercent}%</span>
                        <span>
                          {Math.round(
                            (selectedProperty.price * downPaymentPercent) / 100
                          ).toLocaleString('pl-PL')}{' '}
                          zł
                        </span>
                      </div>
                      <input
                        type="range"
                        min={10}
                        max={80}
                        step={5}
                        value={downPaymentPercent}
                        onChange={(e) => setDownPaymentPercent(Number(e.target.value))}
                        className="w-full accent-blue-500"
                      />
                    </div>

                    <div>
                      <div className="flex justify-between text-xs text-gray-300 mb-1">
                        <span>Okres kredytowania: {loanYears} lat</span>
                        <span>RRSO ~7,2%</span>
                      </div>
                      <input
                        type="range"
                        min={5}
                        max={35}
                        step={5}
                        value={loanYears}
                        onChange={(e) => setLoanYears(Number(e.target.value))}
                        className="w-full accent-blue-500"
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="lg:col-span-5 bg-white/[0.03] border border-white/10 rounded-3xl p-6 h-fit">
                <h3 className="text-lg font-bold mb-1">Umów prezentację</h3>
                <p className="text-xs text-gray-400 mb-4">
                  Zostaw kontakt, a skontaktujemy się w sprawie tej nieruchomości.
                </p>

                {submitted ? (
                  <div className="py-8 text-center text-emerald-400 font-semibold bg-emerald-500/10 rounded-2xl border border-emerald-500/20 text-sm">
                    ✅ Zgłoszenie wysłane! Oddzwonimy wkrótce.
                  </div>
                ) : (
                  <form onSubmit={handleInquirySubmit} className="space-y-3.5">
                    {formError && (
                      <div className="p-3 bg-red-500/15 text-red-300 text-xs rounded-2xl border border-red-500/30">
                        {formError}
                      </div>
                    )}

                    <div>
                      <label className="block text-xs font-medium mb-1 text-gray-300">
                        Imię i nazwisko (tylko litery)
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={30}
                        value={name}
                        onChange={(e) => handleNameChange(e.target.value)}
                        placeholder="Jan Kowalski"
                        className="w-full bg-white/5 border border-white/15 rounded-2xl px-4 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium mb-1 text-gray-300">
                        Telefon (9 cyfr)
                      </label>
                      <div className="flex items-center bg-white/5 border border-white/15 rounded-2xl px-4 py-2.5 focus-within:ring-2 focus-within:ring-blue-500">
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
                      <label className="block text-xs font-medium mb-1 text-gray-300">
                        Wiadomość (opcjonalnie)
                      </label>
                      <textarea
                        rows={3}
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        placeholder="Dzień dobry, interesuje mnie ta oferta..."
                        className="w-full bg-white/5 border border-white/15 rounded-2xl px-4 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full py-3 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-2xl transition-colors shadow-lg shadow-blue-600/30 text-sm active:scale-95 disabled:opacity-50 transform-gpu"
                    >
                      {submitting ? 'Wysyłanie...' : 'Wyślij wiadomość'}
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}    