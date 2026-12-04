async function updateSensorData() {
  const sensorID = document.getElementById('sensorID').value;

  if (sensorID === '') {
    return;
  }

  const response = await fetch(`/sensor-data?sensorID=${sensorID}`);
  const sensorData = await response.json();
  const movementResponse = await fetch(`/last-movement?sensorID=${sensorID}`);
  const lastMovementData = await movementResponse.json();
  const lastMovementTime = lastMovementData.timestamp ? new Date(lastMovementData.timestamp) : null;
  
  if (sensorData.length === 0) {
    document.getElementById('sensorData').innerHTML = '<p>Não há dados disponíveis para este sensor.</p>';
    return;
  }

  const filteredData = sensorData.filter(data => data.id_sensor === parseInt(sensorID));

  if (filteredData.length === 0) {
    document.getElementById('sensorData').innerHTML = '<p>Não há dados disponíveis para este ID de sensor específico.</p>';
    return;
  }

  const latestData = filteredData[0];
  const utcTimestamp = latestData.timestamp;

  // Use a Date object to parse the UTC timestamp
  const date = new Date(utcTimestamp);
  
  // Adjust the time by adding one hour to represent UTC+1
  date.setHours(date.getHours() + 1);
  lastMovementTime.setHours(lastMovementTime.getHours() + 1);
    
  // Format the timestamp as a UTC+1 string
  const formattedTime = date.toISOString().replace('T', ' ').slice(0, 19) + ' (GMT+1)';
  const formattedLastMovementTime = lastMovementTime.toISOString().replace('T', ' ').slice(0, 19) + ' (GMT+1)';
    
  const dataHTML = `
    <h2>Dados do Sensor ${latestData.id_sensor}</h2>
    <ul>
      <li>Data e hora: ${formattedTime}</li>
      <li>Temperatura: ${latestData.temperature}°C</li>
      <li>Humidade: ${latestData.humidity}%</li>
      <li>Último Movimento: ${formattedLastMovementTime}</li>
    </ul>
  `;

  document.getElementById('sensorData').innerHTML = dataHTML;
}

window.onload = async () => {
  const response = await fetch('/sensor-ids');
  const sensorOptions = await response.text();
  document.getElementById('sensorID').innerHTML = sensorOptions;
  document.getElementById('sensorID').selectedIndex = -1;
};


