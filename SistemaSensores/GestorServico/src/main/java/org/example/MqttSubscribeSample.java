package org.example;

import com.google.gson.Gson;
import com.google.gson.JsonSyntaxException;
import org.eclipse.paho.client.mqttv3.IMqttDeliveryToken;
import org.eclipse.paho.client.mqttv3.MqttCallback;
import org.eclipse.paho.client.mqttv3.MqttClient;
import org.eclipse.paho.client.mqttv3.MqttConnectOptions;
import org.eclipse.paho.client.mqttv3.MqttException;
import org.eclipse.paho.client.mqttv3.MqttMessage;

public class MqttSubscribeSample {

    public static void main(String[] args) {
        String broker       = "tcp://192.168.1.115:1883";
        String clientId     = "JavaClient";
        String topic        = "esp32/dados";

        try {
            MqttClient sampleClient = new MqttClient(broker, clientId);
            MqttConnectOptions connOpts = new MqttConnectOptions();
            connOpts.setCleanSession(true);
            System.out.println("A conectar ao Broker MQTT: " + broker);
            sampleClient.connect(connOpts);
            System.out.println("Conectado");

            sampleClient.setCallback(new MqttCallback() {
                public void messageArrived(String topic, MqttMessage message) throws Exception {
                    String payload = new String(message.getPayload());
                    System.out.println("Mensagem recebida [" + topic + "] : " + payload);

                    // Attempt to parse the message as sensor data
                    try {
                        Gson gson = new Gson();
                        if (payload.contains("temperature") && payload.contains("humidity")) {
                            // It's a sensor data message
                            SensorData data = gson.fromJson(payload, SensorData.class);

                            System.out.println("Id Sensor: " + data.id_sensor);
                            System.out.println("Temperatura: " + data.temperature + "°C");
                            System.out.println("Humidade: " + data.humidity + "%");

                            // Insert sensor data into database
                            DatabaseHelper.insertSensorData(data.id_sensor, data.temperature, data.humidity);
                        } else if (payload.contains("motionDetected")) {
                            // It's a motion detection message
                            MotionDetection motion = gson.fromJson(payload, MotionDetection.class);

                            System.out.println("Alerta de Movimento: " + motion.motionDetected);

                            DatabaseHelper.insertMovimento(motion.id_sensor);
                        }
                    } catch (JsonSyntaxException e) {
                        System.out.println("Message could not be parsed as JSON.");
                    }
                }



                public void connectionLost(Throwable cause) {
                    System.out.println("Connection lost! " + cause.getMessage());
                }

                public void deliveryComplete(IMqttDeliveryToken token) {
                    // Not used in this example
                }
            });

            System.out.println("A subscrever o tópico \"" + topic + "\"");
            sampleClient.subscribe(topic);

        } catch(MqttException me) {
            System.out.println("reason " + me.getReasonCode());
            System.out.println("msg " + me.getMessage());
            System.out.println("loc " + me.getLocalizedMessage());
            System.out.println("cause " + me.getCause());
            System.out.println("excep " + me);
            me.printStackTrace();
        }
    }

    private static class SensorData {
        int id_sensor;
        double temperature;
        double humidity;
    }

    private static class MotionDetection {
        int id_sensor;
        boolean motionDetected;
    }
}
