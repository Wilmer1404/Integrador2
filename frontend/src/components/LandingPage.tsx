import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Leaf, Scan, Users, ChevronRight, ShieldCheck,
  Smartphone, Wifi, WifiOff, CheckCircle, Zap, Lock, ArrowRight,
  Globe, CloudUpload,
} from 'lucide-react';

/* ─── tiny hook: intersection observer para fade-in ─── */
function useFadeIn() {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setVisible(true); obs.disconnect(); } }, { threshold: 0.15 });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  return { ref, visible };
}


export const LandingPage: React.FC = () => {
  const hero = useFadeIn();
  const bento = useFadeIn();
  const steps = useFadeIn();
  const showcase = useFadeIn();

  return (
    <div className="min-h-screen bg-[#060d12] font-sans antialiased text-white overflow-x-hidden">

      {/* ══════════ NAVBAR ══════════ */}
      <nav className="sticky top-0 z-50 bg-[#060d12]/80 backdrop-blur-xl border-b border-white/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 bg-gradient-to-br from-emerald-400 to-emerald-600 rounded-xl flex items-center justify-center shadow-lg shadow-emerald-500/30">
                <Leaf className="h-5 w-5 text-white" />
              </div>
              <span className="text-lg font-black tracking-tight">
                Agro<span className="text-emerald-400">Monitor</span>
              </span>
            </div>
            <div className="flex items-center gap-4">
              <Link to="/login" className="text-sm font-semibold text-slate-400 hover:text-white transition-colors hidden sm:block">
                Iniciar Sesión
              </Link>
              <Link to="/register" className="inline-flex items-center gap-2 px-4 py-2 text-sm font-bold text-black bg-emerald-400 rounded-xl hover:bg-emerald-300 transition-all shadow-lg shadow-emerald-500/20">
                Comenzar Gratis
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* ══════════ HERO ══════════ */}
      <section className="relative pt-24 pb-20 overflow-hidden">
        {/* Radial glow background */}
        <div className="absolute inset-0 -z-10">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[900px] h-[500px] bg-emerald-500/10 rounded-full blur-[120px]" />
          <div className="absolute top-40 right-10 w-64 h-64 bg-blue-500/10 rounded-full blur-3xl" />
        </div>

        {/* Grid lines decorative */}
        <div className="absolute inset-0 -z-10 opacity-[0.04]"
          style={{ backgroundImage: 'linear-gradient(to right, white 1px, transparent 1px), linear-gradient(to bottom, white 1px, transparent 1px)', backgroundSize: '60px 60px' }} />

        <div
          ref={hero.ref}
          className={`max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center transition-all duration-1000 ${hero.visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}
        >
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-bold uppercase tracking-widest mb-8">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
            </span>
            Sistema de Cosecha Digital · NFC
          </div>

          <h1 className="text-5xl sm:text-6xl md:text-7xl font-black tracking-tight leading-[1.05] mb-6">
            Cada jaba cosechada,{' '}
            <br className="hidden md:block" />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 via-green-300 to-blue-400">
              registrada en segundos.
            </span>
          </h1>

          <p className="text-lg text-slate-400 max-w-2xl mx-auto mb-10 leading-relaxed">
            AgroMonitor digitaliza el control de cosecha con tecnología NFC. Sin papel, sin errores, con trazabilidad total desde el campo hasta la gerencia — incluso sin internet.
          </p>

          <div className="flex flex-col sm:flex-row justify-center gap-4">
            <Link to="/register" className="inline-flex items-center justify-center gap-2 px-8 py-4 text-base font-bold text-black bg-emerald-400 rounded-2xl hover:bg-emerald-300 transition-all shadow-2xl shadow-emerald-500/25 hover:scale-105 group">
              Registrar mi Empresa
              <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
            </Link>
            <Link to="/login" className="inline-flex items-center justify-center gap-2 px-8 py-4 text-base font-semibold text-slate-300 bg-white/5 border border-white/10 rounded-2xl hover:bg-white/10 transition-all">
              Entrar al sistema
            </Link>
          </div>

          {/* Stats strip */}
          <div className="mt-16 grid grid-cols-3 gap-4 max-w-lg mx-auto">
            {[
              { val: 'NFC', sub: 'Tecnología física' },
              { val: '100%', sub: 'Offline-first' },
              { val: 'SaaS', sub: 'Multi-empresa' },
            ].map(({ val, sub }) => (
              <div key={val} className="bg-white/5 border border-white/5 rounded-2xl px-4 py-3 text-center">
                <p className="text-2xl font-black text-emerald-400">{val}</p>
                <p className="text-xs text-slate-500 mt-0.5">{sub}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ══════════ BENTO GRID "SCREENSHOTS" ══════════ */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div
          ref={bento.ref}
          className={`transition-all duration-1000 delay-100 ${bento.visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-12'}`}
        >
          <div className="text-center mb-14">
            <p className="text-xs font-bold uppercase tracking-widest text-emerald-400 mb-3">El sistema en acción</p>
            <h2 className="text-4xl font-black">Diseñado para el campo y la gerencia</h2>
            <p className="text-slate-400 mt-3 max-w-xl mx-auto">Dos interfaces perfectamente adaptadas: un panel web para el administrador y una app móvil para el capataz en campo.</p>
          </div>

          {/* Bento grid principal */}
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">

            {/* Card Grande: Dashboard */}
            <div className="lg:col-span-3 bg-gradient-to-br from-slate-900 to-slate-800 rounded-3xl p-6 border border-white/5 overflow-hidden relative group hover:border-emerald-500/30 transition-colors">
              <div className="absolute top-0 right-0 w-48 h-48 bg-emerald-500/10 rounded-full blur-3xl group-hover:bg-emerald-500/15 transition-colors" />
              <div className="mb-5 flex items-start justify-between">
                <div>
                  <span className="text-xs font-bold uppercase tracking-widest text-emerald-400">Panel Administrador</span>
                  <h3 className="text-xl font-black mt-1">Tablero Gerencial en Tiempo Real</h3>
                  <p className="text-slate-400 text-sm mt-1.5 max-w-xs">KPIs de producción, gráficos por día y sector, todo actualizable con un clic.</p>
                </div>
                <div className="flex gap-1.5">
                  <span className="flex h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                  <span className="text-[10px] text-emerald-400 font-bold">En Vivo</span>
                </div>
              </div>
              {/* Screenshot simulado: Dashboard */}
              <div className="rounded-xl overflow-hidden border border-white/5 bg-slate-950">
                <div className="flex gap-1.5 px-3 py-2 bg-slate-900/80 border-b border-white/5">
                  {['#ef4444','#f59e0b','#22c55e'].map(c => <span key={c} className="w-2.5 h-2.5 rounded-full" style={{background: c}} />)}
                </div>
                {/* Mock Dashboard */}
                <div className="p-4 bg-slate-950">
                  <div className="flex items-center gap-2 mb-4">
                    <span className="text-sm font-bold text-white">Tablero Gerencial de Cosecha</span>
                    <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">En Vivo</span>
                  </div>
                  {/* KPI cards */}
                  <div className="grid grid-cols-4 gap-2 mb-4">
                    {[
                      { label: 'JABAS TOTALES', val: '2,847', color: 'text-emerald-400', icon: '↗' },
                      { label: 'FUNDOS ACTIVOS', val: '3', color: 'text-blue-400', icon: '◎' },
                      { label: 'CUADRILLAS', val: '5', color: 'text-purple-400', icon: '⊞' },
                      { label: 'JORNALEROS NFC', val: '48', color: 'text-amber-400', icon: '♦' },
                    ].map(({ label, val, color, icon }) => (
                      <div key={label} className="bg-slate-900 rounded-xl p-3 border border-white/5">
                        <p className="text-[8px] text-slate-500 uppercase tracking-wider">{label}</p>
                        <p className={`text-xl font-black mt-1 ${color}`}>{val}</p>
                        <p className="text-[8px] text-slate-600 mt-0.5">{icon} registrados</p>
                      </div>
                    ))}
                  </div>
                  {/* Chart bars mock */}
                  <div className="bg-slate-900 rounded-xl p-3 border border-white/5">
                    <p className="text-[9px] text-slate-400 mb-3 font-semibold">JABAS POR DÍA</p>
                    <div className="flex items-end gap-1.5 h-16">
                      {[40, 65, 45, 80, 60, 90, 75, 55, 85, 70, 95, 88].map((h, i) => (
                        <div key={i} className="flex-1 rounded-t-sm bg-gradient-to-t from-emerald-600 to-emerald-400" style={{ height: `${h}%`, opacity: i === 10 ? 1 : 0.5 + i * 0.04 }} />
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Card Vertical: App Móvil NFC */}
            <div className="lg:col-span-2 bg-gradient-to-br from-emerald-950 to-slate-900 rounded-3xl p-6 border border-emerald-500/20 overflow-hidden relative group">
              <div className="absolute bottom-0 left-0 w-40 h-40 bg-emerald-400/10 rounded-full blur-2xl" />
              <span className="text-xs font-bold uppercase tracking-widest text-emerald-400">Terminal de Campo</span>
              <h3 className="text-xl font-black mt-1 mb-1.5">App del Capataz</h3>
              <p className="text-slate-400 text-sm mb-5">Escanea pulseras NFC y registra jabas sin conexión a internet.</p>
              {/* Phone mockup */}
              <div className="flex justify-center">
                <div className="w-48 rounded-[2rem] overflow-hidden border-4 border-slate-700 bg-slate-950 shadow-2xl shadow-emerald-900/40">
                  <div className="bg-white text-slate-900 p-3">
                    <div className="flex items-center justify-between mb-2">
                      <div>
                        <p className="text-[9px] font-black text-slate-900">AGRONFC TERMINAL</p>
                        <p className="text-[8px] text-slate-500">Escanear NFC</p>
                      </div>
                      <div className="flex items-center gap-1 px-1.5 py-0.5 bg-slate-100 rounded-full">
                        <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
                        <span className="text-[8px] text-slate-500">001</span>
                      </div>
                    </div>
                    <div className="bg-emerald-500 rounded px-2 py-1 text-center mb-2">
                      <p className="text-[8px] font-bold text-white">● BUFFER SQLITE ACTIVO</p>
                    </div>
                    <div className="flex items-center justify-between text-[8px] text-slate-600 mb-2">
                      <span>Fondó Sechura · 001</span>
                      <span>Turno Mañana</span>
                    </div>
                    {/* NFC button */}
                    <div className="bg-slate-900 rounded-xl p-3 text-center mb-2">
                      <div className="w-16 h-16 bg-emerald-500 rounded-2xl mx-auto flex items-center justify-center mb-1.5 shadow-lg shadow-emerald-500/30">
                        <Scan className="w-8 h-8 text-white" />
                      </div>
                      <p className="text-[9px] font-bold text-white">ACTIVAR ESCÁNER</p>
                      <p className="text-[7px] text-slate-400">AL DORSO DEL EQUIPO</p>
                    </div>
                    {/* Pill types */}
                    <div className="grid grid-cols-3 gap-1 mb-2">
                      <div className="bg-emerald-50 border border-emerald-300 rounded-lg p-1 text-center">
                        <p className="text-[7px] font-bold text-emerald-700">Jaba</p>
                        <p className="text-[6px] text-slate-500">18.0 kg</p>
                      </div>
                      <div className="bg-slate-50 rounded-lg p-1 text-center">
                        <p className="text-[7px] text-slate-500">Clamshell</p>
                        <p className="text-[6px] text-slate-400">4.5 kg</p>
                      </div>
                      <div className="bg-slate-50 rounded-lg p-1 text-center">
                        <p className="text-[7px] text-slate-500">Granel</p>
                        <p className="text-[6px] text-slate-400">320 kg</p>
                      </div>
                    </div>
                    {/* Stats */}
                    <div className="grid grid-cols-3 gap-1">
                      {[['284', 'JABAS'], ['12', 'JORNALEROS'], ['23/h', 'RITMO']].map(([v, l]) => (
                        <div key={l} className="text-center">
                          <p className="text-sm font-black text-slate-900">{v}</p>
                          <p className="text-[6px] text-slate-400">{l}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Segunda fila del bento */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">

            {/* Fundos y Lotes */}
            <div className="bg-slate-900 rounded-3xl p-6 border border-white/5 hover:border-blue-500/30 transition-colors group">
              <div className="h-10 w-10 bg-blue-500/10 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                <Globe className="h-5 w-5 text-blue-400" />
              </div>
              <h3 className="text-lg font-black mb-2">Fundos &amp; Lotes</h3>
              <p className="text-slate-400 text-sm mb-4">Organiza tu campo por sectores y lotes de cultivo. Gestiona hectáreas y activa zonas para la cosecha.</p>
              {/* mini mockup */}
              <div className="bg-slate-950 rounded-xl p-3 border border-white/5">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-bold text-white">Fundó Sechura</span>
                  <span className="text-[9px] text-slate-500">2 lotes</span>
                </div>
                {[['001', '24 hectáreas'], ['002', '30 hectáreas']].map(([n, h]) => (
                  <div key={n} className="flex items-center justify-between py-1.5 border-b border-white/5 last:border-0">
                    <span className="text-[10px] font-bold text-slate-300">{n}</span>
                    <span className="text-[9px] text-slate-500">{h}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Registro NFC */}
            <div className="bg-slate-900 rounded-3xl p-6 border border-white/5 hover:border-emerald-500/30 transition-colors group">
              <div className="h-10 w-10 bg-emerald-500/10 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                <Scan className="h-5 w-5 text-emerald-400" />
              </div>
              <h3 className="text-lg font-black mb-2">Enrolamiento NFC</h3>
              <p className="text-slate-400 text-sm mb-4">Vincula la pulsera física de cada jornalero a su DNI. Desde el panel web o la app con un solo toque.</p>
              {/* mini form mockup */}
              <div className="bg-slate-950 rounded-xl p-3 border border-white/5 space-y-2">
                <div className="bg-slate-800 rounded-lg px-3 py-2 flex items-center justify-between">
                  <span className="text-[9px] text-emerald-400 font-mono">04:A1:B2:C3:D4:E5:F6</span>
                  <span className="text-[8px] bg-emerald-500/20 text-emerald-400 px-1.5 py-0.5 rounded font-bold">NFC ✓</span>
                </div>
                {['47895123', 'Juan Carlos Pérez'].map(v => (
                  <div key={v} className="bg-slate-900 border border-white/5 rounded-lg px-3 py-2">
                    <span className="text-[9px] text-slate-400">{v}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Offline + Sync */}
            <div className="bg-slate-900 rounded-3xl p-6 border border-white/5 hover:border-purple-500/30 transition-colors group">
              <div className="h-10 w-10 bg-purple-500/10 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                <CloudUpload className="h-5 w-5 text-purple-400" />
              </div>
              <h3 className="text-lg font-black mb-2">Offline · Auto-Sync</h3>
              <p className="text-slate-400 text-sm mb-4">Sin internet en el campo, ningún problema. Cada registro se guarda localmente y se sube automáticamente al recuperar señal.</p>
              <div className="space-y-2">
                {[
                  { icon: <WifiOff className="h-3.5 w-3.5 text-amber-400" />, text: 'Sin señal → guarda en SQLite', color: 'border-amber-500/20 bg-amber-500/5' },
                  { icon: <Wifi className="h-3.5 w-3.5 text-emerald-400" />, text: 'Con señal → sincroniza todo', color: 'border-emerald-500/20 bg-emerald-500/5' },
                ].map(({ icon, text, color }) => (
                  <div key={text} className={`flex items-center gap-2 px-3 py-2 rounded-xl border ${color}`}>
                    {icon}
                    <span className="text-[10px] font-medium text-slate-300">{text}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ══════════ HOW IT WORKS ══════════ */}
      <section className="py-24 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div
          ref={steps.ref}
          className={`transition-all duration-1000 delay-150 ${steps.visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}
        >
          <div className="text-center mb-16">
            <p className="text-xs font-bold uppercase tracking-widest text-emerald-400 mb-3">Flujo completo</p>
            <h2 className="text-4xl font-black mb-3">En 3 pasos, digitaliza tu cosecha</h2>
            <p className="text-slate-400 max-w-xl mx-auto">Del registro de empresa a la jaba cosechada en el campo, todo en minutos.</p>
          </div>

          <div className="relative grid md:grid-cols-3 gap-6">
            {/* Connecting line */}
            <div className="hidden md:block absolute top-10 left-[20%] right-[20%] h-px bg-gradient-to-r from-transparent via-emerald-500/40 to-transparent" />

            {[
              { num: '01', icon: <ShieldCheck className="h-7 w-7 text-emerald-400" />, title: 'Registra tu Empresa', desc: 'Crea tu cuenta SaaS en segundos. Configura tus fundos, lotes y cuadrillas desde el panel de administrador.', color: 'from-emerald-500/20' },
              { num: '02', icon: <Users className="h-7 w-7 text-blue-400" />, title: 'Enrola Jornaleros', desc: 'Escanea la pulsera NFC física de cada trabajador y vincúlala a su DNI. El sistema guarda el UID único del chip.', color: 'from-blue-500/20' },
              { num: '03', icon: <Smartphone className="h-7 w-7 text-purple-400" />, title: 'Cosecha con NFC', desc: 'El capataz acerca el celular a la pulsera del jornalero y la jaba queda registrada. Sin papel, sin errores.', color: 'from-purple-500/20' },
            ].map(({ num, icon, title, desc, color }) => (
              <div key={num} className={`relative bg-gradient-to-b ${color} to-transparent rounded-3xl p-8 border border-white/5`}>
                <div className="absolute -top-4 left-8 h-8 w-8 bg-slate-800 border border-white/10 rounded-full flex items-center justify-center text-xs font-black text-slate-400">{num}</div>
                <div className="h-14 w-14 bg-slate-800 rounded-2xl flex items-center justify-center mb-5 border border-white/5">
                  {icon}
                </div>
                <h3 className="text-lg font-black mb-2">{title}</h3>
                <p className="text-slate-400 text-sm leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ══════════ FEATURE HIGHLIGHTS ══════════ */}
      <section ref={showcase.ref} className={`py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto transition-all duration-1000 delay-200 ${showcase.visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}>
        <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 rounded-3xl border border-white/5 p-10 grid md:grid-cols-2 gap-10 items-center">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-emerald-400 mb-3">Tecnología SaaS</p>
            <h2 className="text-4xl font-black mb-6 leading-tight">Multi-empresa, privacidad total, siempre disponible.</h2>
            <div className="space-y-4">
              {[
                { icon: <Lock className="h-5 w-5 text-emerald-400" />, title: 'Aislamiento completo', desc: 'Cada empresa tiene su propio espacio de datos. Tus jornaleros, fundos y registros son 100% privados.' },
                { icon: <Zap className="h-5 w-5 text-blue-400" />, title: 'Respuesta instantánea', desc: 'Backend Express + Supabase PostgreSQL. Tus datos siempre accesibles con latencia mínima.' },
                { icon: <CheckCircle className="h-5 w-5 text-purple-400" />, title: 'Anti-doble marcado', desc: 'El sistema detecta si un jornalero ya fue registrado y bloquea el escaneo duplicado automáticamente.' },
              ].map(({ icon, title, desc }) => (
                <div key={title} className="flex gap-4">
                  <div className="flex-shrink-0 h-10 w-10 bg-white/5 rounded-xl flex items-center justify-center border border-white/5">{icon}</div>
                  <div>
                    <p className="font-bold text-white">{title}</p>
                    <p className="text-slate-400 text-sm">{desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Tech stack pills */}
          <div className="grid grid-cols-2 gap-3">
            {[
              { name: 'React + TypeScript', cat: 'Frontend', color: 'text-blue-400 bg-blue-500/10 border-blue-500/20' },
              { name: 'Node.js + Express', cat: 'Backend', color: 'text-green-400 bg-green-500/10 border-green-500/20' },
              { name: 'Supabase PostgreSQL', cat: 'Base de Datos', color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20' },
              { name: 'Prisma ORM', cat: 'Data Layer', color: 'text-purple-400 bg-purple-500/10 border-purple-500/20' },
              { name: 'Capacitor + NFC', cat: 'App Móvil', color: 'text-amber-400 bg-amber-500/10 border-amber-500/20' },
              { name: 'Vercel + Render', cat: 'Despliegue', color: 'text-pink-400 bg-pink-500/10 border-pink-500/20' },
            ].map(({ name, cat, color }) => (
              <div key={name} className={`border rounded-2xl px-4 py-3.5 ${color}`}>
                <p className="text-xs opacity-60 font-semibold">{cat}</p>
                <p className="text-sm font-black mt-0.5">{name}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ══════════ CTA ══════════ */}
      <section className="py-24 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
        <div className="absolute inset-0 -z-10">
          <div className="absolute inset-0 bg-gradient-to-b from-emerald-500/5 to-transparent" />
        </div>
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="text-5xl font-black mb-6">¿Listo para digitalizar tu cosecha?</h2>
          <p className="text-slate-400 text-lg mb-10">Comienza gratis hoy. Sin tarjeta de crédito. Sin configuraciones complejas.</p>
          <Link to="/register" className="inline-flex items-center gap-3 px-10 py-5 text-lg font-black text-black bg-emerald-400 rounded-2xl hover:bg-emerald-300 transition-all shadow-2xl shadow-emerald-500/30 hover:scale-105 group">
            Crear cuenta gratis
            <ChevronRight className="h-6 w-6 group-hover:translate-x-1 transition-transform" />
          </Link>
          <p className="mt-6 text-sm text-slate-600">O entra con las credenciales demo → <Link to="/login" className="text-emerald-400 hover:underline font-semibold">admin@agro.com</Link></p>
        </div>
      </section>

      {/* ══════════ FOOTER ══════════ */}
      <footer className="border-t border-white/5 py-10 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="h-7 w-7 bg-gradient-to-br from-emerald-400 to-emerald-600 rounded-lg flex items-center justify-center">
              <Leaf className="h-4 w-4 text-white" />
            </div>
            <span className="font-black text-white">Agro<span className="text-emerald-400">Monitor</span></span>
          </div>
          <p className="text-slate-600 text-sm">© {new Date().getFullYear()} AgroMonitor · Sistema de Trazabilidad Agrícola</p>
          <div className="flex gap-6 text-sm text-slate-500">
            <Link to="/login" className="hover:text-white transition-colors">Ingresar</Link>
            <Link to="/register" className="hover:text-white transition-colors">Registrarse</Link>
          </div>
        </div>
      </footer>
    </div>
  );
};
