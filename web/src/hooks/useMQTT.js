'use client'
import { useEffect, useState, useRef, useCallback } from 'react'
import mqtt from 'mqtt'

export default function useMQTT() {
  const brokerUrl = process.env.NEXT_PUBLIC_MQTT_BROKER_URL
  const topic = process.env.NEXT_PUBLIC_MQTT_TOPIC

  const [nivel, setNivel] = useState(0)
  const [distanciaCm, setDistanciaCm] = useState(null)
  const [status, setStatus] = useState(
    !brokerUrl || !topic ? 'Configuración incompleta' : 'Desconectado'
  )
  const clientRef = useRef(null)

  useEffect(() => {
    if (!brokerUrl || !topic) {
      console.warn('Faltan variables de entorno MQTT')
      return
    }

    const clientId = `dashboard_${Math.random().toString(16).substring(2, 8)}`

    try {
      const client = mqtt.connect(brokerUrl, {
        clientId,
        clean: true,
        reconnectPeriod: 5000,
        connectTimeout: 10000,
        keepalive: 30
      })

      clientRef.current = client

      client.on('connect', () => {
        console.log('[MQTT] Conectado al broker')
        setStatus('Conectado')
        client.subscribe(topic, { qos: 0 }, (err) => {
          if (err) console.error('[MQTT] Error al suscribirse:', err)
        })
      })

      client.on('message', (receivedTopic, message) => {
        if (receivedTopic === topic) {
          try {
            const data = JSON.parse(message.toString())
            if (typeof data.nivel === 'number') {
              console.log('[MQTT] Nivel recibido:', data.nivel)
              setNivel(data.nivel)
            }
            if (typeof data.distancia_cm === 'number') {
              setDistanciaCm(data.distancia_cm)
            }
          } catch (e) {
            console.error('[MQTT] Error al parsear mensaje:', e)
          }
        }
      })

      client.on('error', (err) => {
        console.error('[MQTT] Error:', err)
        setStatus('Error de conexión')
      })

      client.on('offline', () => setStatus('Desconectado'))
      client.on('reconnect', () => setStatus('Reconectando'))
    } catch (error) {
      console.error('[MQTT] Error al crear cliente:', error)
      queueMicrotask(() => setStatus('Error inicializando'))
    }

    return () => {
      if (clientRef.current) {
        clientRef.current.end(true)
      }
    }
  }, [brokerUrl, topic])

  const publicarConfiguracion = useCallback((calibracion) => {
    const client = clientRef.current
    if (!client || !client.connected || !calibracion) return false

    const configTopic = topic ? `${topic.replace(/\/nivel$/, '')}/config` : 'smartturril/tanque01/config'
    const payload = JSON.stringify({
      distanciaVacio: calibracion.distanciaVacio,
      distanciaLleno: calibracion.distanciaLleno,
      alturaGrifo: calibracion.alturaGrifo ?? 0,
    })

    client.publish(configTopic, payload, { qos: 1, retain: true }, (err) => {
      if (err) {
        console.error('[MQTT] Error publicando configuración:', err)
      } else {
        console.log('[MQTT] Configuración publicada al ESP32:', payload)
      }
    })
    return true
  }, [topic])

  return { nivel, distanciaCm, status, publicarConfiguracion }
}
