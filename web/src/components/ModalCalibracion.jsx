'use client';
import { useState, useEffect } from 'react';
import { leerCalibracionLocal } from '@/lib/calibracion';
import { CONFIG_TANQUE } from '@/config/tanque';
const MARGEN_LLENO_CM = 5; // Margen de seguridad superior (punto ciego HC-SR04)

export function leerCalibracion() {
  return leerCalibracionLocal();
}

export default function ModalCalibracion({ abierto, distanciaActual, calibracion, onCerrar, onGuardar }) {
  const [calibracionActual, setCalibracionActual] = useState(null);
  const [alturaGrifoInput, setAlturaGrifoInput] = useState(String(CONFIG_TANQUE.alturaTuboDesdeBase));
  const [capacidadInput, setCapacidadInput] = useState(String(CONFIG_TANQUE.capacidadLitros));
  const [ok, setOk] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [errorGuardar, setErrorGuardar] = useState('');
  const [prevAbierto, setPrevAbierto] = useState(abierto);

  useEffect(() => {
    if (abierto) {
      const actual = calibracion ?? leerCalibracion();
      setCalibracionActual(actual);
      setAlturaGrifoInput(String(actual?.alturaGrifo ?? CONFIG_TANQUE.alturaTuboDesdeBase));
      setCapacidadInput(String(actual?.capacidadLitros ?? CONFIG_TANQUE.capacidadLitros));
    }
  }, [abierto, calibracion]);

  if (abierto !== prevAbierto) {
    setPrevAbierto(abierto);
    if (abierto) {
      setOk(false);
      setErrorGuardar('');
    }
  }

  function leerParametrosValidos(distanciaVacioRef) {
    const grifo = Number(alturaGrifoInput);
    if (!Number.isFinite(grifo) || grifo < 0) {
      throw new Error('La altura del grifo debe ser un número mayor o igual a 0 cm.');
    }
    if (distanciaVacioRef && grifo >= distanciaVacioRef) {
      throw new Error(`La altura del grifo (${grifo} cm) debe ser menor que el fondo (${distanciaVacioRef} cm).`);
    }

    const capacidad = Number(capacidadInput);
    if (!Number.isFinite(capacidad) || capacidad <= 0) {
      throw new Error('La capacidad en litros debe ser un número mayor a 0.');
    }

    return {
      alturaGrifo: Math.round(grifo * 10) / 10,
      capacidadLitros: Math.round(capacidad * 10) / 10,
    };
  }

  async function guardarParametros() {
    const base = calibracionActual ?? {
      distanciaVacio: CONFIG_TANQUE.distanciaVacio,
      distanciaLleno: MARGEN_LLENO_CM,
    };

    setGuardando(true);
    setErrorGuardar('');
    try {
      const { alturaGrifo, capacidadLitros } = leerParametrosValidos(base.distanciaVacio);
      const nueva = {
        distanciaVacio: base.distanciaVacio,
        distanciaLleno: base.distanciaLleno,
        alturaGrifo,
        capacidadLitros,
      };
      await onGuardar(nueva);
      setCalibracionActual(nueva);
      setOk(true);
      setTimeout(onCerrar, 700);
    } catch (error) {
      console.error('No se pudieron sincronizar los parámetros:', error);
      const mensaje = error instanceof Error ? error.message : 'Comprueba la conexión e inténtalo de nuevo.';
      setErrorGuardar(`No se pudo guardar en la base de datos. ${mensaje}`);
    } finally {
      setGuardando(false);
    }
  }

  async function autocalibrarFondo() {
    if (!distanciaActual || distanciaActual <= MARGEN_LLENO_CM) return;

    const distanciaVacio = Math.round(distanciaActual * 10) / 10;
    setGuardando(true);
    setErrorGuardar('');
    try {
      const { alturaGrifo, capacidadLitros } = leerParametrosValidos(distanciaVacio);
      const nueva = {
        distanciaVacio,
        distanciaLleno: MARGEN_LLENO_CM,
        alturaGrifo,
        capacidadLitros,
      };
      await onGuardar(nueva);
      setCalibracionActual(nueva);
      setOk(true);

      setTimeout(onCerrar, 700);
    } catch (error) {
      console.error('No se pudo sincronizar la calibración:', error);
      const mensaje = error instanceof Error ? error.message : 'Comprueba la conexión e inténtalo de nuevo.';
      setErrorGuardar(`No se pudo sincronizar la calibración. ${mensaje}`);
    } finally {
      setGuardando(false);
    }
  }

  if (!abierto) return null;

  // Calculamos porcentaje visual de la distancia para la barra (referencia base 150cm)
  const maxBarra = Math.max(120, (distanciaActual || 100));
  const porcentajeBarra = distanciaActual ? Math.min(100, Math.round((distanciaActual / maxBarra) * 100)) : 0;

  return (
    <div style={s.overlay} onClick={onCerrar}>
      <div style={s.modal} onClick={e => e.stopPropagation()}>

        <div style={s.header}>
          <div style={s.tituloWrapper}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#0284c7" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="3" />
              <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
            </svg>
            <h2 style={s.titulo}>Calibración del Tanque</h2>
          </div>
          <button style={s.btnX} onClick={onCerrar} aria-label="Cerrar modal">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>

        <p style={s.hint}>
          Asegúrate de que el sensor esté en su posición de montaje con el tanque vacío.
          El sistema fijará la lectura actual como referencia de tanque vacío (0%).
        </p>

        {/* Panel de captura en vivo */}
        <div style={s.panelLectura}>
          <div style={s.lecturaHeader}>
            <div style={s.labelLiveWrapper}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4.93 4.93a10 10 0 0 1 14.14 0" />
                <path d="M7.76 7.76a6 6 0 0 1 8.48 0" />
                <circle cx="12" cy="12" r="2" />
                <path d="M12 14v7" />
              </svg>
              <span style={s.labelLive}>Lectura en tiempo real:</span>
            </div>
            <span style={s.valorLive}>
              {distanciaActual != null ? `${distanciaActual.toFixed(1)} cm` : 'Esperando señal...'}
            </span>
          </div>

          <div style={s.barraContainer}>
            <div style={{ ...s.barraFill, width: `${porcentajeBarra}%` }} />
          </div>

          <div style={s.subInfo}>
            <span>0 cm</span>
            <span>{maxBarra} cm</span>
          </div>
        </div>

        {/* Configuración de altura del grifo y capacidad aproximada en litros */}
        <div style={s.grifoBox}>
          <div style={s.inputsGrid}>
            <div style={s.inputCol}>
              <label htmlFor="altura-grifo-input" style={s.grifoLabel}>
                Altura del grifo (cm desde fondo)
              </label>
              <input
                id="altura-grifo-input"
                type="number"
                min="0"
                step="0.5"
                value={alturaGrifoInput}
                onChange={(e) => setAlturaGrifoInput(e.target.value)}
                style={s.grifoInput}
                disabled={guardando}
              />
            </div>
            <div style={s.inputCol}>
              <label htmlFor="capacidad-litros-input" style={s.grifoLabel}>
                Capacidad aprox. (Litros)
              </label>
              <input
                id="capacidad-litros-input"
                type="number"
                min="0.5"
                step="0.5"
                value={capacidadInput}
                onChange={(e) => setCapacidadInput(e.target.value)}
                style={s.grifoInput}
                disabled={guardando}
              />
            </div>
          </div>
          <div style={s.grifoRow}>
            <span style={s.grifoHint}>
              Ajusta el grifo y la capacidad real sin perder tu fondo calibrado.
            </span>
            <button
              type="button"
              onClick={guardarParametros}
              disabled={guardando || ok}
              style={{
                ...s.btnGrifo,
                ...(guardando ? s.btnDisabled : {}),
              }}
            >
              {guardando ? 'Guardando...' : 'Guardar Parámetros'}
            </button>
          </div>
        </div>

        {/* Estado actual configurado */}
        {calibracionActual && (
          <div style={s.calibracionGuardada}>
            <span>Fondo: <strong>{calibracionActual.distanciaVacio} cm</strong></span>
            <span>Grifo: <strong>{calibracionActual.alturaGrifo ?? CONFIG_TANQUE.alturaTuboDesdeBase} cm</strong></span>
            <span>Capacidad: <strong>{calibracionActual.capacidadLitros ?? CONFIG_TANQUE.capacidadLitros} L</strong></span>
          </div>
        )}
        {errorGuardar && <p role="alert" style={s.errorGuardar}>{errorGuardar}</p>}

        <div style={s.footer}>
          <button style={s.btnCancelar} onClick={onCerrar}>Cancelar</button>
          <button
            style={{
              ...s.btnCapturar,
              ...(!distanciaActual || guardando ? s.btnDisabled : {}),
              ...(ok ? s.btnOk : {})
            }}
            onClick={autocalibrarFondo}
            disabled={!distanciaActual || ok || guardando}
          >
            {ok ? (
              <span style={s.btnContent}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
                Fondo Calibrado
              </span>
            ) : guardando ? 'Sincronizando...' : 'Guardar como Vacío'}
          </button>
        </div>
      </div>
    </div>
  );
}

const s = {
  overlay: { position: 'fixed', inset: 0, backgroundColor: 'rgba(3, 14, 27, 0.75)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, backdropFilter: 'blur(6px)', padding: '1rem', fontFamily: 'inherit' },
  modal: {
    background: 'linear-gradient(#ffffff, #ffffff) padding-box, linear-gradient(135deg, #9bcbed 0%, #38bdf8 50%, #0284c7 100%) border-box',
    borderRadius: '16px',
    boxShadow: '0 20px 50px rgba(0, 0, 0, 0.3), 0 0 20px rgba(56, 189, 248, 0.25)',
    width: '100%',
    maxWidth: '440px',
    padding: '24px',
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
    border: '2px solid transparent',
    color: '#0f172a'
  },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
  tituloWrapper: { display: 'flex', alignItems: 'center', gap: '10px' },
  titulo: { margin: 0, fontSize: '1.15rem', fontWeight: '700', color: '#0f172a' },
  btnX: { background: '#f0f9ff', border: 'none', borderRadius: '8px', width: '32px', height: '32px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: '#0284c7', transition: 'background-color 0.15s' },
  hint: { margin: 0, fontSize: '0.875rem', color: '#475569', lineHeight: '1.5' },
  panelLectura: {
    background: 'linear-gradient(180deg, #f8fafc 0%, #f0f9ff 100%)',
    border: '1.5px solid #9bcbed',
    borderRadius: '12px',
    padding: '16px',
    display: 'flex',
    flexDirection: 'column',
    gap: '10px'
  },
  lecturaHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
  labelLiveWrapper: { display: 'flex', alignItems: 'center', gap: '6px' },
  labelLive: { fontSize: '0.85rem', color: '#0369a1', fontWeight: '600' },
  valorLive: { fontSize: '1.3rem', color: '#0284c7', fontWeight: '800' },
  barraContainer: { height: '10px', backgroundColor: '#e2e8f0', borderRadius: '999px', overflow: 'hidden' },
  barraFill: { height: '100%', backgroundColor: '#0284c7', borderRadius: '999px', transition: 'width 0.4s ease' },
  subInfo: { display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: '#64748b' },
  calibracionGuardada: { display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: '#166534', backgroundColor: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: '8px', padding: '10px 14px' },
  errorGuardar: { margin: 0, color: '#b91c1c', fontSize: '0.82rem', lineHeight: '1.4' },
  footer: { display: 'flex', gap: '10px', justifyContent: 'flex-end', marginTop: '6px' },
  btnCancelar: { padding: '9px 18px', borderRadius: '8px', border: '1px solid #cbd5e1', backgroundColor: '#f8fafc', color: '#475569', fontWeight: '600', cursor: 'pointer', fontSize: '0.875rem' },
  btnCapturar: { padding: '9px 20px', borderRadius: '8px', border: 'none', background: 'linear-gradient(135deg, #38bdf8 0%, #0284c7 100%)', color: '#fff', fontWeight: '700', cursor: 'pointer', fontSize: '0.875rem', transition: 'background-color 0.2s', display: 'flex', alignItems: 'center', gap: '6px', boxShadow: '0 2px 8px rgba(2, 132, 199, 0.35)' },
  grifoBox: { backgroundColor: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: '10px' },
  inputsGrid: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' },
  inputCol: { display: 'flex', flexDirection: 'column', gap: '5px' },
  grifoLabel: { fontSize: '0.78rem', fontWeight: '600', color: '#1e293b' },
  grifoRow: { display: 'flex', gap: '10px', alignItems: 'center', justifyContent: 'space-between' },
  grifoInput: { width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1.5px solid #94a3b8', fontSize: '0.9rem', fontWeight: '600', color: '#0f172a', backgroundColor: '#ffffff', outline: 'none', boxSizing: 'border-box' },
  btnGrifo: { padding: '8px 14px', borderRadius: '8px', border: '1px solid #0284c7', backgroundColor: '#e0f2fe', color: '#0369a1', fontWeight: '700', cursor: 'pointer', fontSize: '0.82rem', whiteSpace: 'nowrap' },
  grifoHint: { fontSize: '0.75rem', color: '#64748b', lineHeight: '1.35' },
  btnContent: { display: 'flex', alignItems: 'center', gap: '6px' },
  btnDisabled: { backgroundColor: '#94a3b8', background: '#94a3b8', cursor: 'not-allowed' },
  btnOk: { backgroundColor: '#10b981', background: '#10b981', cursor: 'default' },
};
