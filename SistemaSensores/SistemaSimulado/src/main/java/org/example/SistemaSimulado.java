package org.example;

import com.google.gson.JsonObject;
import org.eclipse.paho.client.mqttv3.MqttClient;
import org.eclipse.paho.client.mqttv3.MqttConnectOptions;
import org.eclipse.paho.client.mqttv3.MqttException;
import org.eclipse.paho.client.mqttv3.MqttMessage;
import org.eclipse.paho.client.mqttv3.persist.MemoryPersistence;
import java.io.BufferedReader;
import java.io.FileReader;
import java.io.IOException;
import java.util.Random;

public class SistemaSimulado implements Runnable {
    private final String brokerUrl;
    private final String clientId;
    private final String topic;
    private final String csvFile = "C:\\Users\\alexa\\Desktop\\PIT\\Codigos\\Base de Dados\\amostras.csv"; // Substitua pelo caminho do seu arquivo CSV
    private Random random = new Random();
    private BufferedReader br;
    public SistemaSimulado(String brokerUrl, String clientId, String topic) {
        this.brokerUrl = brokerUrl;
        this.clientId = clientId;
        this.topic = topic;
        openCsvFile(); // Open the CSV file and initialize BufferedReader
    }


    @Override
    public void run() {
        try {
            MqttClient client = new MqttClient(brokerUrl, clientId, new MemoryPersistence());
            MqttConnectOptions connOpts = new MqttConnectOptions();
            connOpts.setCleanSession(true);
            client.connect(connOpts);

            long lastSensorDataTimestamp = 0;
            long lastMotionAlertTimestamp = System.currentTimeMillis();
            int motionAlertInterval = getRandomMotionAlertInterval();
            System.out.println("Tempo de envio da alerta de movimento do Sensor " + clientId + ": " +motionAlertInterval + "s");

            while (!Thread.currentThread().isInterrupted()) {
                long currentTime = System.currentTimeMillis();

                // Publish sensor data every 15 seconds
                if (currentTime - lastSensorDataTimestamp >= 15000) {
                    readCsvAndPublishData(client);
                    lastSensorDataTimestamp = currentTime;
                }

                // Publish motion alert at random intervals between 2 and 20 seconds
                if (currentTime - lastMotionAlertTimestamp >= motionAlertInterval) {
                    publishMotionAlert(client);
                    lastMotionAlertTimestamp = currentTime;
                    //motionAlertInterval = getRandomMotionAlertInterval();
                }

                Thread.sleep(500); // Check every 500ms
            }
        } catch (MqttException | InterruptedException e) {
            e.printStackTrace();
        }
    }
    private void readCsvAndPublishData(MqttClient client) {
        String line = "";
        String cvsSplitBy = ","; // Delimitador usado no arquivo CSV
        try{
            if ((line = br.readLine()) != null) {
                String[] sensorDataStr = line.split(cvsSplitBy);

                SensorData data = new SensorData(
                        Integer.parseInt(clientId), // id_sensor
                        Double.parseDouble(sensorDataStr[2]), // temperatura
                        Double.parseDouble(sensorDataStr[3])// humidade
                );

                JsonObject json = new JsonObject();
                json.addProperty("id_sensor", data.id_sensor);
                json.addProperty("temperature", data.temperature);
                json.addProperty("humidity", data.humidity);

                String payload = json.toString();
                MqttMessage message = new MqttMessage(payload.getBytes());
                message.setQos(2);
                client.publish(topic, message);

            }else{
                resetCsvFile();
            }
        } catch (IOException  | MqttException e) {
            e.printStackTrace();
        }
    }


    private void publishMotionAlert(MqttClient client) throws MqttException {
        JsonObject json = new JsonObject();
        json.addProperty("id_sensor", Integer.parseInt(clientId));
        json.addProperty("motionDetected", true);

        String payload = json.toString();
        MqttMessage message = new MqttMessage(payload.getBytes());
        message.setQos(2);
        client.publish(topic, message);

        System.out.println("Alerta de movimento publicado pelo Sensor " + clientId +".");
    }

    private int getRandomMotionAlertInterval() {
        return (random.nextInt(19) + 2) * 1000; // Random time between 2 and 20 seconds in milliseconds
    }

    private void openCsvFile() {
        try {
            this.br = new BufferedReader(new FileReader(csvFile));
            this.br.readLine(); // Skip the header line if present
        } catch (IOException e) {
            e.printStackTrace();
        }
    }

    private void resetCsvFile() {
        try {
            if (br != null) {
                br.close(); // Close the current reader
            }
            openCsvFile(); // Reinitialize BufferedReader to restart from the beginning of the file
        } catch (IOException e) {
            e.printStackTrace();
        }
    }

    // A classe SensorData permanece a mesma
    private static class SensorData {
        int id_sensor;
        double temperature;
        double humidity;

        public SensorData(int id, double temperature, double humidity) {
            this.id_sensor = id;
            this.temperature = temperature;
            this.humidity = humidity;
        }
    }
}
