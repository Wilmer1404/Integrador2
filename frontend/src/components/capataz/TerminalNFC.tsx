import { useState, useEffect, useCallback, useRef } from 'react';
import localforage from 'localforage';
import { useAuth } from '../../context/AuthContext';
import {
  Wifi, WifiOff, RefreshCw, MapPin, Users, User, CheckCircle,
  AlertCircle, ChevronDown, Scan, Database, CloudUpload,
  LogOut, BarChart2, Shield, Radio, Layers,
} from 'lucide-react';
import { Capacitor } from '@capacitor/core';
import { CapacitorNfc } from '@capgo/capacitor-nfc';

// ── Types ──────────────────────────────────────────────────────────────────────
interface Jornalero { id: string; nombres: string; apellidos: string; nfcUid: string; cuadrillaId: string | null; }
interface Lote { id: string; nombre: string; fundoNombre: string; }
interface Cuadrilla { id: string; nombre: string; }
interface MarcacionLocal {
  id: string; nfcUid: string; jornaleroId: string | null; jornaleroNombre: string;
  loteId: string; cuadrillaId: string; cantidadJabas: number;
  fechaHoraLectura: string; syncStatus: 'PENDIENTE' | 'SINCRONIZADO';
}
interface UltimaLectura { jornalero: Jornalero; jabas: number; hora: string; uid: string; }

// ── Offline store ──────────────────────────────────────────────────────────────
const store = localforage.createInstance({ name: 'agronfc', storeName: 'capataz_terminal' });
const rawUrl = (import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api').trim().replace(/\/+$/, '');
const API_URL = rawUrl.endsWith('/api') ? rawUrl : `${rawUrl}/api`;

// Tipo de contenedor seleccionado
type TipoContenedor = 'jaba' | 'clamshell' | 'granel';
const CONTENEDORES: Record<TipoContenedor, { label: string; peso: string }> = {
  jaba:      { label: 'Jaba Estándar', peso: '18.0 kg' },
  clamshell: { label: 'Clamshell Exp', peso: '4.5 kg' },
  granel:    { label: 'Granel Bin',    peso: '320 kg' },
};

export default function TerminalNFC() {
  const { usuario, token, logout } = useAuth();

  const [jornaleros, setJornaleros] = useState<Jornalero[]>([]);
  const [lotes, setLotes]           = useState<Lote[]>([]);
  const [cuadrillas, setCuadrillas] = useState<Cuadrilla[]>([]);
  const [catalogLoaded, setCatalogLoaded] = useState(false);

  const [selectedFundoNombre, setSelectedFundoNombre] = useState<string>('');
  const [selectedLote, setSelectedLote]         = useState<Lote | null>(null);
  const [selectedCuadrilla, setSelectedCuadrilla] = useState<Cuadrilla | null>(null);
  const [sessionStarted, setSessionStarted]     = useState(false);

  const [isScanning, setIsScanning]             = useState(false);
  const [multiplicador, setMultiplicador]       = useState<1 | 2 | 5>(1);
  const [tipoContenedor, setTipoContenedor]     = useState<TipoContenedor>('jaba');
  const [ultimaLectura, setUltimaLectura]       = useState<UltimaLectura | null>(null);
  const [scanStatus, setScanStatus]             = useState<'idle' | 'success' | 'error' | 'notfound'>('idle');
  const scanCooldown = useRef(false);

  const [marcaciones, setMarcaciones] = useState<MarcacionLocal[]>([]);
  const [isSyncing, setIsSyncing]     = useState(false);
  const [isOnline, setIsOnline]       = useState(navigator.onLine);

  const totalJabas        = marcaciones.reduce((s, m) => s + m.cantidadJabas, 0);
  const jornalerosActivos = new Set(marcaciones.map(m => m.jornaleroId)).size;
  const pendientes        = marcaciones.filter(m => m.syncStatus === 'PENDIENTE').length;
  const pesoTotal         = totalJabas * (tipoContenedor === 'jaba' ? 18 : tipoContenedor === 'clamshell' ? 4.5 : 320);

  // Online/offline
  useEffect(() => {
    const on  = () => setIsOnline(true);
    const off = () => setIsOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off); };
  }, []);

  // Load queue
  useEffect(() => { (async () => setMarcaciones((await store.getItem<MarcacionLocal[]>('cola')) ?? []))(); }, []);

  // Download catalogue
  const downloadCatalogue = useCallback(async () => {
    const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };
    try {
      const [jRes, fRes, cRes] = await Promise.all([
        fetch(`${API_URL}/jornaleros`, { headers }),
        fetch(`${API_URL}/fundos`,     { headers }),
        fetch(`${API_URL}/cuadrillas`, { headers }),
      ]);
      if (!jRes.ok || !fRes.ok || !cRes.ok) throw new Error();
      const [jData, fData, cData] = await Promise.all([jRes.json(), fRes.json(), cRes.json()]);
      const j: Jornalero[] = jData.data ?? jData;
      const fundos = fData.data ?? fData;
      
      const flatLotes: Lote[] = [];
      fundos.forEach((f: any) => {
        f.lotes?.forEach((l: any) => {
          flatLotes.push({ id: l.id, nombre: l.nombre, fundoNombre: f.nombre });
        });
      });

      const c: Cuadrilla[] = cData.data ?? cData;
      setJornaleros(j); setLotes(flatLotes); setCuadrillas(c);
      await store.setItem('catalogo_jornaleros', j);
      await store.setItem('catalogo_lotes', flatLotes);
      await store.setItem('catalogo_cuadrillas', c);
      setCatalogLoaded(true);
    } catch {
      const j = (await store.getItem<Jornalero[]>('catalogo_jornaleros')) ?? [];
      const l = (await store.getItem<Lote[]>('catalogo_lotes')) ?? [];
      const c = (await store.getItem<Cuadrilla[]>('catalogo_cuadrillas')) ?? [];
      setJornaleros(j); setLotes(l); setCuadrillas(c);
      setCatalogLoaded(j.length > 0);
    }
  }, [token]);

  useEffect(() => { downloadCatalogue(); }, [downloadCatalogue]);

  // NFC read
  const handleNfcRead = useCallback(async (uid: string) => {
    if (scanCooldown.current || !selectedLote || !selectedCuadrilla) return;
    scanCooldown.current = true;
    const jornalero = jornaleros.find(j => j.nfcUid.toUpperCase() === uid.toUpperCase());
    const timestamp = new Date().toISOString();
    const nuevaMarcacion: MarcacionLocal = {
      id: crypto.randomUUID(), nfcUid: uid,
      jornaleroId: jornalero?.id ?? null,
      jornaleroNombre: jornalero ? `${jornalero.nombres} ${jornalero.apellidos}` : `UID: ${uid}`,
      loteId: selectedLote.id, cuadrillaId: selectedCuadrilla.id,
      cantidadJabas: multiplicador, fechaHoraLectura: timestamp, syncStatus: 'PENDIENTE',
    };
    const nuevaLista = [...marcaciones, nuevaMarcacion];
    setMarcaciones(nuevaLista);
    await store.setItem('cola', nuevaLista);
    if (jornalero) {
      setUltimaLectura({ jornalero, jabas: multiplicador, hora: new Date(timestamp).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true }), uid });
      setScanStatus('success');
      if (navigator.vibrate) navigator.vibrate(200);
    } else {
      setScanStatus('notfound');
      if (navigator.vibrate) navigator.vibrate([100, 50, 100]);
    }
    setTimeout(() => { setScanStatus('idle'); scanCooldown.current = false; }, 3000);
  }, [jornaleros, marcaciones, multiplicador, selectedCuadrilla, selectedLote]);

  const startNfc = useCallback(async () => {
    setIsScanning(true);
    if (Capacitor.isNativePlatform()) {
      try {
        await CapacitorNfc.startScanning({ invalidateAfterFirstRead: false });
        CapacitorNfc.addListener('tagDiscovered', (event: any) => {
          const uidBytes = event.tag?.id;
          if (uidBytes) {
            const hex = uidBytes.map((b: number) => {
              const unsigned = b < 0 ? b + 256 : b;
              return unsigned.toString(16).padStart(2, '0').toUpperCase();
            }).join(':');
            handleNfcRead(hex);
          }
        });
      } catch (err) {
        console.error('Error CapacitorNFC:', err);
      }
    } else if ('NDEFReader' in window) {
      try {
        const ndef = new (window as any).NDEFReader();
        await ndef.scan();
        ndef.onreading      = (e: any) => handleNfcRead(e.serialNumber);
        ndef.onreadingerror = () => { setScanStatus('error'); if (navigator.vibrate) navigator.vibrate([100,50,100]); };
      } catch { console.log('WebNFC no disponible'); }
    }
  }, [handleNfcRead]);

  // Detener escaneo al apagar el switch
  useEffect(() => {
    if (!isScanning && Capacitor.isNativePlatform()) {
      CapacitorNfc.stopScanning().catch(console.error);
    }
  }, [isScanning]);

  const simulateScan = useCallback(() => {
    if (!jornaleros.length) return;
    handleNfcRead(jornaleros[Math.floor(Math.random() * jornaleros.length)]?.nfcUid ?? '00:00:00:00');
  }, [jornaleros, handleNfcRead]);

  const syncPendientes = useCallback(async () => {
    const pending = marcaciones.filter(m => m.syncStatus === 'PENDIENTE');
    if (!pending.length || isSyncing) return;
    setIsSyncing(true);
    try {
      const res = await fetch(`${API_URL}/cosecha/sync`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ registros: pending }),
      });
      if (!res.ok) throw new Error();
      const updated = marcaciones.map(m => m.syncStatus === 'PENDIENTE' ? { ...m, syncStatus: 'SINCRONIZADO' as const } : m);
      setMarcaciones(updated);
      await store.setItem('cola', updated);
    } catch { alert('Error de conexión. Los datos siguen guardados localmente.'); }
    finally { setIsSyncing(false); }
  }, [marcaciones, isSyncing, token]);

  const clearLocalCache = async () => {
    if (!window.confirm('¿Eliminar todas las marcaciones locales almacenadas en tu celular? Esto no se puede deshacer.')) return;
    await store.removeItem('cola');
    setMarcaciones([]);
  };

  // Acumulado por jornalero (para mostrar en la confirmación)
  const getAcumuladoJornalero = (jornaleroId: string | null) => {
    if (!jornaleroId) return 0;
    return marcaciones.filter(m => m.jornaleroId === jornaleroId).reduce((s, m) => s + m.cantidadJabas, 0);
  };

  // ══════════════════════════════════════════════════════════════════════════
  // SESSION SETUP SCREEN
  // ══════════════════════════════════════════════════════════════════════════
  if (!sessionStarted) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-start justify-center">
        <div className="w-full max-w-md min-h-screen bg-white flex flex-col shadow-xl">
          {/* Header */}
          <div className="bg-white px-4 py-3 border-b border-gray-200 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 bg-emerald-500 rounded-xl flex items-center justify-center">
                <Scan size={18} className="text-white" />
              </div>
              <div>
                <p className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider">AgroNFC Terminal</p>
                <p className="text-sm font-bold text-gray-900">Iniciar Sesión de Campo</p>
              </div>
            </div>
            <button onClick={logout} className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-gray-400 hover:text-red-500 hover:bg-red-50 transition-all">
              <LogOut size={15} />
            </button>
          </div>
          <div className="flex-1 p-4 flex flex-col gap-4">
            {/* Capataz info */}
            <div className="bg-gray-50 rounded-2xl p-4 border border-gray-100">
              <p className="text-xs text-gray-400 mb-1 font-medium">Capataz asignado</p>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-emerald-100 rounded-xl flex items-center justify-center">
                  <User size={20} className="text-emerald-600" />
                </div>
                <div>
                  <p className="font-bold text-gray-900">{usuario?.nombre} {usuario?.apellidos}</p>
                  <span className="text-[10px] bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full font-semibold uppercase">Supervisor</span>
                </div>
              </div>
            </div>
            {/* Fundo selector */}
            <div className="bg-gray-50 rounded-2xl p-4 border border-gray-100">
              <div className="flex items-center gap-2 mb-3">
                <MapPin size={15} className="text-emerald-500" />
                <p className="text-sm font-semibold text-gray-700">Seleccionar Fundo</p>
              </div>
              <div className="relative">
                <select className="w-full bg-white text-gray-800 rounded-xl px-4 py-3 pr-10 appearance-none border border-gray-200 focus:outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100 transition-all text-sm"
                  value={selectedFundoNombre} onChange={e => { setSelectedFundoNombre(e.target.value); setSelectedLote(null); }}>
                  <option value="">-- Elige un fundo --</option>
                  {Array.from(new Set(lotes.map(l => l.fundoNombre))).map(f => <option key={f} value={f}>{f}</option>)}
                </select>
                <ChevronDown size={15} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
              </div>
            </div>
            
            {/* Lote selector (depende del fundo) */}
            <div className="bg-gray-50 rounded-2xl p-4 border border-gray-100 mt-3">
              <div className="flex items-center gap-2 mb-3">
                <Layers size={15} className="text-emerald-500" />
                <p className="text-sm font-semibold text-gray-700">Seleccionar Lote</p>
              </div>
              <div className="relative">
                <select 
                  disabled={!selectedFundoNombre}
                  className="w-full bg-white text-gray-800 rounded-xl px-4 py-3 pr-10 appearance-none border border-gray-200 focus:outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100 transition-all text-sm disabled:opacity-50 disabled:bg-gray-200"
                  value={selectedLote?.id ?? ''} onChange={e => setSelectedLote(lotes.find(s => s.id === e.target.value) ?? null)}>
                  <option value="">-- Elige un lote --</option>
                  {lotes.filter(l => l.fundoNombre === selectedFundoNombre).map(s => <option key={s.id} value={s.id}>{s.nombre}</option>)}
                </select>
                <ChevronDown size={15} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
              </div>
            </div>
            {/* Cuadrilla selector */}
            <div className="bg-gray-50 rounded-2xl p-4 border border-gray-100">
              <div className="flex items-center gap-2 mb-3">
                <Users size={15} className="text-emerald-500" />
                <p className="text-sm font-semibold text-gray-700">Seleccionar Cuadrilla</p>
              </div>
              <div className="relative">
                <select className="w-full bg-white text-gray-800 rounded-xl px-4 py-3 pr-10 appearance-none border border-gray-200 focus:outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100 transition-all text-sm"
                  value={selectedCuadrilla?.id ?? ''} onChange={e => setSelectedCuadrilla(cuadrillas.find(c => c.id === e.target.value) ?? null)}>
                  <option value="">-- Elige una cuadrilla --</option>
                  {cuadrillas.map(c => <option key={c.id} value={c.id}>{c.nombre}</option>)}
                </select>
                <ChevronDown size={15} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
              </div>
            </div>
            {/* Catalogue status */}
            <div className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium ${catalogLoaded ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-amber-50 text-amber-700 border border-amber-200'}`}>
              <Database size={14} />
              <span>{catalogLoaded ? `Catálogo listo: ${jornaleros.length} jornaleros` : 'Cargando catálogo...'}</span>
            </div>
            <button disabled={!selectedLote || !selectedCuadrilla} onClick={() => setSessionStarted(true)}
              className="mt-auto w-full py-4 bg-emerald-500 hover:bg-emerald-600 disabled:bg-gray-200 disabled:text-gray-400 text-white font-bold rounded-2xl text-base transition-all active:scale-[0.98] shadow-lg shadow-emerald-500/20 disabled:shadow-none">
              Iniciar Sesión de Cosecha
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ══════════════════════════════════════════════════════════════════════════
  // MAIN TERMINAL – RESPONSIVE: mobile=full, desktop=two columns
  // ══════════════════════════════════════════════════════════════════════════
  return (
    <div className="min-h-screen h-screen bg-gray-100 flex flex-col select-none overflow-hidden">

      {/* ── HEADER ─────────────────────────────────────────────────────── */}
      <div className="bg-white border-b border-gray-200 px-4 py-2.5 flex items-center justify-between flex-shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-emerald-500 rounded-lg flex items-center justify-center">
            <Scan size={16} className="text-white" />
          </div>
          <div>
            <p className="text-[10px] text-gray-400 uppercase font-semibold tracking-wider">AgroNFC Terminal</p>
            <p className="text-sm font-bold text-gray-900">Escanear NFC</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {selectedLote && (
            <div className="flex items-center gap-1 text-sm bg-gray-100 text-gray-600 px-3 py-2 rounded-full">
              <MapPin size={14} className="text-emerald-500" />
              <span className="font-medium max-w-[100px] truncate">{selectedLote.nombre.split(' - ')[0]}</span>
            </div>
          )}
          <div className={`flex items-center gap-1 text-[10px] font-bold px-2.5 py-2 rounded-full ${isOnline ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-500'}`}>
            {isOnline ? <Wifi size={16} /> : <WifiOff size={16} />}
          </div>
          <button onClick={logout} className="w-9 h-9 rounded-full bg-gray-100 flex items-center justify-center text-gray-400 hover:text-red-500 transition-colors">
            <LogOut size={18} />
          </button>
        </div>
      </div>

      {/* ── BODY ───────────────────────────────────────────────────────── */}
      <div className="flex-1 flex overflow-hidden">

        {/* ════ LEFT COLUMN: NFC Terminal (full on mobile, fixed on desktop) ═══ */}
        <div className="flex flex-col w-full lg:w-[420px] lg:flex-shrink-0 lg:border-r lg:border-gray-200 lg:bg-white overflow-y-auto">

          {/* Buffer SQLite banner */}
          <div className="bg-emerald-500 text-white px-4 py-1.5 flex items-center justify-between text-xs font-medium flex-shrink-0">
            <div className="flex items-center gap-1.5">
              <div className="w-1.5 h-1.5 bg-white rounded-full animate-pulse" />
              <span>BUFFER SQLITE ACTIVO</span>
            </div>
            {pendientes > 0 && (
              <span className="bg-white/20 px-2 py-0.5 rounded-full text-[10px] font-bold">{pendientes} pendientes</span>
            )}
          </div>

          {/* Offline mode alert */}
          {pendientes > 0 && (
            <div className="mx-4 mt-3 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2 flex items-center justify-between flex-shrink-0">
              <div>
                <p className="text-xs font-bold text-emerald-700">MODO OFFLINE BUFFER</p>
                <p className="text-[10px] text-emerald-600">{pendientes} registros pendientes en SQLite</p>
              </div>
              <div className="flex gap-2">
                <button onClick={clearLocalCache} 
                  className="text-xs bg-white border border-red-200 hover:bg-red-50 text-red-600 px-2 py-2 rounded-lg font-bold transition-all">
                  LIMPIAR
                </button>
                <button onClick={syncPendientes} disabled={isSyncing || !isOnline}
                  className="flex items-center gap-1.5 text-xs bg-white border border-emerald-300 hover:bg-emerald-50 disabled:opacity-50 text-emerald-700 px-3 py-2 rounded-lg font-bold transition-all">
                  <RefreshCw size={12} className={isSyncing ? 'animate-spin' : ''} />
                  FORZAR SINCRO
                </button>
              </div>
            </div>
          )}

          {/* Lote & Cuadrilla info */}
          <div className="mx-4 mt-3 flex-shrink-0">
            <div className="flex items-center gap-2 text-xs text-gray-500 mb-1">
              <MapPin size={11} className="text-emerald-500" />
              <span className="font-medium">{selectedLote?.fundoNombre} - {selectedLote?.nombre}</span>
              <span className="ml-auto text-gray-400">Turno Mañana</span>
            </div>
            <div className="flex items-center gap-3 mt-2">
              <div className="w-10 h-10 bg-gray-800 rounded-xl flex items-center justify-center text-white font-black text-sm">
                {selectedCuadrilla?.nombre?.charAt(selectedCuadrilla.nombre.indexOf(' ') + 1) || 'H'}
              </div>
              <div className="flex-1">
                <p className="font-bold text-gray-900 text-sm">{selectedCuadrilla?.nombre}</p>
                <p className="text-[10px] text-gray-500">Capataz: {usuario?.nombre} {usuario?.apellidos}</p>
              </div>
              <span className="text-[10px] bg-emerald-100 text-emerald-700 px-2 py-1 rounded-full font-bold uppercase flex items-center gap-1">
                <Shield size={9} /> Supervisor
              </span>
            </div>
            <button onClick={() => setSessionStarted(false)} className="text-[10px] text-gray-400 hover:text-emerald-600 underline mt-1 transition-colors">
              Cambiar sesión
            </button>
          </div>

          {/* ─── NFC SCAN AREA ──────────────────────────────────────────── */}
          <div className="mx-4 mt-4 bg-gradient-to-b from-gray-800 to-gray-900 rounded-2xl p-5 flex flex-col items-center flex-shrink-0">
            {/* Hardware status */}
            <div className="flex items-center justify-between w-full mb-4 text-[10px]">
              <span className="text-emerald-400 font-medium flex items-center gap-1">
                <Radio size={10} /> ANTENA NFC HARDWARE LISTA
              </span>
              <span className="text-gray-500">Freq: 13.56 MHz</span>
            </div>

            {/* Big scan button */}
            <button
              onClick={isScanning ? simulateScan : startNfc}
              className={`relative w-44 h-44 rounded-[2rem] flex flex-col items-center justify-center gap-3 transition-all duration-300 active:scale-95 ${
                scanStatus === 'success'
                  ? 'bg-emerald-400 shadow-xl shadow-emerald-500/40'
                  : scanStatus === 'error' || scanStatus === 'notfound'
                  ? 'bg-red-500 shadow-xl shadow-red-500/40'
                  : 'bg-emerald-600 hover:bg-emerald-500 shadow-xl shadow-emerald-600/30'
              }`}
            >
              {scanStatus === 'success' ? (
                <CheckCircle size={52} className="text-white" />
              ) : scanStatus === 'error' || scanStatus === 'notfound' ? (
                <AlertCircle size={52} className="text-white" />
              ) : (
                <>
                  {isScanning && (
                    <>
                      <div className="absolute inset-0 rounded-[2rem] border-2 border-white/20 animate-ping" />
                      <div className="absolute inset-3 rounded-[1.5rem] border border-white/10 animate-pulse" />
                    </>
                  )}
                  <Radio size={48} className="text-white" />
                </>
              )}
              <div className="text-center">
                <p className="text-white font-bold text-sm">
                  {scanStatus === 'success' ? '¡ESCANEO EXITOSO!' :
                   scanStatus === 'notfound' ? 'UID NO REGISTRADO' :
                   scanStatus === 'error' ? 'ERROR DE LECTURA' :
                   isScanning ? 'ACERCA CHIP NFC' : 'ACTIVAR ESCÁNER'}
                </p>
                {!isScanning && scanStatus === 'idle' && (
                  <p className="text-emerald-200 text-[10px] mt-0.5">AL DORSO DEL EQUIPO</p>
                )}
              </div>
            </button>

            {/* Anti-double + sensor status */}
            <div className="flex items-center justify-between w-full mt-4 text-[10px] text-gray-400">
              <span className="flex items-center gap-1">
                <Shield size={10} /> Seguridad Anti-Doble Marcado
              </span>
              <span className="flex items-center gap-1">
                <div className={`w-1.5 h-1.5 rounded-full ${isScanning ? 'bg-emerald-400 animate-pulse' : 'bg-gray-600'}`} />
                {isScanning ? 'Sensor activo' : 'Sensor en espera'}
              </span>
            </div>
          </div>

          {/* ─── Container type pills ──────────────────────────────────── */}
          <div className="mx-4 mt-3 grid grid-cols-3 gap-2 flex-shrink-0">
            {(Object.entries(CONTENEDORES) as [TipoContenedor, typeof CONTENEDORES['jaba']][]).map(([key, { label, peso }]) => (
              <button key={key} onClick={() => setTipoContenedor(key)}
                className={`rounded-xl py-2.5 px-2 text-center border transition-all ${
                  tipoContenedor === key
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
                    : 'bg-gray-50 border-gray-200 text-gray-500 hover:border-gray-300'
                }`}>
                <p className="text-[11px] font-bold">{label}</p>
                <p className="text-[10px]">{peso}</p>
              </button>
            ))}
          </div>

          {/* ─── Multiplier row ────────────────────────────────────────── */}
          <div className="mx-4 mt-3 flex items-center gap-3 flex-shrink-0">
            <span className="text-xs font-bold text-gray-700 uppercase tracking-wide">Multiplicador:</span>
            <div className="flex gap-2 flex-1">
              {([1, 2, 5] as const).map(n => (
                <button key={n} onClick={() => setMultiplicador(n)}
                  className={`flex-1 py-2.5 rounded-xl font-bold text-lg transition-all active:scale-95 ${
                    multiplicador === n
                      ? 'bg-emerald-500 text-white shadow-md shadow-emerald-500/30'
                      : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                  }`}>
                  +{n}
                </button>
              ))}
            </div>
          </div>

          {/* ─── Last scan confirmation ─────────────────────────────────── */}
          {ultimaLectura && (
            <div className="mx-4 mt-4 flex-shrink-0">
              {/* Success badge */}
              <div className="flex items-center gap-2 mb-3">
                <CheckCircle size={16} className="text-emerald-500" />
                <span className="text-xs font-bold text-emerald-700">¡ESCANEO EXITOSO CONFIRMADO!</span>
                <span className="text-[10px] text-gray-400 ml-auto">{ultimaLectura.hora}</span>
              </div>
              <div className="bg-white rounded-2xl border border-gray-200 p-4 shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-gray-200 rounded-full flex items-center justify-center flex-shrink-0">
                    <User size={22} className="text-gray-500" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-bold text-gray-900 text-sm">{ultimaLectura.jornalero.nombres} {ultimaLectura.jornalero.apellidos}</p>
                      <span className="text-emerald-600 font-bold text-xs bg-emerald-50 px-2 py-0.5 rounded-full">+{ultimaLectura.jabas} Jaba{ultimaLectura.jabas > 1 ? 's' : ''}</span>
                    </div>
                    <p className="text-[10px] text-gray-400 font-mono mt-0.5">NFC UID: <span className="text-emerald-600">{ultimaLectura.uid}</span></p>
                    <p className="text-[10px] text-gray-400 mt-0.5">
                      {selectedCuadrilla?.nombre} &nbsp;·&nbsp; Acumulado: <span className="font-bold text-gray-700">{getAcumuladoJornalero(ultimaLectura.jornalero.id)} jabas</span>
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ─── Stats row ─────────────────────────────────────────────── */}
          <div className="mx-4 mt-4 grid grid-cols-3 gap-3 flex-shrink-0">
            <div className="bg-white rounded-xl border border-gray-200 p-3 text-center">
              <p className="text-lg font-black text-gray-900">{totalJabas}</p>
              <p className="text-[10px] text-gray-500 font-medium">TOTAL JABAS</p>
              <p className="text-[10px] text-gray-400">{pesoTotal.toLocaleString()} kg</p>
            </div>
            <div className="bg-white rounded-xl border border-gray-200 p-3 text-center">
              <p className="text-lg font-black text-blue-600">{jornalerosActivos}</p>
              <p className="text-[10px] text-gray-500 font-medium">JORNALEROS</p>
              <p className="text-[10px] text-emerald-500 font-medium">act.</p>
            </div>
            <div className="bg-white rounded-xl border border-gray-200 p-3 text-center">
              <p className="text-lg font-black text-purple-600">{totalJabas > 0 && jornalerosActivos > 0 ? Math.round(totalJabas / jornalerosActivos) : 0}<span className="text-sm text-gray-400">/h</span></p>
              <p className="text-[10px] text-gray-500 font-medium">RENDIMIENTO</p>
            </div>
          </div>

          {/* ─── Marcaciones list (mobile) ──────────────────────────────── */}
          <div className="mx-4 mt-4 mb-3 flex-shrink-0">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <Scan size={14} className="text-gray-600" />
                <span className="text-sm font-bold text-gray-900">Marcaciones en Campo</span>
              </div>
            </div>
            {marcaciones.length === 0 ? (
              <div className="bg-white rounded-xl border border-gray-200 p-6 text-center">
                <Scan size={28} className="text-gray-300 mx-auto mb-2" />
                <p className="text-sm text-gray-400">Sin marcaciones aún</p>
              </div>
            ) : (
              <div className="space-y-2">
                {[...marcaciones].reverse().slice(0, 5).map(m => (
                  <div key={m.id} className="bg-white rounded-xl border border-gray-200 px-3 py-2.5 flex items-center gap-3">
                    <div className="w-9 h-9 bg-gray-100 rounded-full flex items-center justify-center flex-shrink-0">
                      <User size={16} className="text-gray-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1">
                        <p className="text-sm font-semibold text-gray-900 truncate">{m.jornaleroNombre}</p>
                        <span className="text-emerald-600 text-xs font-bold whitespace-nowrap">+{m.cantidadJabas} Jaba ({m.cantidadJabas * 18}kg)</span>
                      </div>
                      <p className="text-[10px] text-gray-400 font-mono">{m.nfcUid} · {new Date(m.fechaHoraLectura).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit', hour12: true })}</p>
                    </div>
                    <span className={`text-[10px] px-2 py-1 rounded-full font-bold whitespace-nowrap ${
                      m.syncStatus === 'SINCRONIZADO'
                        ? 'bg-emerald-50 text-emerald-600'
                        : 'bg-amber-50 text-amber-600'
                    }`}>
                      {m.syncStatus === 'SINCRONIZADO' ? '✓ SINCRONIZADO' : '⏳ PENDIENTE'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* ─── Mobile sync button ────────────────────────────────────── */}
          <div className="px-4 pb-3 flex-shrink-0">
            <button onClick={syncPendientes} disabled={pendientes === 0 || isSyncing || !isOnline}
              className="w-full py-4 bg-emerald-500 hover:bg-emerald-600 disabled:bg-gray-200 disabled:text-gray-400 text-white font-bold rounded-2xl text-base transition-all active:scale-[0.98] shadow-lg shadow-emerald-500/20 disabled:shadow-none flex items-center justify-center gap-2">
              <CloudUpload size={20} />
              {isSyncing ? 'Sincronizando...' : `Sincronizar Lote Local (${pendientes} ${pendientes === 1 ? 'Caja' : 'Cajas'})`}
            </button>
          </div>

          {/* ─── Bottom nav (mobile only) ──────────────────────────────── */}
          <div className="bg-white border-t border-gray-200 grid grid-cols-4 py-2 pb-safe flex-shrink-0 lg:hidden">
            <button className="flex flex-col items-center gap-1 py-1 text-emerald-500" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
              <Scan size={20} />
              <span className="text-[10px] font-medium">Escanear NFC</span>
            </button>
            <button className="flex flex-col items-center gap-1 py-1 text-gray-400 hover:text-gray-600 active:text-emerald-500 transition-colors" onClick={() => window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' })}>
              <BarChart2 size={20} />
              <span className="text-[10px] font-medium">Registros</span>
            </button>
            <button className="flex flex-col items-center gap-1 py-1 text-gray-400 hover:text-gray-600 active:text-emerald-500 transition-colors" onClick={() => alert(`Cuadrilla Activa: ${selectedCuadrilla?.nombre}\nSupervisor: ${usuario?.nombre}`)}>
              <Users size={20} />
              <span className="text-[10px] font-medium">Cuadrilla</span>
            </button>
            <button className={`flex flex-col items-center gap-1 py-1 transition-colors ${pendientes > 0 ? 'text-blue-500' : 'text-gray-400 hover:text-gray-600'}`} onClick={syncPendientes} disabled={isSyncing || !isOnline || pendientes === 0}>
              <RefreshCw size={20} className={isSyncing ? 'animate-spin' : ''} />
              <span className="text-[10px] font-medium">Sincronizar</span>
            </button>
          </div>
        </div>

        {/* ════ RIGHT COLUMN: Desktop stats panel (hidden on mobile) ════ */}
        <div className="hidden lg:flex flex-1 flex-col p-6 gap-5 overflow-y-auto bg-gray-50">
          {/* KPI cards */}
          <div>
            <h2 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3">Sesión Actual</h2>
            <div className="grid grid-cols-3 gap-4">
              {[
                { label: 'Total Jabas', value: totalJabas, sub: `${pesoTotal.toLocaleString()} kg`, color: 'text-emerald-600', bg: 'bg-emerald-50 border-emerald-200' },
                { label: 'Jornaleros Activos', value: jornalerosActivos, sub: '100% asist.', color: 'text-blue-600', bg: 'bg-blue-50 border-blue-200' },
                { label: 'Pendientes Sync', value: pendientes, sub: pendientes > 0 ? 'En cola local' : 'Todo sincronizado', color: pendientes > 0 ? 'text-amber-600' : 'text-gray-400', bg: pendientes > 0 ? 'bg-amber-50 border-amber-200' : 'bg-white border-gray-200' },
              ].map(({ label, value, sub, color, bg }) => (
                <div key={label} className={`${bg} border rounded-2xl p-5`}>
                  <p className={`text-4xl font-black ${color}`}>{value}</p>
                  <p className="text-xs text-gray-500 font-semibold mt-1">{label}</p>
                  <p className="text-[10px] text-gray-400 mt-0.5">{sub}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Session info */}
          <div className="bg-white border border-gray-200 rounded-2xl p-5">
            <h2 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-4">Información de Sesión</h2>
            <div className="grid grid-cols-2 gap-x-8 gap-y-4 text-sm">
              {[
                { label: 'Capataz', value: `${usuario?.nombre} ${usuario?.apellidos}` },
                { label: 'Cuadrilla', value: selectedCuadrilla?.nombre ?? '—' },
                { label: 'Lote Activo', value: selectedLote ? `${selectedLote.fundoNombre} - ${selectedLote.nombre}` : '—' },
                { label: 'Jornaleros en catálogo', value: String(jornaleros.length) },
              ].map(({ label, value }) => (
                <div key={label}>
                  <p className="text-gray-400 text-xs mb-1 font-medium">{label}</p>
                  <p className="font-semibold text-gray-900">{value}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Desktop sync */}
          <button onClick={syncPendientes} disabled={pendientes === 0 || isSyncing || !isOnline}
            className="w-full py-4 bg-emerald-500 hover:bg-emerald-600 disabled:bg-gray-200 disabled:text-gray-400 text-white font-bold rounded-2xl text-base transition-all active:scale-[0.98] shadow-lg shadow-emerald-500/20 disabled:shadow-none flex items-center justify-center gap-2">
            <CloudUpload size={20} />
            {isSyncing ? 'Sincronizando...' : `Sincronizar Lote Local (${pendientes} ${pendientes === 1 ? 'Caja' : 'Cajas'})`}
          </button>

          {/* Marcaciones table */}
          <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden flex-1 min-h-0">
            <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-gray-900">Marcaciones en Campo</h2>
                <p className="text-xs text-gray-400 mt-0.5">Esta sesión – {marcaciones.length} registros</p>
              </div>
              <div className={`flex items-center gap-2 text-xs px-3 py-1.5 rounded-lg font-medium ${isScanning ? 'bg-emerald-50 text-emerald-600' : 'bg-gray-100 text-gray-400'}`}>
                <div className={`w-2 h-2 rounded-full ${isScanning ? 'bg-emerald-400 animate-pulse' : 'bg-gray-300'}`} />
                {isScanning ? 'Escáner activo' : 'Escáner inactivo'}
              </div>
            </div>
            {marcaciones.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <Scan size={40} className="text-gray-200 mb-3" />
                <p className="text-gray-400 font-medium">Sin marcaciones aún</p>
                <p className="text-gray-300 text-xs mt-1">Activa el escáner y acerca una pulsera NFC</p>
              </div>
            ) : (
              <div className="overflow-y-auto h-full">
                <div className="grid grid-cols-5 px-5 py-2 text-[10px] text-gray-400 uppercase tracking-wider font-bold border-b border-gray-100 sticky top-0 bg-white">
                  <span className="col-span-2">Jornalero</span>
                  <span>UID NFC</span>
                  <span className="text-center">Jabas</span>
                  <span className="text-right">Estado</span>
                </div>
                {[...marcaciones].reverse().map(m => (
                  <div key={m.id} className="grid grid-cols-5 items-center px-5 py-3 hover:bg-gray-50 transition-colors border-b border-gray-100/50">
                    <div className="col-span-2 flex items-center gap-3">
                      <div className="w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center flex-shrink-0">
                        <User size={14} className="text-gray-400" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-gray-900">{m.jornaleroNombre}</p>
                        <p className="text-[10px] text-gray-400">{new Date(m.fechaHoraLectura).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true })}</p>
                      </div>
                    </div>
                    <p className="text-xs font-mono text-gray-400 truncate">{m.nfcUid}</p>
                    <p className="text-center text-emerald-600 font-bold">+{m.cantidadJabas}</p>
                    <div className="flex justify-end">
                      <span className={`text-[10px] px-2 py-1 rounded-full font-bold ${m.syncStatus === 'SINCRONIZADO' ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'}`}>
                        {m.syncStatus === 'SINCRONIZADO' ? '✓ Sync' : '⏳ Pendiente'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
