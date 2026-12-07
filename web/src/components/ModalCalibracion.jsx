'use client';
import { useState, useEffect, useRef } from 'react';
import { leerCalibracionLocal } from '@/lib/calibracion';
import { CONFIG_TANQUE } from '@/config/tanque';
const MARGEN_LLENO_CM = 5; // Margen de seguridad superior (punto ciego HC-SR04)

export function leerCalibracion() {
  return leerCalibracionLocal();
}

function IlustracionCalibracion({ distanciaActual, fondoGuardado }) {
  const lecturaTexto = distanciaActual != null ? `${distanciaActual.toFixed(1)} cm` : `${fondoGuardado} cm`;
  return (
    <div style={s.ilustracionBox}>
      <svg viewBox="0 0 280 112" style={s.ilustracionSvg} className="smartturril-modal-ilustracion-svg" role="img" aria-label="Diagrama de medición del fondo del tanque vacío">
        <defs>
          <linearGradient id="modalTankGrad1" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#1e293b" />
            <stop offset="50%" stopColor="#334155" />
            <stop offset="100%" stopColor="#0f172a" />
          </linearGradient>
        </defs>
        {/* Suelo */}
        <line x1="26" y1="98" x2="154" y2="98" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" />
        {/* Cuerpo del tanque vacío */}
        <rect x="46" y="34" width="88" height="62" rx="6" fill="url(#modalTankGrad1)" stroke="#0f172a" strokeWidth="1.5" />
        <path d="M 46 36 C 46 28 60 22 76 18 L 104 18 C 120 22 134 28 134 36 Z" fill="#1e293b" />
        {/* Tapa */}
        <rect x="74" y="13" width="32" height="6" rx="2" fill="#334155" />
        {/* Sensor ultrasónico */}
        <rect x="82" y="5" width="16" height="8" rx="2" fill="#ffffff" stroke="#0284c7" strokeWidth="1.5" />
        <circle cx="87" cy="9" r="1.6" fill="#0284c7" />
        <circle cx="93" cy="9" r="1.6" fill="#0284c7" />
        {/* Interior vacío */}
        <rect x="54" y="38" width="72" height="54" rx="4" fill="#f8fafc" fillOpacity="0.92" />
        {/* Ondas ultrasónicas hasta el fondo */}
        <path d="M 83 25 Q 90 29 97 25" fill="none" stroke="#0284c7" strokeWidth="1.4" />
        <path d="M 80 32 Q 90 37 100 32" fill="none" stroke="#38bdf8" strokeWidth="1.4" />
        {/* Flecha de medición hasta el fondo */}
        <line x1="90" y1="39" x2="90" y2="90" stroke="#0284c7" strokeWidth="2" strokeDasharray="3 3" />
        <polygon points="90,92 86,85 94,85" fill="#0284c7" />
        {/* Línea 0% fondo */}
        <line x1="56" y1="90" x2="124" y2="90" stroke="#ef4444" strokeWidth="1.8" />
        <text x="90" y="67" textAnchor="middle" fill="#0369a1" fontSize="9.5" fontWeight="800">
          {lecturaTexto}
        </text>
        {/* Explicación lateral */}
        <text x="156" y="34" fill="#0f172a" fontSize="10" fontWeight="800">1. Sensor arriba</text>
        <text x="156" y="48" fill="#475569" fontSize="8.5">Mide hasta el fondo</text>
        <text x="156" y="59" fill="#475569" fontSize="8.5">con el tanque vacío.</text>
        <rect x="156" y="70" width="96" height="20" rx="6" fill="#fee2e2" stroke="#fca5a5" strokeWidth="1" />
        <text x="204" y="83" textAnchor="middle" fill="#b91c1c" fontSize="8.5" fontWeight="800">Referencia 0% (Vacío)</text>
      </svg>
    </div>
  );
}

function IlustracionGrifo({ alturaGrifo }) {
  const grifoNum = Number(alturaGrifo);
  const grifoTexto = Number.isFinite(grifoNum) && grifoNum >= 0 ? `${grifoNum} cm` : '0 cm';
  return (
    <div style={s.ilustracionBox}>
      <svg viewBox="0 0 280 112" style={s.ilustracionSvg} className="smartturril-modal-ilustracion-svg" role="img" aria-label="Diagrama de altura del grifo desde la base del tanque">
        {/* Suelo */}
        <line x1="22" y1="98" x2="156" y2="98" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" />
        {/* Tanque parte inferior */}
        <rect x="42" y="18" width="84" height="78" rx="6" fill="#1e293b" />
        {/* Agua útil arriba del grifo */}
        <rect x="49" y="25" width="70" height="44" rx="3" fill="#38bdf8" fillOpacity="0.88" />
        <text x="84" y="48" textAnchor="middle" fill="#ffffff" fontSize="9" fontWeight="800">Agua útil</text>
        {/* Zona muerta debajo del grifo */}
        <rect x="49" y="69" width="70" height="22" rx="2" fill="#475569" fillOpacity="0.65" />
        <line x1="49" y1="69" x2="119" y2="69" stroke="#f8fafc" strokeWidth="1.5" strokeDasharray="3 2" />
        <text x="84" y="83" textAnchor="middle" fill="#e2e8f0" fontSize="7.5" fontWeight="700">Bajo el grifo</text>
        {/* Válvula / Grifo lateral */}
        <rect x="124" y="63" width="16" height="10" rx="2" fill="#eab308" stroke="#854d0e" strokeWidth="1" />
        <rect x="136" y="61" width="5" height="14" rx="1.5" fill="#facc15" stroke="#854d0e" strokeWidth="1" />
        {/* Cota de altura desde la base */}
        <line x1="28" y1="69" x2="28" y2="95" stroke="#0284c7" strokeWidth="1.8" />
        <line x1="24" y1="69" x2="36" y2="69" stroke="#0284c7" strokeWidth="1.5" />
        <line x1="24" y1="95" x2="36" y2="95" stroke="#0284c7" strokeWidth="1.5" />
        <text x="20" y="85" textAnchor="middle" fill="#0369a1" fontSize="8" fontWeight="800" transform="rotate(-90 20 85)">
          {grifoTexto}
        </text>
        {/* Explicación lateral */}
        <text x="156" y="34" fill="#0f172a" fontSize="10" fontWeight="800">2. Salida de agua</text>
        <text x="156" y="48" fill="#475569" fontSize="8.5">Mide desde el piso</text>
        <text x="156" y="59" fill="#475569" fontSize="8.5">del tanque hasta el grifo.</text>
        <rect x="156" y="70" width="104" height="20" rx="6" fill="#fef9c3" stroke="#fde047" strokeWidth="1" />
        <text x="208" y="83" textAnchor="middle" fill="#854d0e" fontSize="8.5" fontWeight="800">Grifo actual: {grifoTexto}</text>
      </svg>
    </div>
  );
}

function IlustracionCapacidad({ capacidadLitros }) {
  const capNum = Number(capacidadLitros);
  const capTexto = Number.isFinite(capNum) && capNum > 0 ? `${capNum} L` : `${CONFIG_TANQUE.capacidadLitros} L`;
  return (
    <div style={s.ilustracionBox}>
      <svg viewBox="0 0 280 112" style={s.ilustracionSvg} className="smartturril-modal-ilustracion-svg" role="img" aria-label="Diagrama de capacidad total del tanque en litros">
        {/* Suelo */}
        <line x1="24" y1="98" x2="152" y2="98" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" />
        {/* Tanque lleno */}
        <rect x="44" y="26" width="88" height="70" rx="6" fill="#1e293b" />
        <path d="M 44 28 C 44 20 58 14 74 10 L 102 10 C 118 14 132 20 132 28 Z" fill="#1e293b" />
        <rect x="72" y="5" width="32" height="6" rx="2" fill="#334155" />
        {/* Agua al 100% */}
        <rect x="51" y="30" width="74" height="60" rx="4" fill="#0ea5e9" />
        <ellipse cx="88" cy="30" rx="37" ry="4" fill="#7dd3fc" />
        {/* Etiqueta grande de capacidad */}
        <rect x="59" y="47" width="58" height="24" rx="7" fill="#072b4f" fillOpacity="0.88" stroke="#7dd3fc" strokeWidth="1.2" />
        <text x="88" y="63" textAnchor="middle" fill="#ffffff" fontSize="11" fontWeight="800">{capTexto}</text>
        {/* Escala 100% */}
        <line x1="34" y1="30" x2="43" y2="30" stroke="#0284c7" strokeWidth="1.8" />
        <text x="31" y="33" textAnchor="end" fill="#0369a1" fontSize="8" fontWeight="800">100%</text>
        <line x1="34" y1="90" x2="43" y2="90" stroke="#0284c7" strokeWidth="1.8" />
        <text x="31" y="93" textAnchor="end" fill="#0369a1" fontSize="8" fontWeight="800">0%</text>
        {/* Explicación lateral */}
        <text x="156" y="34" fill="#0f172a" fontSize="10" fontWeight="800">3. Volumen total</text>
        <text x="156" y="48" fill="#475569" fontSize="8.5">Define los litros totales</text>
        <text x="156" y="59" fill="#475569" fontSize="8.5">cuando está al 100%.</text>
        <rect x="156" y="70" width="102" height="20" rx="6" fill="#e0f2fe" stroke="#7dd3fc" strokeWidth="1" />
        <text x="207" y="83" textAnchor="middle" fill="#0369a1" fontSize="8.5" fontWeight="800">Total: {capTexto}</text>
      </svg>
    </div>
  );
}

export default function ModalCalibracion({ abierto, distanciaActual, calibracion, onCerrar, onGuardar }) {
  const [calibracionActual, setCalibracionActual] = useState(null);
  const [paso, setPaso] = useState(1); // 1: Fondo | 2: Grifo | 3: Capacidad
  const [alturaGrifoInput, setAlturaGrifoInput] = useState(String(CONFIG_TANQUE.alturaTuboDesdeBase));
  const [capacidadInput, setCapacidadInput] = useState(String(CONFIG_TANQUE.capacidadLitros));
  const [okPaso, setOkPaso] = useState(''); // '' | 'calibracion' | 'grifo' | 'capacidad'
  const [guardoAlgo, setGuardoAlgo] = useState(false);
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
      setPaso(1);
      setOkPaso('');
      setGuardoAlgo(false);
      setErrorGuardar('');
    }
  }

  function obtenerBaseActual() {
    return calibracionActual ?? {
      distanciaVacio: CONFIG_TANQUE.distanciaVacio,
      distanciaLleno: MARGEN_LLENO_CM,
      alturaGrifo: CONFIG_TANQUE.alturaTuboDesdeBase,
      capacidadLitros: CONFIG_TANQUE.capacidadLitros,
    };
  }

  function validarGrifo(distanciaVacioRef) {
    const grifo = Number(alturaGrifoInput);
    if (!Number.isFinite(grifo) || grifo < 0) {
      throw new Error('La altura del grifo debe ser un número mayor o igual a 0 cm.');
    }
    if (distanciaVacioRef && grifo >= distanciaVacioRef) {
      throw new Error(`La altura del grifo (${grifo} cm) debe ser menor que el fondo (${distanciaVacioRef} cm).`);
    }
    return Math.round(grifo * 10) / 10;
  }

  function validarCapacidad() {
    const capacidad = Number(capacidadInput);
    if (!Number.isFinite(capacidad) || capacidad <= 0) {
      throw new Error('La capacidad en litros debe ser un número mayor a 0.');
    }
    return Math.round(capacidad * 10) / 10;
  }

  function irAPaso(nuevoPaso) {
    if (guardando) return;
    if (nuevoPaso < 1 || nuevoPaso > 3) return;
    setErrorGuardar('');
    setOkPaso('');
    setPaso(nuevoPaso);
  }

  async function autocalibrarFondo() {
    if (!distanciaActual || distanciaActual <= MARGEN_LLENO_CM) return;

    const base = obtenerBaseActual();
    const distanciaVacio = Math.round(distanciaActual * 10) / 10;
    setGuardando(true);
    setErrorGuardar('');
    try {
      const grifoActual = base.alturaGrifo ?? CONFIG_TANQUE.alturaTuboDesdeBase;
      const alturaGrifoSegura = grifoActual < distanciaVacio ? grifoActual : 0;
      const capacidadSegura = base.capacidadLitros ?? CONFIG_TANQUE.capacidadLitros;

      const nueva = {
        distanciaVacio,
        distanciaLleno: MARGEN_LLENO_CM,
        alturaGrifo: alturaGrifoSegura,
        capacidadLitros: capacidadSegura,
      };
      await onGuardar(nueva);
      setCalibracionActual(nueva);
      setAlturaGrifoInput(String(alturaGrifoSegura));
      setOkPaso('calibracion');
      setGuardoAlgo(true);
    } catch (error) {
      console.error('No se pudo sincronizar la calibración:', error);
      const mensaje = error instanceof Error ? error.message : 'Comprueba la conexión e inténtalo de nuevo.';
      setErrorGuardar(`No se pudo sincronizar la calibración. ${mensaje}`);
    } finally {
      setGuardando(false);
    }
  }

  async function guardarGrifo() {
    const base = obtenerBaseActual();
    setGuardando(true);
    setErrorGuardar('');
    try {
      const alturaGrifo = validarGrifo(base.distanciaVacio);
      const nueva = {
        distanciaVacio: base.distanciaVacio,
        distanciaLleno: base.distanciaLleno,
        alturaGrifo,
        capacidadLitros: base.capacidadLitros ?? CONFIG_TANQUE.capacidadLitros,
      };
      await onGuardar(nueva);
      setCalibracionActual(nueva);
      setOkPaso('grifo');
      setGuardoAlgo(true);
    } catch (error) {
      console.error('No se pudo guardar la altura del grifo:', error);
      const mensaje = error instanceof Error ? error.message : 'Comprueba la conexión e inténtalo de nuevo.';
      setErrorGuardar(`No se pudo guardar en la base de datos. ${mensaje}`);
    } finally {
      setGuardando(false);
    }
  }

  async function guardarCapacidad() {
    const base = obtenerBaseActual();
    setGuardando(true);
    setErrorGuardar('');
    try {
      const capacidadLitros = validarCapacidad();
      const nueva = {
        distanciaVacio: base.distanciaVacio,
        distanciaLleno: base.distanciaLleno,
        alturaGrifo: base.alturaGrifo ?? CONFIG_TANQUE.alturaTuboDesdeBase,
        capacidadLitros,
      };
      await onGuardar(nueva);
      setCalibracionActual(nueva);
      setOkPaso('capacidad');
      setGuardoAlgo(true);
    } catch (error) {
      console.error('No se pudo guardar la capacidad:', error);
      const mensaje = error instanceof Error ? error.message : 'Comprueba la conexión e inténtalo de nuevo.';
      setErrorGuardar(`No se pudo guardar en la base de datos. ${mensaje}`);
    } finally {
      setGuardando(false);
    }
  }

  if (!abierto) return null;

  const maxBarra = Math.max(120, (distanciaActual || 100));
  const porcentajeBarra = distanciaActual ? Math.min(100, Math.round((distanciaActual / maxBarra) * 100)) : 0;
  const fondoActual = calibracionActual?.distanciaVacio ?? CONFIG_TANQUE.distanciaVacio;
  const grifoActual = calibracionActual?.alturaGrifo ?? CONFIG_TANQUE.alturaTuboDesdeBase;
  const capacidadActual = calibracionActual?.capacidadLitros ?? CONFIG_TANQUE.capacidadLitros;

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
              <h2 id="titulo-modal-calibracion" style={s.titulo}>
                {paso === 1
                  ? 'Calibración del Tanque'
                  : paso === 2
                    ? 'Altura del Grifo'
                    : 'Capacidad del Tanque'}
              </h2>
            </div>
          </div>
          <button style={s.btnX} onClick={onCerrar} aria-label="Cerrar modal">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>

        {/* Navegación independiente de 3 puntos sin texto */}
        <div style={s.dotsBar} role="tablist" aria-label="Secciones de configuración">
          <button
            type="button"
            onClick={() => irAPaso(paso - 1)}
            disabled={guardando || paso === 1}
            style={{ ...s.navArrowBtn, ...(paso === 1 ? s.navArrowDisabled : {}) }}
            aria-label="Sección anterior"
          >
            ‹
          </button>

          <div style={s.dotsTrack}>
            {[
              { num: 1, label: 'Calibrar fondo del tanque' },
              { num: 2, label: 'Altura del grifo' },
              { num: 3, label: 'Capacidad en litros' },
            ].map((item, idx) => {
              const activo = paso === item.num;
              return (
                <div key={item.num} style={s.dotGroup}>
                  {idx > 0 && <span style={s.dotLine} />}
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activo}
                    aria-label={item.label}
                    title={item.label}
                    onClick={() => irAPaso(item.num)}
                    disabled={guardando}
                    style={{
                      ...s.dotBtn,
                      ...(activo ? s.dotActivo : s.dotInactivo),
                    }}
                  />
                </div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => irAPaso(paso + 1)}
            disabled={guardando || paso === 3}
            style={{ ...s.navArrowBtn, ...(paso === 3 ? s.navArrowDisabled : {}) }}
            aria-label="Siguiente sección"
          >
            ›
          </button>
        </div>

        {paso === 1 && (
          <>
            <IlustracionCalibracion distanciaActual={distanciaActual} fondoGuardado={fondoActual} />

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
                <span>Fondo actual: {fondoActual} cm</span>
              </div>
            </div>

            {okPaso === 'calibracion' && (
              <div style={s.savedBanner} className="smartturril-modal-saved-banner">
                <span>✓ Fondo guardado en <strong>{fondoActual} cm</strong></span>
                <button type="button" onClick={() => irAPaso(2)} style={s.btnNextInline}>
                  Siguiente →
                </button>
              </div>
            )}

            {errorGuardar && <p role="alert" style={s.errorGuardar}>{errorGuardar}</p>}

            <div style={s.footer} className="smartturril-modal-footer">
              <button type="button" style={s.btnCancelar} className="smartturril-modal-btn-footer" onClick={onCerrar}>
                {guardoAlgo ? 'Cerrar' : 'Cancelar'}
              </button>
              <button
                type="button"
                style={{
                  ...s.btnCapturar,
                  ...(!distanciaActual || distanciaActual <= MARGEN_LLENO_CM || guardando ? s.btnDisabled : {}),
                  ...(okPaso === 'calibracion' ? s.btnOk : {})
                }}
                className="smartturril-modal-btn-footer"
                onClick={autocalibrarFondo}
                disabled={!distanciaActual || distanciaActual <= MARGEN_LLENO_CM || guardando}
              >
                {okPaso === 'calibracion' ? (
                  <span style={s.btnContent}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                    Fondo Guardado
                  </span>
                ) : guardando ? 'Sincronizando...' : 'Guardar como Vacío'}
              </button>
            </div>
          </>
        )}

        {paso === 2 && (
          <>
            <IlustracionGrifo alturaGrifo={alturaGrifoInput} />

            <div style={s.grifoBox}>
              <div style={s.inputCol}>
                <label htmlFor="altura-grifo-input" style={s.grifoLabel}>
                  Altura del grifo (cm desde el fondo)
                </label>
                <input
                  id="altura-grifo-input"
                  type="number"
                  min="0"
                  step="0.5"
                  value={alturaGrifoInput}
                  onChange={(e) => {
                    setAlturaGrifoInput(e.target.value);
                    if (okPaso === 'grifo') setOkPaso('');
                  }}
                  style={s.grifoInput}
                  disabled={guardando}
                />
              </div>
              <span style={s.grifoHint}>
                Se resta del fondo ({fondoActual} cm) para mostrar cuánta agua útil realmente puedes sacar.
              </span>
            </div>

            {okPaso === 'grifo' && (
              <div style={s.savedBanner} className="smartturril-modal-saved-banner">
                <span>✓ Grifo guardado en <strong>{grifoActual} cm</strong></span>
                <button type="button" onClick={() => irAPaso(3)} style={s.btnNextInline}>
                  Siguiente →
                </button>
              </div>
            )}

            {errorGuardar && <p role="alert" style={s.errorGuardar}>{errorGuardar}</p>}

            <div style={s.footer} className="smartturril-modal-footer">
              <button
                type="button"
                style={s.btnCancelar}
                className="smartturril-modal-btn-footer"
                onClick={onCerrar}
                disabled={guardando}
              >
                {guardoAlgo ? 'Cerrar' : 'Cancelar'}
              </button>
              <button
                type="button"
                style={{
                  ...s.btnCapturar,
                  ...(guardando ? s.btnDisabled : {}),
                  ...(okPaso === 'grifo' ? s.btnOk : {})
                }}
                className="smartturril-modal-btn-footer"
                onClick={guardarGrifo}
                disabled={guardando}
              >
                {okPaso === 'grifo' ? (
                  <span style={s.btnContent}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                    Grifo Guardado
                  </span>
                ) : guardando ? 'Guardando...' : 'Guardar Grifo'}
              </button>
            </div>
          </>
        )}

        {paso === 3 && (
          <>
            <IlustracionCapacidad capacidadLitros={capacidadInput} />

            <div style={s.grifoBox}>
              <div style={s.inputCol}>
                <label htmlFor="capacidad-litros-input" style={s.grifoLabel}>
                  Capacidad aproximada del tanque (Litros)
                </label>
                <input
                  id="capacidad-litros-input"
                  type="number"
                  min="0.5"
                  step="0.5"
                  value={capacidadInput}
                  onChange={(e) => {
                    setCapacidadInput(e.target.value);
                    if (okPaso === 'capacidad') setOkPaso('');
                  }}
                  style={s.grifoInput}
                  disabled={guardando}
                />
              </div>
              <span style={s.grifoHint}>
                Sirve para convertir el porcentaje medido en litros actuales y volumen útil disponible.
              </span>
            </div>

            <div style={s.calibracionGuardada} className="smartturril-modal-resumen">
              <div style={s.resumenChip}>
                <span style={s.resumenChipLabel}>Fondo</span>
                <strong style={s.resumenChipValue}>{fondoActual} cm</strong>
              </div>
              <div style={s.resumenChip}>
                <span style={s.resumenChipLabel}>Grifo</span>
                <strong style={s.resumenChipValue}>{grifoActual} cm</strong>
              </div>
              <div style={s.resumenChip}>
                <span style={s.resumenChipLabel}>Capacidad</span>
                <strong style={s.resumenChipValue}>{capacidadActual} L</strong>
              </div>
            </div>

            {okPaso === 'capacidad' && (
              <div style={s.savedBanner} className="smartturril-modal-saved-banner">
                <span>✓ Capacidad guardada en <strong>{capacidadActual} L</strong></span>
              </div>
            )}

            {errorGuardar && <p role="alert" style={s.errorGuardar}>{errorGuardar}</p>}

            <div style={s.footer} className="smartturril-modal-footer">
              <button
                type="button"
                style={s.btnCancelar}
                className="smartturril-modal-btn-footer"
                onClick={onCerrar}
                disabled={guardando}
              >
                {guardoAlgo ? 'Cerrar' : 'Cancelar'}
              </button>
              <button
                type="button"
                style={{
                  ...s.btnCapturar,
                  ...(guardando ? s.btnDisabled : {}),
                  ...(okPaso === 'capacidad' ? s.btnOk : {})
                }}
                className="smartturril-modal-btn-footer"
                onClick={guardarCapacidad}
                disabled={guardando}
              >
                {okPaso === 'capacidad' ? (
                  <span style={s.btnContent}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                    Capacidad Guardada
                  </span>
                ) : guardando ? 'Guardando...' : 'Guardar Capacidad'}
              </button>
            </div>
          </>
        )}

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
            .smartturril-modal-ilustracion-svg {
              max-height: 165px !important;
            }
            .smartturril-modal-valor-live {
              font-size: 1.12rem !important;
            }
            .smartturril-modal-saved-banner {
              flex-wrap: wrap;
              gap: 6px !important;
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
    maxWidth: '580px',
    maxHeight: 'calc(100dvh - 24px)',
    overflowY: 'auto',
    overscrollBehavior: 'contain',
    touchAction: 'pan-y',
    padding: '24px 28px',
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
  titulo: {
    margin: 0,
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
  dotsBar: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '10px',
    padding: '2px 0',
  },
  navArrowBtn: {
    width: '28px',
    height: '28px',
    borderRadius: '8px',
    border: '1px solid #cbd5e1',
    backgroundColor: '#f8fafc',
    color: '#0369a1',
    fontSize: '1.1rem',
    fontWeight: '700',
    lineHeight: 1,
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
  },
  navArrowDisabled: {
    opacity: 0.35,
    cursor: 'not-allowed',
  },
  dotsTrack: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotGroup: {
    display: 'flex',
    alignItems: 'center',
  },
  dotLine: {
    width: '24px',
    height: '2px',
    backgroundColor: '#e2e8f0',
    margin: '0 6px',
    borderRadius: '999px',
  },
  dotBtn: {
    height: '10px',
    padding: 0,
    border: 'none',
    borderRadius: '999px',
    cursor: 'pointer',
    transition: 'all 0.22s ease',
  },
  dotActivo: {
    width: '28px',
    backgroundColor: '#0284c7',
    boxShadow: '0 0 0 3px rgba(2, 132, 199, 0.16)',
  },
  dotInactivo: {
    width: '10px',
    backgroundColor: '#cbd5e1',
  },
  ilustracionBox: {
    width: '100%',
    background: 'linear-gradient(180deg, #f8fbff 0%, #e6f4fe 100%)',
    border: '1px solid #bae6fd',
    borderRadius: '14px',
    padding: '14px 16px',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
  },
  ilustracionSvg: {
    width: '100%',
    height: 'auto',
    maxHeight: '215px',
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
  savedBanner: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '8px',
    backgroundColor: '#f0fdf4',
    border: '1px solid #bbf7d0',
    borderRadius: '10px',
    padding: '9px 12px',
    fontSize: '0.82rem',
    color: '#166534',
  },
  btnNextInline: {
    background: 'none',
    border: 'none',
    padding: 0,
    color: '#0284c7',
    fontSize: '0.82rem',
    fontWeight: '800',
    cursor: 'pointer',
    whiteSpace: 'nowrap',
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
    gap: '10px',
  },
  inputCol: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
    minWidth: 0,
  },
  grifoLabel: {
    fontSize: '0.82rem',
    fontWeight: '700',
    color: '#1e293b',
    lineHeight: 1.25,
  },
  grifoInput: {
    width: '100%',
    padding: '9px 11px',
    borderRadius: '8px',
    border: '1.5px solid #94a3b8',
    fontSize: '0.95rem',
    fontWeight: '700',
    color: '#0f172a',
    backgroundColor: '#ffffff',
    outline: 'none',
    boxSizing: 'border-box',
  },
  grifoHint: {
    fontSize: '0.76rem',
    color: '#64748b',
    lineHeight: '1.35',
  },
  btnContent: { display: 'flex', alignItems: 'center', gap: '6px' },
  btnDisabled: { backgroundColor: '#94a3b8', background: '#94a3b8', cursor: 'not-allowed', boxShadow: 'none' },
  btnOk: { backgroundColor: '#10b981', background: '#10b981', cursor: 'default' },
};
