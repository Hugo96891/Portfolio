document.addEventListener('DOMContentLoaded', async () => {
    const fetchData = async (url) => {
        try {
            console.log(`Fetching data from ${url}`); // Log the URL being requested
            const response = await fetch(url);
            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
            const data = await response.json();
            console.log('Data received:', data); // Log the data received
            return data;
        } catch (error) {
            console.error("Fetch error: " + error.message);
            return [];
        }
    };
    

    const loadSensorIds = async () => {
        console.log('1');
        let sensorData = await fetchData('/sensor-data');
        console.log('2');
        if (!sensorData.length) {
            console.log("No sensor data available.");
            return [];
        }
        console.log('3');
        sensorData = sensorData.sort((a, b) => b.id - a.id);
        const sensorIds = new Set(sensorData.map(item => item.id_sensor));
        ['sensorSelectTemp', 'sensorSelectHum','sensorSelectData','sensorSelectMovement'].forEach(selectId => {
            const sensorSelect = document.getElementById(selectId);
            sensorSelect.innerHTML = '<option value="">Selecione um sensor</option>';
            sensorIds.forEach(id => sensorSelect.add(new Option(`Sensor ${id}`, id)));
        });
        return sensorData;
    };


    const fetchMovimentoData = async () => {
        let movimentoData = await fetchData('/movimento-data');
        if (!movimentoData.length) {
            console.log("No movement data available.");
            return [];
        }
        movimentoData = movimentoData.sort((a, b) => b.id - a.id);
        return movimentoData;
    };

    const createChart = (canvasId, sensorData, dataLabel) => {
        if (sensorData.length === 0) {
            console.error(`No data available to plot the chart for ${dataLabel}.`);
            return;
        }
        sensorData.sort((a, b) => a.id - b.id);

        const ctx = document.getElementById(canvasId).getContext('2d');
        if (window[canvasId] instanceof Chart) window[canvasId].destroy();
        

        window[canvasId] = new Chart(ctx, {
            type: 'line',
            data: {
                labels: sensorData.map(item => new Date(item.timestamp).toLocaleString()),
                datasets: [{
                    label: dataLabel.charAt(0).toUpperCase() + dataLabel.slice(1),
                    data: sensorData.map(item => item[dataLabel]),
                    fill: false,
                    borderColor: 'rgb(75, 192, 192)',
                    tension: 0.1
                }]
            },
            options: {
                scales: {
                    y: { beginAtZero: true }
                },
                responsive: true,
                maintainAspectRatio: false
            }

            
        });
    };

    const toggleChart = (chartContainerId, selectId, dataLabel, startDateId, endDateId) => {
        const chartContainer = document.getElementById(chartContainerId);
        const selectedSensorId = document.getElementById(selectId).value;
        const startDate = document.getElementById(startDateId).value;
        const endDate = document.getElementById(endDateId).value;
    
        if (!selectedSensorId) {
            console.error("No sensor selected.");
            chartContainer.style.display = 'none';
            return;
        }
    
        const filteredData = sensorDataCache.filter(item => {
            return item.id_sensor && item.id_sensor.toString() === selectedSensorId &&
                   (!startDate || new Date(item.timestamp) >= new Date(startDate)) &&
                   (!endDate || new Date(item.timestamp) <= new Date(endDate));
        });
    
        console.log(`Filtered data for sensor ${selectedSensorId} with ${dataLabel}:`, filteredData);
        
        if (filteredData.length === 0) {
            console.error(`No data available for sensor ${selectedSensorId} to plot the chart.`);
            chartContainer.style.display = 'none';
            return;
        }
        chartContainer.style.display = 'block';
        createChart(chartContainerId.replace('Container', ''), filteredData, dataLabel);
    };
    

    let sensorDataCache = await loadSensorIds();
    let movementDataCache = await fetchMovimentoData();
    let currentPage = 1; // Página inicial para ambas as tabelas
    const pageSize = 10; // Itens por página

    // Função para preencher tabelas
    function fillTable(data, tableSelector, pageNumber, sensorId) {
        const startDate = document.getElementById('startDate').value;
        const endDate = document.getElementById('endDate').value;

        if (!sensorId) {
            alert('Por favor, selecione um sensor antes de visualizar os dados.');
            return;
        }

        const filteredData = data.filter(item => {
            return item.id_sensor && item.id_sensor.toString() === sensorId &&
                   (!startDate || new Date(item.timestamp) >= new Date(startDate)) &&
                   (!endDate || new Date(item.timestamp) <= new Date(endDate));
        });

        const startIndex = (pageNumber - 1) * pageSize;
        const endIndex = Math.min(startIndex + pageSize, filteredData.length);
        const tableBody = document.querySelector(tableSelector + ' tbody');
        tableBody.innerHTML = '';

        for (let i = startIndex; i < endIndex; i++) {
            const item = filteredData[i];
            const row = tableBody.insertRow();
            row.insertCell(0).textContent = item.id;
            row.insertCell(1).textContent = item.id_sensor;
            row.insertCell(2).textContent = item.timestamp ? new Date(item.timestamp).toLocaleString() : 'N/A';
            if (tableSelector === '#tableContainer') {
                row.insertCell(3).textContent = item.temperature || 'N/A';
                row.insertCell(4).textContent = item.humidity || 'N/A';
            }
        }
        updatePageNumber(tableSelector, pageNumber, Math.ceil(filteredData.length / pageSize));
    }


    function fillMovementTable(data, tableSelector, pageNumber) {
        const sensorId = document.getElementById('sensorSelectMovement').value;
        const startDate = document.getElementById('startDateMovement').value;
        const endDate = document.getElementById('endDateMovement').value;

        if (!sensorId) {
            alert('Por favor, selecione um sensor antes de visualizar os dados de movimento.');
            return;
        }

        const filteredData = data.filter(item => {
            return item.id_sensor && item.id_sensor.toString() === sensorId &&
                   (!startDate || new Date(item.timestamp) >= new Date(startDate)) &&
                   (!endDate || new Date(item.timestamp) <= new Date(endDate));
        });

        const startIndex = (pageNumber - 1) * pageSize;
        const endIndex = Math.min(startIndex + pageSize, filteredData.length);
        const tableBody = document.querySelector(tableSelector + ' tbody');
        tableBody.innerHTML = '';

        for (let i = startIndex; i < endIndex; i++) {
            const item = filteredData[i];
            const row = tableBody.insertRow();
            row.insertCell(0).textContent = item.id;
            row.insertCell(1).textContent = item.id_sensor;
            row.insertCell(2).textContent = item.timestamp ? new Date(item.timestamp).toLocaleString() : 'N/A';
        }
        updatePageNumber(tableSelector, pageNumber, Math.ceil(filteredData.length / pageSize));
    }




    function updatePageNumber(tableSelector, pageNumber, totalPages) {
        const pageDisplay = document.querySelector(tableSelector + ' .pagination span');
        pageDisplay.textContent = `${pageNumber} of ${totalPages}`;
    }

    const selectorMap = {
        '#tableContainer': '#sensorSelectData',
        '#movimentoTableContainer': '#sensorSelectMovement',
        '#temperatureChartContainer': '#sensorSelectTemp',
        '#humidityChartContainer': '#sensorSelectHum'
    };

    function changePage(delta, tableSelector, data) {
        const selectId = selectorMap[tableSelector]; // Obter o ID do elemento <select> do mapa
        const sensorSelectElement = document.querySelector(selectId);
        if (!sensorSelectElement) {
            console.error('Elemento select do sensor não encontrado. Procurado:', selectId);
            return;
        }
    
        const sensorId = sensorSelectElement.value;
        if (!sensorId) {
            alert('Por favor, selecione um sensor antes de mudar a página.');
            return;
        }
    
        const totalPages = Math.ceil(data.length / pageSize);
        const nextPage = currentPage + delta;
        if (nextPage > totalPages || nextPage < 1) {
            alert('Não há mais páginas para exibir.');
            return;
        }
    
        currentPage = nextPage;
    
        if (tableSelector === '#tableContainer') {
            fillTable(data, tableSelector, currentPage, sensorId);
        } else if (tableSelector === '#movimentoTableContainer') {
            fillMovementTable(data, tableSelector, currentPage);
        }
    }
    


    
    document.getElementById('btnDados').addEventListener('click', () => {
        const sensorId = document.getElementById('sensorSelectData').value;
        if (!sensorId) {
            alert('Por favor, selecione um sensor antes de visualizar os dados.');
            return;
        }
        fillTable(sensorDataCache, '#tableContainer', currentPage, sensorId);
        document.getElementById('tableContainer').style.display = 'block';
    });

    document.getElementById('btnMovimento').addEventListener('click', () => {
        fillMovementTable(movementDataCache, '#movimentoTableContainer', currentPage);
        document.getElementById('movimentoTableContainer').style.display = 'block';
    });

    document.querySelectorAll('.pagination button').forEach(button => {
        button.addEventListener('click', function() {
            const tableSelector = this.getAttribute('data-table');
            const data = tableSelector === '#tableContainer' ? sensorDataCache : movementDataCache;
            changePage(parseInt(this.getAttribute('data-delta')), tableSelector, data);
        });
    });


    document.getElementById('btnTemperatura').addEventListener('click', () => toggleChart('temperatureChartContainer', 'sensorSelectTemp', 'temperature', 'startDateTemp', 'endDateTemp'));
    document.getElementById('btnHumidade').addEventListener('click', () => toggleChart('humidityChartContainer', 'sensorSelectHum', 'humidity', 'startDateHum', 'endDateHum'));

    
      
});