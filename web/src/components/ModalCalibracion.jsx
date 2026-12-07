'use client';
import { useState, useEffect, useRef } from 'react';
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
  const onCerrarRef = useRef(onCerrar);
  onCerrarRef.current = onCerrar;

  useEffect(() => {
    if (abierto) {
      const actual = calibracion ?? leerCalibracion();
      setCalibracionActual(actual);
      setAlturaGrifoInput(String(actual?.alturaGrifo ?? CONFIG_TANQUE.alturaTuboDesdeBase));
      setCapacidadInput(String(actual?.capacidadLitros ?? CONFIG_TANQUE.capacidadLitros));
    }
  }, [abierto, calibracion]);

  // Bloquea el scroll del fondo (desktop y móvil) mientras el modal está abierto
  useEffect(() => {
    if (!abierto || typeof document === 'undefined') return undefined;

    const html = document.documentElement;
    const body = document.body;
    const scrollY = window.scrollY;
    const scrollbarWidth = window.innerWidth - html.clientWidth;

    const prevHtmlOverflow = html.style.overflow;
    const prevBodyOverflow = body.style.overflow;
    const prevBodyPosition = body.style.position;
    const prevBodyTop = body.style.top;
    const prevBodyLeft = body.style.left;
    const prevBodyRight = body.style.right;
    const prevBodyWidth = body.style.width;
    const prevBodyPaddingRight = body.style.paddingRight;

    html.style.overflow = 'hidden';
    body.style.overflow = 'hidden';
    body.style.position = 'fixed';
    body.style.top = `-${scrollY}px`;
    body.style.left = '0';
    body.style.right = '0';
    body.style.width = '100%';
    if (scrollbarWidth > 0) {
      body.style.paddingRight = `${scrollbarWidth}px`;
    }

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onCerrarRef.current();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      html.style.overflow = prevHtmlOverflow;
      body.style.overflow = prevBodyOverflow;
      body.style.position = prevBodyPosition;
      body.style.top = prevBodyTop;
      body.style.left = prevBodyLeft;
      body.style.right = prevBodyRight;
      body.style.width = prevBodyWidth;
      body.style.paddingRight = prevBodyPaddingRight;
      window.scrollTo(0, scrollY);
    };
  }, [abierto]);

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
    <div style={s.overlay} className="smartturril-modal-overlay" onClick={onCerrar} role="dialog" aria-modal="true" aria-labelledby="titulo-modal-calibracion">
      <div style={s.modal} className="smartturril-modal-card" onClick={e => e.stopPropagation()}>

        <div style={s.header}>
          <div style={s.tituloWrapper}>
            <div style={s.iconBadge}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#0284c7" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="3" />
                <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
              </svg>
            </div>
            <div style={s.tituloTextGroup}>
              <span style={s.modalEyebrow}>Configuración del sensor</span>
              <h2 id="titulo-modal-calibracion" style={s.titulo}>Calibración del Tanque</h2>
            </div>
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
          <div style={s.lecturaHeader} className="smartturril-modal-lectura-header">
            <div style={s.labelLiveWrapper}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#0369a1" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4.93 4.93a10 10 0 0 1 14.14 0" />
                <path d="M7.76 7.76a6 6 0 0 1 8.48 0" />
                <circle cx="12" cy="12" r="2" />
                <path d="M12 14v7" />
              </svg>
              <span style={s.labelLive}>Lectura en tiempo real</span>
            </div>
            <span style={s.valorLive} className="smartturril-modal-valor-live">
              {distanciaActual != null ? `${distanciaActual.toFixed(1)} cm` : 'Esperando señal...'}
            </span>
          </div>

          <div style={s.barraContainer}>
            <div style={{ ...s.barraFill, width: `${porcentajeBarra}%` }} />
          </div>

          <div style={s.subInfo}>
            <span>0 cm (Tope)</span>
            <span>{maxBarra} cm (Máx.)</span>
          </div>
        </div>

        {/* Configuración de altura del grifo y capacidad aproximada en litros */}
        <div style={s.grifoBox}>
          <div style={s.inputsGrid} className="smartturril-modal-inputs-grid">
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
          <div style={s.grifoRow} className="smartturril-modal-grifo-row">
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
              className="smartturril-modal-btn-grifo"
            >
              {guardando ? 'Guardando...' : 'Guardar Parámetros'}
            </button>
          </div>
        </div>

        {/* Estado actual configurado */}
        {calibracionActual && (
          <div style={s.calibracionGuardada} className="smartturril-modal-resumen">
            <div style={s.resumenChip}>
              <span style={s.resumenChipLabel}>Fondo</span>
              <strong style={s.resumenChipValue}>{calibracionActual.distanciaVacio} cm</strong>
            </div>
            <div style={s.resumenChip}>
              <span style={s.resumenChipLabel}>Grifo</span>
              <strong style={s.resumenChipValue}>{calibracionActual.alturaGrifo ?? CONFIG_TANQUE.alturaTuboDesdeBase} cm</strong>
            </div>
            <div style={s.resumenChip}>
              <span style={s.resumenChipLabel}>Capacidad</span>
              <strong style={s.resumenChipValue}>{calibracionActual.capacidadLitros ?? CONFIG_TANQUE.capacidadLitros} L</strong>
            </div>
          </div>
        )}
        {errorGuardar && <p role="alert" style={s.errorGuardar}>{errorGuardar}</p>}

        <div style={s.footer} className="smartturril-modal-footer">
          <button style={s.btnCancelar} className="smartturril-modal-btn-footer" onClick={onCerrar}>Cancelar</button>
          <button
            style={{
              ...s.btnCapturar,
              ...(!distanciaActual || guardando ? s.btnDisabled : {}),
              ...(ok ? s.btnOk : {})
            }}
            className="smartturril-modal-btn-footer"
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

        <style>{`
          @media (max-width: 520px) {
            .smartturril-modal-overlay {
              padding: 12px !important;
            }
            .smartturril-modal-card {
              padding: 18px 16px !important;
              gap: 12px !important;
              border-radius: 14px !important;
            }
            .smartturril-modal-inputs-grid {
              grid-template-columns: 1fr !important;
              gap: 10px !important;
            }
            .smartturril-modal-grifo-row {
              flex-direction: column !important;
              align-items: stretch !important;
              gap: 8px !important;
            }
            .smartturril-modal-btn-grifo {
              width: 100% !important;
              text-align: center !important;
              justify-content: center !important;
            }
            .smartturril-modal-valor-live {
              font-size: 1.12rem !important;
            }
            .smartturril-modal-footer {
              flex-direction: column-reverse !important;
              gap: 8px !important;
            }
            .smartturril-modal-btn-footer {
              width: 100% !important;
              justify-content: center !important;
              padding: 10px 16px !important;
            }
          }
          @media (max-width: 380px) {
            .smartturril-modal-resumen {
              grid-template-columns: 1fr !important;
              gap: 6px !important;
            }
          }
        `}</style>
      </div>
    </div>
  );
}

const s = {
  overlay: {
    position: 'fixed',
    inset: 0,
    backgroundColor: 'rgba(7, 25, 48, 0.72)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
    backdropFilter: 'blur(6px)',
    WebkitBackdropFilter: 'blur(6px)',
    padding: '16px',
    fontFamily: 'inherit',
    overscrollBehavior: 'contain',
    touchAction: 'none',
  },
  modal: {
    background: 'linear-gradient(#ffffff, #ffffff) padding-box, linear-gradient(135deg, #9bcbed 0%, #38bdf8 50%, #0284c7 100%) border-box',
    borderRadius: '18px',
    boxShadow: '0 24px 56px rgba(10, 32, 60, 0.35), 0 0 24px rgba(56, 189, 248, 0.22)',
    width: '100%',
    maxWidth: '470px',
    maxHeight: 'calc(100dvh - 24px)',
    overflowY: 'auto',
    overscrollBehavior: 'contain',
    touchAction: 'pan-y',
    padding: '22px 24px',
    display: 'flex',
    flexDirection: 'column',
    gap: '14px',
    border: '2px solid transparent',
    color: '#0f172a',
    boxSizing: 'border-box',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '12px',
  },
  tituloWrapper: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    minWidth: 0,
    flex: 1,
  },
  iconBadge: {
    width: '36px',
    height: '36px',
    borderRadius: '10px',
    backgroundColor: '#e0f2fe',
    border: '1px solid #bae6fd',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  tituloTextGroup: {
    display: 'flex',
    flexDirection: 'column',
    minWidth: 0,
  },
  modalEyebrow: {
    fontSize: '0.68rem',
    fontWeight: '700',
    color: '#64748b',
    textTransform: 'uppercase',
    letterSpacing: '0.5px',
    lineHeight: 1.1,
  },
  titulo: {
    margin: '2px 0 0 0',
    fontSize: '1.12rem',
    fontWeight: '800',
    color: '#0f172a',
    lineHeight: 1.2,
  },
  btnX: {
    background: '#f0f9ff',
    border: '1px solid #bae6fd',
    borderRadius: '9px',
    width: '34px',
    height: '34px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
    color: '#0284c7',
    flexShrink: 0,
    transition: 'background-color 0.15s',
  },
  hint: {
    margin: 0,
    fontSize: '0.84rem',
    color: '#475569',
    lineHeight: '1.45',
  },
  panelLectura: {
    background: 'linear-gradient(180deg, #f8fafc 0%, #f0f9ff 100%)',
    border: '1.5px solid #9bcbed',
    borderRadius: '12px',
    padding: '14px 16px',
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
  },
  lecturaHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '6px 12px',
  },
  labelLiveWrapper: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
  },
  labelLive: {
    fontSize: '0.84rem',
    color: '#0369a1',
    fontWeight: '700',
  },
  valorLive: {
    fontSize: '1.25rem',
    color: '#0284c7',
    fontWeight: '800',
    whiteSpace: 'nowrap',
  },
  barraContainer: {
    height: '9px',
    backgroundColor: '#e2e8f0',
    borderRadius: '999px',
    overflow: 'hidden',
  },
  barraFill: {
    height: '100%',
    background: 'linear-gradient(90deg, #38bdf8 0%, #0284c7 100%)',
    borderRadius: '999px',
    transition: 'width 0.4s ease',
  },
  subInfo: {
    display: 'flex',
    justifyContent: 'space-between',
    fontSize: '0.73rem',
    fontWeight: '600',
    color: '#64748b',
  },
  calibracionGuardada: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
    gap: '8px',
    backgroundColor: '#f0fdf4',
    border: '1px solid #bbf7d0',
    borderRadius: '10px',
    padding: '10px 12px',
  },
  resumenChip: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    textAlign: 'center',
    gap: '2px',
    minWidth: 0,
  },
  resumenChipLabel: {
    fontSize: '0.68rem',
    fontWeight: '700',
    color: '#15803d',
    textTransform: 'uppercase',
    letterSpacing: '0.4px',
  },
  resumenChipValue: {
    fontSize: '0.86rem',
    fontWeight: '800',
    color: '#14532d',
    whiteSpace: 'nowrap',
  },
  errorGuardar: {
    margin: 0,
    padding: '8px 12px',
    backgroundColor: '#fef2f2',
    border: '1px solid #fecaca',
    borderRadius: '8px',
    color: '#b91c1c',
    fontSize: '0.82rem',
    lineHeight: '1.4',
  },
  footer: {
    display: 'flex',
    gap: '10px',
    justifyContent: 'flex-end',
    marginTop: '2px',
  },
  btnCancelar: {
    padding: '9px 18px',
    borderRadius: '9px',
    border: '1px solid #cbd5e1',
    backgroundColor: '#f8fafc',
    color: '#475569',
    fontWeight: '600',
    cursor: 'pointer',
    fontSize: '0.875rem',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnCapturar: {
    padding: '9px 20px',
    borderRadius: '9px',
    border: 'none',
    background: 'linear-gradient(135deg, #38bdf8 0%, #0284c7 100%)',
    color: '#fff',
    fontWeight: '700',
    cursor: 'pointer',
    fontSize: '0.875rem',
    transition: 'background-color 0.2s',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '6px',
    boxShadow: '0 3px 10px rgba(2, 132, 199, 0.35)',
  },
  grifoBox: {
    backgroundColor: '#f8fafc',
    border: '1px solid #cbd5e1',
    borderRadius: '12px',
    padding: '14px',
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
  },
  inputsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
    alignItems: 'end',
    gap: '12px',
  },
  inputCol: {
    display: 'flex',
    flexDirection: 'column',
    gap: '5px',
    minWidth: 0,
  },
  grifoLabel: {
    fontSize: '0.78rem',
    fontWeight: '700',
    color: '#1e293b',
    lineHeight: 1.25,
  },
  grifoRow: {
    display: 'flex',
    gap: '10px',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
  },
  grifoInput: {
    width: '100%',
    padding: '8px 10px',
    borderRadius: '8px',
    border: '1.5px solid #94a3b8',
    fontSize: '0.9rem',
    fontWeight: '600',
    color: '#0f172a',
    backgroundColor: '#ffffff',
    outline: 'none',
    boxSizing: 'border-box',
  },
  btnGrifo: {
    padding: '8px 14px',
    borderRadius: '8px',
    border: '1px solid #0284c7',
    backgroundColor: '#e0f2fe',
    color: '#0369a1',
    fontWeight: '700',
    cursor: 'pointer',
    fontSize: '0.82rem',
    whiteSpace: 'nowrap',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  grifoHint: {
    fontSize: '0.75rem',
    color: '#64748b',
    lineHeight: '1.35',
    flex: '1 1 180px',
  },
  btnContent: { display: 'flex', alignItems: 'center', gap: '6px' },
  btnDisabled: { backgroundColor: '#94a3b8', background: '#94a3b8', cursor: 'not-allowed', boxShadow: 'none' },
  btnOk: { backgroundColor: '#10b981', background: '#10b981', cursor: 'default' },
};
