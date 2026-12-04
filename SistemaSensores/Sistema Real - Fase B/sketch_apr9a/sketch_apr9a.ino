// Inclui as bibliotecas necessárias
#include <dht11.h> // Biblioteca para o sensor DHT11
#include "ThingSpeak.h" // Biblioteca para enviar dados para o ThingSpeak
#include <WiFi.h> // Biblioteca para conectar ao WiFi
#include "time.h" // Biblioteca para funções relacionadas ao tempo (millis)
#include <PubSubClient.h>
#include <ArduinoJson.h>


// Define os pinos utilizados no projeto
#define DHT11PIN 14 //Pino de ligação de dados DHT11
#define PIR_PIN 33 //Pino de ligação de dados HC-SR501 (PIR)
#define LED_DHT_PIN 27 // Pino de ativação led temperatura
#define LED_HC_PIN 26  // Luz ativada pelo sensor de movimento
#define PIN_RELAY_1  32 // Pino que conecta ao pino IN1 (Controlo da ventoinha) do módulo 1 do relé
#define PIN_RELAY_2  13 // Pino que conecta ao pino IN2 (Controlo da Resistência de aquecimento) do módulo 2 do relé

// Configurações da rede WiFi
const char* ssid     = "NOS-4A24_EXT"; //nome da rede
const char* password = "MLCM4KYS"; //password

const char* mqtt_broker = "192.168.1.115";
const char* topic = "esp32/dados";
const int mqtt_port = 1883;

WiFiClient  espClient; // Cliente WiFi para a comunicação de rede
PubSubClient client(espClient);
// Identificação e chave de API do canal ThingSpeak
unsigned long channel = 2439278; //id canal
const char * apiKey = "3ROMYB18K3E3QKQK"; //api canal

// Variáveis para controle de estados e tempo
bool motionState = false; // Estado inicial de detecção de movimento
bool lastState=false; // Estado inicial e anterior do sensor de movimento
unsigned long previousMillis = 0; // Armazena o momento da última leitura
const long interval =2000; // Intervalo de tempo entre leituras (2 segundos)
long Te= 20000; // Intervalo de tempo para enviar dados ao ThingSpeak (20 segundos)
unsigned long startMillis; // Momento de início do programa
unsigned long lastSendTime = 0; // Momento da última vez que os dados foram enviados para o thingspeak
int id=0;


// Objeto do sensor DHT11
dht11 DHT11;

// Função chamada quando o movimento é detectado
void IRAM_ATTR detectsMotion() {
  motionState = true; // Indica que movimento foi detectado
}

// Imprime o tempo local atual no formato YYYY-MM-DD HH:MM:SS
void printLocalTime() {
  struct tm timeinfo; // Estrutura para armazenar informações de tempo
  if (!getLocalTime(&timeinfo)) { // Tenta obter o tempo local
    Serial.println("Falha ao obter tempo"); // Falha na obtenção do tempo
    return;
  }
  char buffer[26]; // Buffer para formatar a string de tempo
  strftime(buffer, sizeof(buffer), "%Y-%m-%d %H:%M:%S", &timeinfo); //formata os parametros no buffer
  Serial.print(buffer); // Imprime o tempo formatado
}

// Configura a sincronização de tempo via NTP
void configTimeNTP() {
  const char* ntpServer = "pool.ntp.org"; // Servidor NTP
  const long  gmtOffset_sec = 3600; // Offset de fuso horário em segundos
  const int   daylightOffset_sec = 0; // Offset de horário de verão

  
  configTime(gmtOffset_sec, daylightOffset_sec, ntpServer); // Configura o servidor NTP e o offset de tempo
  Serial.println("A Aguardar Sincronização");
  Serial.println("Tempo Sincronizado");
  printLocalTime(); // Imprime o tempo sincronizado
}

// Configuração inicial do programa
void setup() {
  Serial.begin(9600); // Inicia a comunicação serial

  // Configura os pinos como saída
  pinMode(LED_DHT_PIN, OUTPUT);
  pinMode(LED_HC_PIN, OUTPUT);
  pinMode(PIN_RELAY_1, OUTPUT);
  pinMode(PIN_RELAY_2, OUTPUT);

  // Configura o pino do sensor PIR como entrada e ativa a interrupção
  pinMode(PIR_PIN, INPUT);
  attachInterrupt(digitalPinToInterrupt(PIR_PIN), detectsMotion, RISING);

  // Inicia a conexão WiFi
  WiFi.mode(WIFI_STA);
  WiFi.begin(ssid, password);
  
  // Aguarda a conexão ao WiFi
  while (WiFi.status() != WL_CONNECTED) {
    delay(1000);
    Serial.println("A conectar ao WiFi..");
  }
  Serial.println("Conectado!");

  client.setServer(mqtt_broker, mqtt_port);
  client.setKeepAlive(45);

  while (!client.connected()) {
    String clientId = "ESP32Client-";
    clientId += String(random(0xffff), HEX);
    if (client.connect(clientId.c_str())) {
      Serial.print("Conectado. Publicar para: ");
      Serial.println(topic);
    } else {
      Serial.print("Falha na conexão ao MQTT. Estado=");
      Serial.println(client.state());
    }
  }
  
  // Configura o NTP para sincronização de tempo
  configTimeNTP();
  // Armazena o momento de início do programa
  startMillis = millis();
}

// Loop principal do programa
void loop() {
  // Calcula o tempo decorrido desde o início do programa
  unsigned long currentMillis = millis() - startMillis;
  // Verifica se foi detectado movimento e se o estado anterior era diferente, caso seja igual não irá entrar no if pois significa que o sensor PIR ainda estava ativo desde a ultima leitura.
  if(motionState && lastState==false){
    Serial.print(currentMillis); // Imprime o momento atual em milissegundos
    Serial.print(" Sensor PIR: ");
    Serial.println("Detetado Movimento!"); // Indica detecção de movimento

    StaticJsonDocument<100> doc;
    doc["id"]=id;
    doc["motionDetected"] = true;

    char jsonBuffer[512];
    serializeJson(doc, jsonBuffer);

    // Immediately publish the motion detection message
    if (client.publish(topic, jsonBuffer)) {
      Serial.println("Alerta de movimento publicado.");
    } else {
      Serial.println("Falha ao publicar alerta de movimento.");
    }

    
     // Incrementa o contador de detecções de movimento
    digitalWrite(LED_HC_PIN, HIGH); // Aciona o LED associado ao sensor PIR
    motionState=false; // Reseta o estado de detecção de movimento
    lastState=true; // Atualiza o último estado
  }

  // Verifica se o intervalo definido passou para realizar uma nova leitura
  if(currentMillis - previousMillis >= interval || currentMillis == 0){
    previousMillis = currentMillis; // Atualiza o momento da última leitura
    
    
    int chk = DHT11.read(DHT11PIN); // Realiza a leitura do sensor DHT11
    float temperatura = ((float)DHT11.temperature); // Lê a temperatura
    float humidade = ((float)DHT11.humidity); // Lê a humidade
    Serial.print(currentMillis); // Imprime o momento atual
    Serial.print(" | "); //divisor para estética no output

    // Imprime os valores de humidade e temperatura
    Serial.print("Humididade (%): ");
    Serial.print(humidade, 1);
    Serial.print(" | Temperatura  (°C): ");
    Serial.println(temperatura, 1);

    // Verifica os valores de temperatura e aciona os relés e os LEDs conforme necessário
    if(temperatura <= 22){
      // Temperatura baixa: aciona o LED do DHT11 e o relé 1
      digitalWrite(LED_DHT_PIN, HIGH); // Aciona o LED do DHT11
      digitalWrite(PIN_RELAY_1, HIGH); // Aciona o relé 1
      digitalWrite(PIN_RELAY_2, LOW); // Desativa o relé 2
    }else if(temperatura >= 28){
      // Temperatura alta: aciona o LED do DHT11 e o relé 2
      digitalWrite(LED_DHT_PIN, HIGH); // Aciona o LED do DHT11
      digitalWrite(PIN_RELAY_1, LOW); // Desativa o relé 1
      digitalWrite(PIN_RELAY_2, HIGH); // Aciona o relé 2
    }else{
      // Temperatura dentro do intervalo: desativa o LED do DHT11 e mantém os relés acionados
      digitalWrite(LED_DHT_PIN, LOW); // Desativa o LED do DHT11
      digitalWrite(PIN_RELAY_1, HIGH); // Mantém o relé 1 acionado
      digitalWrite(PIN_RELAY_2, HIGH); // Mantém o relé 2 acionado
    }
    lastState=false; // Reseta o último estado
    digitalWrite(LED_HC_PIN, LOW); // Desativa o LED do sensor PIR

    // Envia os dados para o ThingSpeak se o intervalo definido passou
      if (currentMillis - lastSendTime >= Te) {
        // Create a JSON object for data
        StaticJsonDocument<200> doc;
        doc["id_sensor"]=id;
        doc["temperature"] = temperatura;
        doc["humidity"] = humidade;

        // Serialize JSON object to a string
        char jsonBuffer[512];
        serializeJson(doc, jsonBuffer);

        // Publish the JSON string to the MQTT topic
        if(client.publish(topic, jsonBuffer)){
            Serial.println("Dados publicados no tópico MQTT.");
        } else {
            Serial.println("Falha ao publicar dados.");
        }

        lastSendTime = currentMillis; // Update last send time
      }
  }
}