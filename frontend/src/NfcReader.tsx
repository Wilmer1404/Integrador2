import { useState } from 'react';
import localforage from 'localforage';

// Declaración global para evitar errores de TypeScript con la Web NFC API
declare global {
  interface Window {
    NDEFReader: any;
  }
}

export default function NfcReader() {
  const [status, setStatus] = useState<string>('Listo para iniciar');
  const [isScanning, setIsScanning] = useState<boolean>(false);

  const startScan = async () => {
    if (!('NDEFReader' in window)) {
      setStatus('NFC no soportado. Usa Chrome en Android.');
      return;
    }

    try {
      const ndef = new window.NDEFReader();
      await ndef.scan();
      setIsScanning(true);
      setStatus('Acerca el fotocheck al celular...');

      ndef.onreading = async (event: any) => {
        const nfcUid = event.serialNumber;
        const timestamp = new Date().toISOString();
        const recordId = crypto.randomUUID(); // UUID único desde el celular

        // Construir el registro offline
        const nuevoRegistro = {
          id: recordId,
          nfcUid: nfcUid,
          fechaHoraLectura: timestamp,
          syncStatus: 'PENDIENTE'
        };

        // Guardar en la base de datos interna del celular (IndexedDB)
        const registrosPrevios: any[] = (await localforage.getItem('cosechas_offline')) || [];
        await localforage.setItem('cosechas_offline', [...registrosPrevios, nuevoRegistro]);

        setStatus(`¡Guardado! UID: ${nfcUid}`);
        
        // Feedback háptico (Vibración de éxito)
        if (navigator.vibrate) navigator.vibrate(200);

        // Debounce: Pausa de 3 segundos para evitar doble lectura accidental
        setTimeout(() => setStatus('Acerca el siguiente fotocheck...'), 3000);
      };

      ndef.onreadingerror = () => {
        setStatus('Error de lectura. Intenta de nuevo.');
        if (navigator.vibrate) navigator.vibrate([100, 50, 100]); // Vibración de error
      };

    } catch (error) {
      console.error(error);
      setStatus('Permiso denegado o error de hardware.');
      setIsScanning(false);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-50 p-6">
      {/* Contenedor principal estilo tarjeta limpia */}
      <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-8 w-full max-w-sm text-center">
        <h2 className="text-2xl font-semibold text-slate-800 mb-1">Registro de Campo</h2>
        <p className="text-orange-600 font-medium mb-8 text-sm px-3 py-1 bg-orange-50 rounded-full inline-block">
          Modo Offline
        </p>
        
        {/* Botón principal masivo y de alto contraste */}
        <button 
          onClick={startScan}
          disabled={isScanning}
          className={`w-full py-4 rounded-2xl font-medium text-lg transition-all ${
            isScanning 
              ? 'bg-green-50 text-green-700 border border-green-200' 
              : 'bg-slate-900 text-white hover:bg-slate-800'
          }`}
        >
          {isScanning ? 'Escaneando...' : 'Activar Escáner NFC'}
        </button>

        {/* Pantalla de estado */}
        <div className="mt-8 p-4 rounded-xl bg-slate-50 text-slate-600 text-sm font-medium h-16 flex items-center justify-center">
          {status}
        </div>
      </div>
    </div>
  );
}