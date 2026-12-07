#include <Arduino.h>
#include <WiFi.h>
#include <PubSubClient.h>
#include <Preferences.h>

// 1. Configuración de Pines del Sensor HC-SR04 y LEDs
const int TRIG_PIN = 5;
const int ECHO_PIN = 18;

// Pines para los 4 LEDs indicadores (Semáforo de nivel)
const int LED_ROJO_PIN     = 23; // LED Rojo: 0% a 20% (Crítico Bajo)
const int LED_AMARILLO_PIN = 19; // LED Amarillo: 21% a 45% (Advertencia / Nivel Bajo)
const int LED_VERDE_PIN    = 22; // LED Verde: 46% a 80% (Nivel Óptimo / Normal)
const int LED_AZUL_PIN     = 21; // LED Azul: 81% a 100% (Tanque Lleno / Máximo)

// 2. Calibración del Tanque — HU-06
//    Medir con regla desde el sensor hasta la base interior del contenedor.
//    DISTANCIA_VACIO_CM : distancia (cm) al fondo cuando el tanque está completamente vacío.
//    DISTANCIA_LLENO_CM : distancia (cm) al agua en el punto de llenado máximo permitido.
//                         DEBE ser >= 3–5 cm para respetar el punto ciego del HC-SR04.
float DISTANCIA_VACIO_CM = 22.3; // ← Fondo real del prototipo vacío (cm)
float DISTANCIA_LLENO_CM = 3.0;  // ← Nivel máximo permitido (mín. 3–5 cm desde el sensor)
float ALTURA_GRIFO_CM    = 5.3;  // ← Altura de la toma de salida desde el fondo (cm)

// ============================================================
// 3. Credenciales de Red y Broker MQTT (AWS)
//    *** CAMBIA ESTOS VALORES A TU RED REAL ***
// ============================================================
const char* WIFI_SSID     = "NOMBRE_DE_TU_HOTSPOT";  // Ej: "Mi Red"
const char* WIFI_PASSWORD = "CLAVE_DE_TU_HOTSPOT";   // Contraseña del hotspot
const char* MQTT_BROKER   = "3.133.150.226";          // IP pública de tu servidor AWS
const int   MQTT_PORT     = 1883;
const char* MQTT_TOPIC        = "smartturril/tanque01/nivel";
const char* MQTT_CONFIG_TOPIC = "smartturril/tanque01/config";

WiFiClient espClient;
PubSubClient client(espClient);
Preferences prefs;

// Extrae un valor numérico de un JSON plano sin librerías externas
float extraerNumeroJson(const String& json, const char* clave, float valorActual) {
  String patron = String("\"") + clave + "\":";
  int idx = json.indexOf(patron);
  if (idx < 0) return valorActual;
  int start = idx + patron.length();
  while (start < (int)json.length() && (json[start] == ' ' || json[start] == '\t')) {
    start++;
  }
  int end = start;
  while (end < (int)json.length() && (isDigit(json[end]) || json[end] == '.' || json[end] == '-')) {
    end++;
  }
  if (end == start) return valorActual;
  return json.substring(start, end).toFloat();
}

void cargarCalibracionLocal() {
  prefs.begin("smartturril", true);
  DISTANCIA_VACIO_CM = prefs.getFloat("vacio", DISTANCIA_VACIO_CM);
  DISTANCIA_LLENO_CM = prefs.getFloat("lleno", DISTANCIA_LLENO_CM);
  ALTURA_GRIFO_CM    = prefs.getFloat("grifo", ALTURA_GRIFO_CM);
  prefs.end();
}

void guardarCalibracionLocal() {
  prefs.begin("smartturril", false);
  prefs.putFloat("vacio", DISTANCIA_VACIO_CM);
  prefs.putFloat("lleno", DISTANCIA_LLENO_CM);
  prefs.putFloat("grifo", ALTURA_GRIFO_CM);
  prefs.end();
}

void onMqttMessage(char* topic, byte* payload, unsigned int length) {
  if (strcmp(topic, MQTT_CONFIG_TOPIC) != 0) return;

  String json;
  json.reserve(length + 1);
  for (unsigned int i = 0; i < length; i++) {
    json += (char)payload[i];
  }

  float nuevoVacio = extraerNumeroJson(json, "distanciaVacio", DISTANCIA_VACIO_CM);
  float nuevoLleno = extraerNumeroJson(json, "distanciaLleno", DISTANCIA_LLENO_CM);
  float nuevoGrifo = extraerNumeroJson(json, "alturaGrifo", ALTURA_GRIFO_CM);

  if (nuevoVacio > nuevoLleno && nuevoLleno >= 0.0f && nuevoGrifo >= 0.0f && nuevoGrifo < nuevoVacio) {
    DISTANCIA_VACIO_CM = nuevoVacio;
    DISTANCIA_LLENO_CM = nuevoLleno;
    ALTURA_GRIFO_CM    = nuevoGrifo;
    guardarCalibracionLocal();

    Serial.print("[CONFIG] Calibración sincronizada desde web -> Vacio: ");
    Serial.print(DISTANCIA_VACIO_CM, 1);
    Serial.print(" cm | Lleno: ");
    Serial.print(DISTANCIA_LLENO_CM, 1);
    Serial.print(" cm | Grifo: ");
    Serial.print(ALTURA_GRIFO_CM, 1);
    Serial.println(" cm");
  }
}

// Función para conectar a la red WiFi
void setupWiFi() {
  delay(10);
  Serial.println();
  Serial.print("Conectando a WiFi: ");
  Serial.println(WIFI_SSID);

  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);

  int intentos = 0;
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
    intentos++;
    if (intentos > 40) {  // 20 segundos de timeout
      Serial.println("\n[ERROR] No se pudo conectar al WiFi. Reiniciando...");
      ESP.restart();
    }
  }

  Serial.println("\n¡WiFi Conectado con exito!");
  Serial.print("IP asignada: ");
  Serial.println(WiFi.localIP());
  Serial.print("Signal (RSSI): ");
  Serial.print(WiFi.RSSI());
  Serial.println(" dBm");
}

// Función para conectar o reconectar al servidor MQTT
void reconnectMQTT() {
  while (!client.connected()) {
    Serial.print("Conectando al Broker MQTT en AWS (");
    Serial.print(MQTT_BROKER);
    Serial.print(")... ");

    // Crear un ID de cliente único usando la MAC del ESP32
    String clientId = "ESP32_SmartTurril_";
    clientId += WiFi.macAddress();
    clientId.replace(":", "");

    if (client.connect(clientId.c_str())) {
      Serial.println("¡CONECTADO al broker MQTT!");
      client.subscribe(MQTT_CONFIG_TOPIC);
      Serial.print("Suscrito a configuración: ");
      Serial.println(MQTT_CONFIG_TOPIC);
    } else {
      Serial.print("[ERROR] rc=");
      Serial.print(client.state());
      Serial.println(" | Reintentando en 5 segundos...");
      delay(5000);
    }
  }
}

// Función auxiliar: toma una lectura individual con el sensor HC-SR04
float leerPulsoCm() {
  // Asegurar LOW antes de disparar
  digitalWrite(TRIG_PIN, LOW);
  delayMicroseconds(5);

  // Pulso de disparo de 10 microsegundos
  digitalWrite(TRIG_PIN, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG_PIN, LOW);

  // Esperar el eco (timeout 30ms ≈ 5 metros max)
  unsigned long duracion = pulseIn(ECHO_PIN, HIGH, 30000);

  if (duracion == 0) {
    return -1.0;  // Sin eco = objeto fuera de rango
  }

  // distancia = (duracion * 0.0343 cm/µs) / 2
  return duracion * 0.0343 / 2.0;
}

// Función para medir distancia filtrada (mediana de 5 lecturas para evitar saltos de 25-27 cm)
float medirDistancia() {
  const int MUESTRAS = 5;
  float lecturas[MUESTRAS];
  int validas = 0;

  for (int i = 0; i < MUESTRAS; i++) {
    float d = leerPulsoCm();
    if (d > 0) {
      lecturas[validas++] = d;
    }
    delay(30);
  }

  if (validas == 0) {
    return -1.0;
  }

  // Ordenar lecturas válidas (burbuja simple para 5 elementos)
  for (int i = 0; i < validas - 1; i++) {
    for (int j = i + 1; j < validas; j++) {
      if (lecturas[j] < lecturas[i]) {
        float tmp = lecturas[i];
        lecturas[i] = lecturas[j];
        lecturas[j] = tmp;
      }
    }
  }

  // Devolver la mediana
  return lecturas[validas / 2];
}

// Función para calcular porcentaje de llenado — HU-06
// Mapea la distancia leída dentro del rango [DISTANCIA_VACIO_CM, DISTANCIA_LLENO_CM]
// y aplica clamping estricto: nunca < 0% ni > 100%.
int calcularNivel(float distancia) {
  // Distancia grande → tanque vacío (0%) | Distancia pequeña → tanque lleno (100%)
  float rango = DISTANCIA_VACIO_CM - DISTANCIA_LLENO_CM;
  float porcentaje = (DISTANCIA_VACIO_CM - distancia) / rango * 100.0;

  // Clamping: evita valores negativos (por debajo del vacío) o > 100% (desbordamiento)
  porcentaje = constrain(porcentaje, 0.0, 100.0);
  return (int)round(porcentaje);
}

// Función para calcular porcentaje útil por encima del grifo
int calcularNivelUtil(float distancia) {
  float alturaAguaDesdeBase = max(0.0f, DISTANCIA_VACIO_CM - distancia);
  float alturaUtilTotal = max(1.0f, DISTANCIA_VACIO_CM - ALTURA_GRIFO_CM);
  if (alturaAguaDesdeBase <= ALTURA_GRIFO_CM) {
    return 0;
  }
  float pctUtil = ((alturaAguaDesdeBase - ALTURA_GRIFO_CM) / alturaUtilTotal) * 100.0;
  pctUtil = constrain(pctUtil, 0.0, 100.0);
  return (int)round(pctUtil);
}

// Función para controlar los 4 LEDs según el nivel útil sobre el grifo (Semáforo de 4 Estados)
void actualizarLeds(int nivelUtil) {
  // Apagar todos primero para garantizar que solo uno esté encendido
  digitalWrite(LED_ROJO_PIN, LOW);
  digitalWrite(LED_AMARILLO_PIN, LOW);
  digitalWrite(LED_VERDE_PIN, LOW);
  digitalWrite(LED_AZUL_PIN, LOW);

  if (nivelUtil <= 20) {
    // 0% a 20% útil sobre el grifo: Crítico Bajo (Rojo)
    digitalWrite(LED_ROJO_PIN, HIGH);
  } else if (nivelUtil <= 45) {
    // 21% a 45% útil: Nivel Bajo / Advertencia (Amarillo)
    digitalWrite(LED_AMARILLO_PIN, HIGH);
  } else if (nivelUtil <= 80) {
    // 46% a 80% útil: Nivel Óptimo / Normal (Verde)
    digitalWrite(LED_VERDE_PIN, HIGH);
  } else {
    // 81% a 100% útil: Tanque Lleno / Máximo (Azul)
    digitalWrite(LED_AZUL_PIN, HIGH);
  }
}

void setup() {
  Serial.begin(115200);
  delay(1000);

  // Cargar última calibración sincronizada desde flash (si existe)
  cargarCalibracionLocal();

  Serial.println("======================================");
  Serial.println("  SmartTurril - Hardware Real v1.2   ");
  Serial.println("  Calibración dinámica vía MQTT       ");
  Serial.println("======================================");
  Serial.print("  Vacío  (0%):  >= "); Serial.print(DISTANCIA_VACIO_CM); Serial.println(" cm");
  Serial.print("  Lleno (100%): <= "); Serial.print(DISTANCIA_LLENO_CM); Serial.println(" cm");
  Serial.print("  Grifo (toma):    "); Serial.print(ALTURA_GRIFO_CM);    Serial.println(" cm");
  Serial.println("======================================");

  pinMode(TRIG_PIN, OUTPUT);
  pinMode(ECHO_PIN, INPUT);
  digitalWrite(TRIG_PIN, LOW);

  // Configuración de pines de los 4 LEDs
  pinMode(LED_ROJO_PIN, OUTPUT);
  pinMode(LED_AMARILLO_PIN, OUTPUT);
  pinMode(LED_VERDE_PIN, OUTPUT);
  pinMode(LED_AZUL_PIN, OUTPUT);
  digitalWrite(LED_ROJO_PIN, LOW);
  digitalWrite(LED_AMARILLO_PIN, LOW);
  digitalWrite(LED_VERDE_PIN, LOW);
  digitalWrite(LED_AZUL_PIN, LOW);

  setupWiFi();

  client.setServer(MQTT_BROKER, MQTT_PORT);
  client.setCallback(onMqttMessage);
  client.setKeepAlive(60);

  Serial.println("Sistema listo. Iniciando monitoreo...\n");
}

void loop() {
  // Mantener conexión MQTT activa
  if (!client.connected()) {
    reconnectMQTT();
  }
  client.loop();

  float distancia = medirDistancia();

  if (distancia < 0) {
    Serial.println("[SENSOR] Error: No se recibio eco. Verifica el cableado.");
  } else {
    int nivel = calcularNivel(distancia);
    int nivelUtil = calcularNivelUtil(distancia);

    // Actualizar estado de LEDs físicos según el nivel útil sobre el grifo
    actualizarLeds(nivelUtil);

    // ==============================================================
    // HU 5 - Fase 1: Payload con distancia BRUTA en cm
    // Formato: {"distancia_cm": 12.3, "nivel": 88}
    // ==============================================================
    String payload = "{\"distancia_cm\":" + String(distancia, 1) +
                     ",\"nivel\":" + String(nivel) + "}";

    Serial.print("[SENSOR] Distancia: ");
    Serial.print(distancia, 1);
    Serial.print(" cm | Nivel: ");
    Serial.print(nivel);
    Serial.print("% | Util: ");
    Serial.print(nivelUtil);
    Serial.print("% | Payload: ");
    Serial.println(payload);

    // Publicar al broker MQTT en AWS
    bool ok = client.publish(MQTT_TOPIC, payload.c_str());
    if (ok) {
      Serial.println("[MQTT]   Publicado en AWS OK");
    } else {
      Serial.println("[MQTT]   Error al publicar. Reconectando...");
    }
  }

  Serial.println("---");
  delay(3000);  // Publica cada 3 segundos
}