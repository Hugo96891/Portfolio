package org.example;

import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        String broker = "tcp://192.168.1.115:1883";
        String topic = "esp32/dados";

        // Creating a Scanner object to get user input
        Scanner scanner = new Scanner(System.in);

        // Asking the user to input the sensor ID
        System.out.print("Enter the sensor ID: ");
        String sensorId = scanner.nextLine();

        // Creating and starting the simulated system with the user-provided sensor ID
        Thread system1 = new Thread(new SistemaSimulado(broker, sensorId, topic));
        system1.start();

        // Closing the scanner object
        scanner.close();
    }
}
