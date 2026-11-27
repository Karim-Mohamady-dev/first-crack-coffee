import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowRight, Check, Coffee, Drop, Flame, Leaf, List, MagnifyingGlass,
  Minus, Plus, ShoppingBag, Star, Sun, Timer, X,
} from '@phosphor-icons/react'
import { detectLang, useDict, type Lang } from './i18n'

type RoastLevel = 0 | 1 | 2
type CartItem = { id: string; qty: number }

const BEANS = [
  { id: 'b1', key: 'bean1', price: 14, roast: 0 as RoastLevel, rating: 4.8 },
  { id: 'b2', key: 'bean2', price: 13, roast: 1 as RoastLevel, rating: 4.9 },
  { id: 'b3', key: 'bean3', price: 11, roast: 1 as RoastLevel, rating: 4.7 },
  { id: 'b4', key: 'bean4', price: 16, roast: 0 as RoastLevel, rating: 4.9 },
  { id: 'b5', key: 'bean5', price: 15, roast: 2 as RoastLevel, rating: 4.6 },
  { id: 'b6', key: 'bean6', price: 14, roast: 2 as RoastLevel, rating: 4.8 },
]

const METHODS = [
  { key: 'method1', icon: Drop },
  { key: 'method2', icon: Coffee },
  { key: 'method3', icon: Flame },
]

const LEVEL_TINT = ['#faf3e7', '#f5e7d0', '#ecd9bd']
const LEVEL_JAR = ['#d9b48a', '#8b5a2b', '#241610']
const LEVEL_BADGE: Record<RoastLevel, string> = { 0: 'badgeLight', 1: 'badgeMedium', 2: 'badgeDark' }
const LEVEL_NAME: Record<RoastLevel, string> = { 0: 'levelLight', 1: 'levelMedium', 2: 'levelDark' }
const LEVEL_END_TEMP = [196, 206, 218]
const LEVEL_CRACK_MIN = [9.5, 8.0, 7.0]

function loadCart(): CartItem[] {
  try {
    const raw = localStorage.getItem('first-crack-cart')
    if (raw) {
      const parsed = JSON.parse(raw) as CartItem[]
      if (Array.isArray(parsed) && parsed.length > 0) return parsed
    }
  } catch { /* fall through to seed */ }
  return [{ id: 'b2', qty: 1 }]
}

function loadRoast(): RoastLevel {
  try {
    const v = localStorage.getItem('first-crack-roast')
    if (v === '0' || v === '1' || v === '2') return Number(v) as RoastLevel
  } catch { /* ignore */ }
  return 0
}

/** Bean temperature (°C) at minute t for a roast level. */
function roastTemp(t: number, level: RoastLevel): number {
  const end = LEVEL_END_TEMP[level]
  const k = level === 0 ? 0.16 : level === 1 ? 0.2 : 0.24
  return 25 + (end - 25) * (1 - Math.exp(-k * t))
}

function curvePoints(level: RoastLevel): string {
  const pts: string[] = []
  for (let t = 0; t <= 12; t += 0.5) {
    const x = 40 + (t / 12) * 320
    const temp = roastTemp(t, level)
    const y = 170 - ((temp - 20) / 220) * 140
    pts.push(`${x.toFixed(1)},${y.toFixed(1)}`)
  }
  return pts.join(' ')
}

export default function App() {
  const [lang, setLang] = useState<Lang>(() => detectLang())
  const { t } = useDict(lang)
  const [level, setLevel] = useState<RoastLevel>(() => loadRoast())
  const [cart, setCart] = useState<CartItem[]>(() => loadCart())
  const [cartOpen, setCartOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [menuOpen, setMenuOpen] = useState(false)
  const [method, setMethod] = useState(0)
  const [email, setEmail] = useState('')
  const [newsState, setNewsState] = useState<'idle' | 'ok' | 'err'>('idle')
  const [orderPlaced, setOrderPlaced] = useState(false)
  const [addedId, setAddedId] = useState<string | null>(null)
  const dialRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    document.documentElement.lang = lang
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
    try { localStorage.setItem('first-crack-lang', lang) } catch { /* ignore */ }
  }, [lang])

  useEffect(() => {
    try { localStorage.setItem('first-crack-roast', String(level)) } catch { /* ignore */ }
  }, [level])

  useEffect(() => {
    try { localStorage.setItem('first-crack-cart', JSON.stringify(cart)) } catch { /* ignore */ }
  }, [cart])

  const cartCount = useMemo(() => cart.reduce((s, i) => s + i.qty, 0), [cart])
  const subtotal = useMemo(
    () => cart.reduce((s, i) => s + (BEANS.find((b) => b.id === i.id)?.price ?? 0) * i.qty, 0),
    [cart],
  )

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return BEANS
    return BEANS.filter((b) => {
      const hay = [t(`beans.${b.key}.name`), t(`beans.${b.key}.origin`), t(`beans.${b.key}.notes`)].join(' ').toLowerCase()
      return hay.includes(q)
    })
  }, [search, t])

  const addToCart = (id: string) => {
    setCart((c) => {
      const found = c.find((i) => i.id === id)
      if (found) return c.map((i) => (i.id === id ? { ...i, qty: i.qty + 1 } : i))
      return [...c, { id, qty: 1 }]
    })
    setAddedId(id)
    setCartOpen(true)
    window.setTimeout(() => setAddedId((cur) => (cur === id ? null : cur)), 1500)
  }

  const setQty = (id: string, qty: number) => {
    setCart((c) => (qty <= 0 ? c.filter((i) => i.id !== id) : c.map((i) => (i.id === id ? { ...i, qty } : i))))
  }

  const checkout = () => {
    setOrderPlaced(true)
    setCart([])
  }

  const dialAngle = (level - 1) * 110 // -110, 0, 110
  const crackX = 40 + (LEVEL_CRACK_MIN[level] / 12) * 320
  const crackY = 170 - ((196 - 20) / 220) * 140

  const setLevelFromAngle = (clientX: number, clientY: number) => {
    const el = dialRef.current
    if (!el) return
    const r = el.getBoundingClientRect()
    const dx = clientX - (r.left + r.width / 2)
    const dy = clientY - (r.top + r.height / 2)
    const deg = (Math.atan2(dy, dx) * 180) / Math.PI + 90
    const norm = ((deg + 180) % 360) - 180
    const next: RoastLevel = norm < -55 ? 0 : norm > 55 ? 2 : 1
    setLevel(next)
  }

  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })
    setMenuOpen(false)
  }

  const roastLabel = (r: RoastLevel) =>
    r === 0 ? t('beans.roastLight') : r === 1 ? t('beans.roastMedium') : t('beans.roastDark')

  return (
    <div className="min-h-screen transition-colors duration-700" style={{ backgroundColor: LEVEL_TINT[level] }}>
      {/* ---------- NAV ---------- */}
      <header className="sticky top-0 z-40 border-b border-[#e5d5b8] bg-[#faf3e7]/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3">
          <button onClick={() => scrollTo('top')} className="flex items-center gap-2 font-display text-xl font-black tracking-wide text-[#3b2314]">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#3b2314] text-[#f5e7d0]">
              <Coffee size={20} weight="fill" />
            </span>
            FIRST CRACK
          </button>
          <nav className="mx-auto hidden items-center gap-6 text-sm font-semibold text-[#5c3d24] md:flex">
            <button onClick={() => scrollTo('beans')} className="hover:text-[#3b2314]">{t('nav.beans')}</button>
            <button onClick={() => scrollTo('roasts')} className="hover:text-[#3b2314]">{t('nav.roasts')}</button>
            <button onClick={() => scrollTo('brew')} className="hover:text-[#3b2314]">{t('nav.brew')}</button>
            <button onClick={() => scrollTo('story')} className="hover:text-[#3b2314]">{t('nav.story')}</button>
          </nav>
          <div className="relative hidden sm:block">
            <MagnifyingGlass size={16} className="pointer-events-none absolute top-1/2 -translate-y-1/2 text-[#a0805a] start-3" />
            <input
              value={search}
              onChange={(e) => { setSearch(e.target.value); if (e.target.value) scrollTo('beans') }}
              placeholder={t('nav.searchPlaceholder')}
              className="w-44 rounded-full border border-[#e5d5b8] bg-white/80 py-2 pe-3 ps-9 text-sm outline-none placeholder:text-[#b59a76] focus:border-[#8b5a2b]"
              aria-label={t('nav.searchPlaceholder')}
            />
          </div>
          <button
            onClick={() => setLang(lang === 'en' ? 'ar' : 'en')}
            className="rounded-full border border-[#d9c39a] px-3 py-1.5 text-sm font-bold text-[#5c3d24] hover:bg-white"
          >
            {lang === 'en' ? 'العربية' : 'English'}
          </button>
          <button
            onClick={() => { setCartOpen(true); setOrderPlaced(false) }}
            className="relative rounded-full bg-[#3b2314] p-2.5 text-[#f5e7d0] hover:bg-[#5c3d24]"
            aria-label={t('nav.cart')}
          >
            <ShoppingBag size={20} />
            {cartCount > 0 && (
              <span className="absolute -end-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-[#c05621] text-[11px] font-bold text-white">
                {cartCount}
              </span>
            )}
          </button>
          <button onClick={() => setMenuOpen(!menuOpen)} className="rounded-full p-2 text-[#3b2314] hover:bg-white md:hidden" aria-label={t('nav.menu')}>
            {menuOpen ? <X size={22} /> : <List size={22} />}
          </button>
        </div>
        {menuOpen && (
          <div className="border-t border-[#e5d5b8] px-4 py-3 md:hidden">
            <div className="relative mb-3">
              <MagnifyingGlass size={16} className="pointer-events-none absolute top-1/2 -translate-y-1/2 text-[#a0805a] start-3" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t('nav.searchPlaceholder')}
                className="w-full rounded-full border border-[#e5d5b8] bg-white/80 py-2 pe-3 ps-9 text-sm outline-none"
                aria-label={t('nav.searchPlaceholder')}
              />
            </div>
            <div className="flex flex-col gap-1 text-sm font-semibold text-[#5c3d24]">
              <button onClick={() => scrollTo('beans')} className="rounded-lg px-3 py-2 text-start hover:bg-white">{t('nav.beans')}</button>
              <button onClick={() => scrollTo('roasts')} className="rounded-lg px-3 py-2 text-start hover:bg-white">{t('nav.roasts')}</button>
              <button onClick={() => scrollTo('brew')} className="rounded-lg px-3 py-2 text-start hover:bg-white">{t('nav.brew')}</button>
              <button onClick={() => scrollTo('story')} className="rounded-lg px-3 py-2 text-start hover:bg-white">{t('nav.story')}</button>
            </div>
          </div>
        )}
      </header>

      {/* ---------- HERO ---------- */}
      <section id="top" className="mx-auto grid max-w-6xl items-center gap-10 px-4 pb-16 pt-12 md:grid-cols-2 md:pt-20">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full border border-[#d9c39a] bg-white/70 px-4 py-1.5 text-xs font-extrabold tracking-[0.2em] text-[#8b5a2b]">
            <Flame size={14} weight="fill" /> {t(`hero.${LEVEL_BADGE[level]}`)}
          </span>
          <h1 className="mt-5 font-display text-6xl font-black leading-[0.95] text-[#3b2314] md:text-7xl">
            {t('hero.title1')}<br />{t('hero.title2')}
          </h1>
          <p className="mt-5 max-w-md text-lg leading-relaxed text-[#6b4a2f]">{t('hero.sub')}</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <button onClick={() => scrollTo('beans')} className="flex items-center gap-2 rounded-full bg-[#3b2314] px-6 py-3 font-bold text-[#f5e7d0] hover:bg-[#5c3d24]">
              {t('hero.shopCta')} <ArrowRight size={18} />
            </button>
            <button onClick={() => scrollTo('brew')} className="rounded-full border-2 border-[#3b2314] px-6 py-3 font-bold text-[#3b2314] hover:bg-white/60">
              {t('hero.brewCta')}
            </button>
          </div>
          <p className="mt-5 flex items-center gap-2 text-sm font-semibold text-[#8b5a2b]">
            <Sun size={16} /> {t('hero.note')}
          </p>
        </div>

        {/* Bean jar visual */}
        <div className="flex flex-col items-center">
          <div className="relative flex h-72 w-56 items-end justify-center overflow-hidden rounded-t-[7rem] rounded-b-3xl border-4 border-[#3b2314] bg-white/50 shadow-xl">
            <div
              className="absolute bottom-0 w-full transition-all duration-700"
              style={{ height: level === 0 ? '62%' : level === 1 ? '72%' : '82%', backgroundColor: LEVEL_JAR[level] }}
            />
            <div className="relative z-10 mb-4 flex flex-wrap justify-center gap-2 px-4">
              {Array.from({ length: 14 }).map((_, i) => (
                <span
                  key={i}
                  className="block h-6 w-5 rounded-[50%] transition-colors duration-700"
                  style={{ backgroundColor: LEVEL_JAR[level], opacity: 0.55 + (i % 3) * 0.18, transform: `rotate(${(i % 5) * 24 - 48}deg)` }}
                />
              ))}
            </div>
            <span className="absolute top-4 z-10 rounded-full bg-[#3b2314] px-3 py-1 text-[11px] font-bold tracking-widest text-[#f5e7d0]">
              {t(`dial.${LEVEL_NAME[level]}`).toUpperCase()}
            </span>
          </div>
          <p className="mt-3 text-sm font-semibold text-[#8b5a2b]">{t('dial.beanJar')} — {t(`dial.${LEVEL_NAME[level]}`)}</p>
        </div>
      </section>

      {/* ---------- ROAST DIAL ---------- */}
      <section id="roasts" className="mx-auto max-w-6xl px-4 pb-16">
        <div className="rounded-3xl border border-[#e5d5b8] bg-white/70 p-6 shadow-sm md:p-10">
          <h2 className="font-display text-3xl font-black text-[#3b2314] md:text-4xl">{t('dial.title')}</h2>
          <p className="mt-2 max-w-2xl text-[#6b4a2f]">{t('dial.subtitle')}</p>

          <div className="mt-8 grid items-center gap-10 lg:grid-cols-2">
            {/* Dial */}
            <div className="flex flex-col items-center">
              <div
                ref={dialRef}
                className="relative h-64 w-64 cursor-pointer select-none md:h-72 md:w-72"
                onPointerDown={(e) => { (e.target as HTMLElement).setPointerCapture?.(e.pointerId); setLevelFromAngle(e.clientX, e.clientY) }}
                onPointerMove={(e) => { if (e.buttons === 1) setLevelFromAngle(e.clientX, e.clientY) }}
                role="slider"
                aria-label={t('dial.title')}
                aria-valuemin={0}
                aria-valuemax={2}
                aria-valuenow={level}
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') setLevel((l) => Math.max(0, l - 1) as RoastLevel)
                  if (e.key === 'ArrowRight' || e.key === 'ArrowUp') setLevel((l) => Math.min(2, l + 1) as RoastLevel)
                }}
              >
                <svg viewBox="0 0 200 200" className="h-full w-full">
                  <circle cx="100" cy="100" r="88" fill="#fff8ec" stroke="#e5d5b8" strokeWidth="2" />
                  {/* three clickable segments */}
                  {([0, 1, 2] as RoastLevel[]).map((lv) => {
                    const start = -125 + lv * 80
                    const end = start + 70
                    const a0 = ((start - 90) * Math.PI) / 180
                    const a1 = ((end - 90) * Math.PI) / 180
                    const r0 = 62, r1 = 84
                    const d = `M ${100 + r0 * Math.cos(a0)} ${100 + r0 * Math.sin(a0)} L ${100 + r1 * Math.cos(a0)} ${100 + r1 * Math.sin(a0)} A ${r1} ${r1} 0 0 1 ${100 + r1 * Math.cos(a1)} ${100 + r1 * Math.sin(a1)} L ${100 + r0 * Math.cos(a1)} ${100 + r0 * Math.sin(a1)} A ${r0} ${r0} 0 0 0 ${100 + r0 * Math.cos(a0)} ${100 + r0 * Math.sin(a0)} Z`
                    return (
                      <path
                        key={lv}
                        d={d}
                        fill={level === lv ? LEVEL_JAR[lv] : '#e8dcc4'}
                        stroke="#fff8ec"
                        strokeWidth="2"
                        style={{ cursor: 'pointer', transition: 'fill 0.4s' }}
                        onClick={() => setLevel(lv)}
                      />
                    )
                  })}
                  {/* needle */}
                  <g style={{ transform: `rotate(${dialAngle}deg)`, transformOrigin: '100px 100px', transition: 'transform 0.5s cubic-bezier(0.22,1,0.36,1)' }}>
                    <line x1="100" y1="100" x2="100" y2="42" stroke="#3b2314" strokeWidth="5" strokeLinecap="round" />
                    <circle cx="100" cy="42" r="7" fill="#c05621" />
                  </g>
                  <circle cx="100" cy="100" r="14" fill="#3b2314" />
                  <circle cx="100" cy="100" r="5" fill="#f5e7d0" />
                </svg>
                <div className="pointer-events-none absolute inset-x-0 bottom-6 text-center">
                  <div className="font-display text-2xl font-black text-[#3b2314]">{t(`dial.${LEVEL_NAME[level]}`)}</div>
                  <div className="text-xs font-bold tracking-widest text-[#8b5a2b]">{t(`hero.${LEVEL_BADGE[level]}`)}</div>
                </div>
              </div>
              <div className="mt-4 flex items-center gap-3">
                <button
                  onClick={() => setLevel((l) => Math.max(0, l - 1) as RoastLevel)}
                  disabled={level === 0}
                  className="rounded-full border border-[#d9c39a] bg-white px-4 py-2 text-sm font-bold text-[#3b2314] disabled:opacity-40"
                >
                  ← {t('dial.levelLight')}
                </button>
                <button
                  onClick={() => setLevel((l) => Math.min(2, l + 1) as RoastLevel)}
                  disabled={level === 2}
                  className="rounded-full border border-[#d9c39a] bg-white px-4 py-2 text-sm font-bold text-[#3b2314] disabled:opacity-40"
                >
                  {t('dial.levelDark')} →
                </button>
              </div>
              <p className="mt-3 text-center text-xs text-[#a0805a]">{t('dial.hint')}</p>
            </div>

            {/* Roast curve */}
            <div>
              <div className="rounded-2xl border border-[#e5d5b8] bg-white p-4">
                <div className="mb-2 flex items-center justify-between text-sm font-bold text-[#5c3d24]">
                  <span className="flex items-center gap-1.5"><Timer size={16} /> {t('dial.tempLabel')}</span>
                  <span>{LEVEL_END_TEMP[level]}°C · {t('dial.timeLabel')} 12:00</span>
                </div>
                <svg viewBox="0 0 400 190" className="w-full">
                  {[60, 100, 140, 180].map((temp) => {
                    const y = 170 - ((temp - 20) / 220) * 140
                    return (
                      <g key={temp}>
                        <line x1="40" y1={y} x2="360" y2={y} stroke="#efe3cb" />
                        <text x="34" y={y + 4} textAnchor="end" fontSize="10" fill="#a0805a">{temp}°</text>
                      </g>
                    )
                  })}
                  {[0, 4, 8, 12].map((m) => (
                    <text key={m} x={40 + (m / 12) * 320} y="186" textAnchor="middle" fontSize="10" fill="#a0805a">{m}:00</text>
                  ))}
                  {/* first-crack reference line */}
                  <line x1="40" y1={crackY} x2="360" y2={crackY} stroke="#c05621" strokeDasharray="5 4" strokeWidth="1.5" />
                  <polyline points={curvePoints(level)} fill="none" stroke="#3b2314" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" style={{ transition: 'all 0.5s' }} />
                  <circle cx={crackX} cy={crackY} r="7" fill="#c05621" stroke="#fff" strokeWidth="2" style={{ transition: 'cx 0.5s' }} />
                  <text x={Math.min(crackX + 12, 250)} y={crackY - 10} fontSize="11" fontWeight="800" fill="#c05621">
                    {t('dial.firstCrack')} 196°C
                  </text>
                  <text x="40" y="16" fontSize="11" fill="#a0805a">{t('dial.charge')} 25°C</text>
                </svg>
              </div>
              <div className="mt-4 grid grid-cols-3 gap-3 text-center">
                {([0, 1, 2] as RoastLevel[]).map((lv) => (
                  <button
                    key={lv}
                    onClick={() => setLevel(lv)}
                    className={`rounded-2xl border-2 p-3 transition ${level === lv ? 'border-[#3b2314] bg-white shadow' : 'border-[#e5d5b8] bg-white/50'}`}
                  >
                    <span className="mx-auto mb-2 block h-5 w-5 rounded-full border border-black/10" style={{ backgroundColor: LEVEL_JAR[lv] }} />
                    <span className="block text-sm font-bold text-[#3b2314]">{t(`dial.${LEVEL_NAME[lv]}`)}</span>
                    <span className="block text-xs text-[#8b5a2b]">{LEVEL_END_TEMP[lv]}°C</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- BEANS ---------- */}
      <section id="beans" className="mx-auto max-w-6xl px-4 pb-16">
        <h2 className="font-display text-3xl font-black text-[#3b2314] md:text-4xl">{t('beans.title')}</h2>
        <p className="mt-2 max-w-2xl text-[#6b4a2f]">{t('beans.subtitle')}</p>
        {filtered.length === 0 ? (
          <p className="mt-8 rounded-2xl border border-[#e5d5b8] bg-white/70 p-6 text-center font-semibold text-[#6b4a2f]">{t('beans.noResults')}</p>
        ) : (
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((b) => (
              <article key={b.id} className="flex flex-col rounded-3xl border border-[#e5d5b8] bg-white/80 p-5 shadow-sm transition hover:shadow-md">
                <div className="flex items-start justify-between gap-2">
                  <span className="flex h-14 w-14 items-center justify-center rounded-2xl" style={{ backgroundColor: LEVEL_JAR[b.roast] }}>
                    <Coffee size={28} className="text-white/90" weight="fill" />
                  </span>
                  <span className="rounded-full bg-[#f5e7d0] px-3 py-1 text-xs font-bold text-[#5c3d24]">{roastLabel(b.roast)}</span>
                </div>
                <h3 className="mt-4 font-display text-xl font-bold text-[#3b2314]">{t(`beans.${b.key}.name`)}</h3>
                <p className="mt-1 flex items-center gap-1 text-sm font-semibold text-[#8b5a2b]">
                  <Leaf size={14} /> {t(`beans.${b.key}.origin`)}
                </p>
                <p className="mt-2 text-sm text-[#6b4a2f]">{t(`beans.${b.key}.notes`)}</p>
                <p className="mt-2 flex items-center gap-1 text-sm font-bold text-[#c05621]">
                  <Star size={15} weight="fill" /> {b.rating.toFixed(1)}
                </p>
                <div className="mt-4 flex items-center justify-between border-t border-[#efe3cb] pt-4">
                  <div>
                    <span className="text-xl font-black text-[#3b2314]">${b.price}</span>
                    <span className="ms-1 text-xs text-[#a0805a]">{t('beans.perBag')}</span>
                  </div>
                  <button
                    onClick={() => addToCart(b.id)}
                    className={`flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-bold transition ${addedId === b.id ? 'bg-[#2f7d32] text-white' : 'bg-[#3b2314] text-[#f5e7d0] hover:bg-[#5c3d24]'}`}
                  >
                    {addedId === b.id ? <><Check size={16} /> {t('beans.added')}</> : <><ShoppingBag size={16} /> {t('beans.addToCart')}</>}
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* ---------- BREW GUIDE ---------- */}
      <section id="brew" className="mx-auto max-w-6xl px-4 pb-16">
        <h2 className="font-display text-3xl font-black text-[#3b2314] md:text-4xl">{t('brew.title')}</h2>
        <p className="mt-2 max-w-2xl text-[#6b4a2f]">{t('brew.subtitle')}</p>
        <div className="mt-8 grid gap-3 sm:grid-cols-3">
          {METHODS.map((m, i) => {
            const Icon = m.icon
            return (
              <button
                key={m.key}
                onClick={() => setMethod(i)}
                className={`rounded-3xl border-2 p-5 text-start transition ${method === i ? 'border-[#3b2314] bg-white shadow' : 'border-[#e5d5b8] bg-white/50'}`}
              >
                <Icon size={26} className="text-[#8b5a2b]" weight="fill" />
                <span className="mt-3 block font-display text-lg font-bold text-[#3b2314]">{t(`brew.${m.key}.name`)}</span>
                <span className="mt-1 block text-sm text-[#6b4a2f]">{t(`brew.${m.key}.desc`)}</span>
              </button>
            )
          })}
        </div>
        <div className="mt-5 rounded-3xl border border-[#e5d5b8] bg-white/80 p-6 shadow-sm md:p-8">
          <div className="flex flex-wrap gap-6 text-sm">
            <span><strong className="text-[#8b5a2b]">{t('brew.ratio')}: </strong><span className="font-bold text-[#3b2314]">{t(`brew.${METHODS[method].key}.ratio`)}</span></span>
            <span><strong className="text-[#8b5a2b]">{t('brew.grind')}: </strong><span className="font-bold text-[#3b2314]">{t(`brew.${METHODS[method].key}.grind`)}</span></span>
            <span><strong className="text-[#8b5a2b]">{t('brew.time')}: </strong><span className="font-bold text-[#3b2314]">{t(`brew.${METHODS[method].key}.time`)}</span></span>
          </div>
          <h3 className="mt-6 font-display text-xl font-bold text-[#3b2314]">{t('brew.steps')}</h3>
          <ol className="mt-3 space-y-3">
            {[1, 2, 3, 4, 5].map((n) => (
              <li key={n} className="flex gap-3 text-[#6b4a2f]">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#3b2314] text-xs font-bold text-[#f5e7d0]">{n}</span>
                <span className="pt-1">{t(`brew.${METHODS[method].key}.step${n}`)}</span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ---------- STORY ---------- */}
      <section id="story" className="mx-auto max-w-6xl px-4 pb-16">
        <div className="grid gap-8 rounded-3xl bg-[#3b2314] p-8 text-[#f5e7d0] md:grid-cols-2 md:p-12">
          <div>
            <h2 className="font-display text-3xl font-black md:text-4xl">{t('story.title')}</h2>
            <p className="mt-4 leading-relaxed text-[#e8dcc4]">{t('story.text1')}</p>
            <p className="mt-3 leading-relaxed text-[#e8dcc4]">{t('story.text2')}</p>
          </div>
          <div className="grid grid-cols-3 gap-4 self-center">
            {[1, 2, 3].map((n) => (
              <div key={n} className="rounded-2xl bg-white/10 p-4 text-center">
                <div className="font-display text-3xl font-black">{t(`story.stat${n}.value`)}</div>
                <div className="mt-1 text-xs font-semibold text-[#d9c39a]">{t(`story.stat${n}.label`)}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- FOOTER ---------- */}
      <footer className="border-t border-[#e5d5b8] bg-[#efe3cb]/60">
        <div className="mx-auto max-w-6xl px-4 py-10">
          <div className="grid gap-8 md:grid-cols-2">
            <div>
              <p className="flex items-center gap-2 font-display text-xl font-black text-[#3b2314]">
                <Coffee size={20} weight="fill" /> FIRST CRACK
              </p>
              <p className="mt-2 text-sm text-[#6b4a2f]">{t('app.tagline')}</p>
              <p className="mt-3 text-xs text-[#a0805a]">{t('footer.demoNote')}</p>
            </div>
            <div>
              <h3 className="font-display text-lg font-bold text-[#3b2314]">{t('footer.newsletter')}</h3>
              <p className="mt-1 text-sm text-[#6b4a2f]">{t('footer.newsletterText')}</p>
              <form
                className="mt-3 flex gap-2"
                onSubmit={(e) => {
                  e.preventDefault()
                  setNewsState(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ? 'ok' : 'err')
                }}
              >
                <input
                  type="email"
                  value={email}
                  onChange={(e) => { setEmail(e.target.value); setNewsState('idle') }}
                  placeholder={t('footer.placeholder')}
                  className="w-full rounded-full border border-[#d9c39a] bg-white px-4 py-2.5 text-sm outline-none focus:border-[#8b5a2b]"
                  aria-label={t('footer.placeholder')}
                />
                <button type="submit" className="shrink-0 rounded-full bg-[#3b2314] px-5 py-2.5 text-sm font-bold text-[#f5e7d0] hover:bg-[#5c3d24]">
                  {t('footer.subscribe')}
                </button>
              </form>
              {newsState === 'ok' && <p className="mt-2 flex items-center gap-1.5 text-sm font-bold text-[#2f7d32]"><Check size={16} /> {t('footer.success')}</p>}
              {newsState === 'err' && <p className="mt-2 text-sm font-bold text-[#b3261e]">{t('footer.invalid')}</p>}
            </div>
          </div>
          <p className="mt-8 border-t border-[#e5d5b8] pt-4 text-center text-xs text-[#a0805a]">
            © 2026 {t('footer.rights')} · {t('app.demo')}
          </p>
        </div>
      </footer>

      {/* ---------- CART DRAWER ---------- */}
      {cartOpen && (
        <div className="fixed inset-0 z-50">
          <div className="absolute inset-0 bg-black/40" onClick={() => setCartOpen(false)} />
          <aside className="absolute end-0 top-0 flex h-full w-full max-w-md flex-col bg-[#faf3e7] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#e5d5b8] p-5">
              <h2 className="font-display text-2xl font-black text-[#3b2314]">{t('cart.title')}</h2>
              <button onClick={() => setCartOpen(false)} className="rounded-full p-2 hover:bg-white" aria-label="Close">
                <X size={22} className="text-[#3b2314]" />
              </button>
            </div>
            {orderPlaced ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
                <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[#2f7d32] text-white"><Check size={32} /></span>
                <p className="font-display text-2xl font-black text-[#3b2314]">{t('cart.orderPlaced')}</p>
                <p className="text-[#6b4a2f]">{t('cart.orderThanks')}</p>
                <button onClick={() => { setCartOpen(false); setOrderPlaced(false) }} className="mt-2 rounded-full bg-[#3b2314] px-6 py-3 font-bold text-[#f5e7d0]">
                  {t('cart.continueShopping')}
                </button>
              </div>
            ) : cart.length === 0 ? (
              <p className="flex-1 p-6 text-center text-[#6b4a2f]">{t('cart.empty')}</p>
            ) : (
              <>
                <div className="flex-1 space-y-4 overflow-y-auto p-5">
                  {cart.map((item) => {
                    const bean = BEANS.find((b) => b.id === item.id)!
                    return (
                      <div key={item.id} className="flex items-center gap-3 rounded-2xl border border-[#e5d5b8] bg-white p-3">
                        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl" style={{ backgroundColor: LEVEL_JAR[bean.roast] }}>
                          <Coffee size={22} className="text-white/90" weight="fill" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-bold text-[#3b2314]">{t(`beans.${bean.key}.name`)}</p>
                          <p className="text-sm text-[#8b5a2b]">${bean.price} · {roastLabel(bean.roast)}</p>
                        </div>
                        <div className="flex items-center gap-1">
                          <button onClick={() => setQty(item.id, item.qty - 1)} className="rounded-full border border-[#d9c39a] p-1.5 hover:bg-[#faf3e7]" aria-label="Decrease">
                            <Minus size={14} />
                          </button>
                          <span className="w-6 text-center text-sm font-bold">{item.qty}</span>
                          <button onClick={() => setQty(item.id, item.qty + 1)} className="rounded-full border border-[#d9c39a] p-1.5 hover:bg-[#faf3e7]" aria-label="Increase">
                            <Plus size={14} />
                          </button>
                        </div>
                        <button onClick={() => setQty(item.id, 0)} className="text-xs font-bold text-[#b3261e] hover:underline">{t('cart.remove')}</button>
                      </div>
                    )
                  })}
                </div>
                <div className="border-t border-[#e5d5b8] p-5">
                  <div className="flex justify-between text-lg font-black text-[#3b2314]">
                    <span>{t('cart.subtotal')}</span>
                    <span>${subtotal}</span>
                  </div>
                  <button onClick={checkout} className="mt-4 w-full rounded-full bg-[#3b2314] py-3 font-bold text-[#f5e7d0] hover:bg-[#5c3d24]">
                    {t('cart.checkout')} — ${subtotal}
                  </button>
                  <p className="mt-2 text-center text-xs text-[#a0805a]">{t('cart.demoCheckoutNote')}</p>
                </div>
              </>
            )}
          </aside>
        </div>
      )}
    </div>
  )
}
