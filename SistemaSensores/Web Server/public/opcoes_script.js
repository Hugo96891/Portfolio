document.addEventListener('DOMContentLoaded', function() {
    const usersTable = document.getElementById('usersTable');
    const usersButton = document.getElementById('usersButton');
    const sensorModal = document.getElementById('sensorModal');
    const modalTitle = document.getElementById('modalTitle');
    const sensorList = document.getElementById('sensorList');
    const confirmButton = document.getElementById('confirmButton');
    let currentAction = null;
    let currentUserId = null;

    usersButton.addEventListener('click', function() {
        if (usersTable.style.display === 'none' || usersTable.style.display === '') {
            fetchUsersData();
        } else {
            usersTable.style.display = 'none';
        }
    });

    usersTable.addEventListener('click', function(event) {
        if (event.target.className === 'removeButton') {
            const userId = event.target.dataset.userid;
            const row = event.target.closest('tr');
            removeUser(userId, row);
        }
    });

    async function fetchUsersData() {
        try {
            const response = await fetch('/utilizadores-data');
            if (!response.ok) {
                throw new Error('Failed to fetch data: ' + response.statusText);
            }
            const users = await response.json();
            updateTable(users);
            usersTable.style.display = 'table';
        } catch (error) {
            console.error('Error fetching users data:', error);
        }
    }

    function updateTable(users) {
        const tbody = usersTable.getElementsByTagName('tbody')[0];
        tbody.innerHTML = ''; // Limpa a tabela antes de adicionar novos dados
        users.forEach(user => {
            const row = tbody.insertRow();
            row.insertCell().textContent = user.id_utilizador;
            row.insertCell().textContent = user.utilizador;
            row.insertCell().textContent = user.cargo;

            const cargoCell = row.insertCell();
            const select = document.createElement('select');
            select.dataset.userid = user.id_utilizador;
            ['admin', 'user'].forEach(cargo => { // Exemplo de cargos
                const option = document.createElement('option');
                option.textContent = cargo;
                option.value = cargo;
                if (cargo === user.cargo) option.selected = true;
                select.appendChild(option);
            });
            cargoCell.appendChild(select);
            console.log('Adicionando evento de mudança ao select');
            // Associar evento de mudança de seleção à função changeUserRole
            select.addEventListener('change', (event) => {
                const newRole = event.target.value; // Obtém o novo valor do cargo
                console.log("Novo cargo:", newRole);
                const userId = event.target.dataset.userid; // Obtém o ID do usuário
                changeUserRole(userId, newRole); // Chama a função com o novo valor e o ID do usuário
            });

            const actionsCell = row.insertCell();

            const removeButton = document.createElement('button');
            removeButton.textContent = 'Remover';
            removeButton.className = 'removeButton';
            removeButton.addEventListener('click', () => row.remove());
            removeButton.dataset.userid = user.id_utilizador; // Adiciona o ID do usuário como data-attribute
            actionsCell.appendChild(removeButton);

            const associateButton = document.createElement('button');
            associateButton.textContent = 'Associar Sensor';
            associateButton.className = 'associateButton';
            associateButton.dataset.userid = user.id_utilizador;
            associateButton.addEventListener('click', () => showAssociateSensorModal(user.id_utilizador));
            actionsCell.appendChild(associateButton);

            const dissociateButton = document.createElement('button');
            dissociateButton.textContent = 'Desassociar Sensor';
            dissociateButton.className = 'dissociateButton';
            dissociateButton.dataset.userid = user.id_utilizador;
            dissociateButton.addEventListener('click', () => showDissociateSensorModal(user.id_utilizador));
            actionsCell.appendChild(dissociateButton);
        });
    }

    async function removeUser(userId) {
        if (!confirm('Tem certeza que deseja remover este utilizador?')) return;
        try {
            const response = await fetch(`/utilizadores/${userId}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('jwtToken')}`
                }
            });
            if (!response.ok) {
                throw new Error('Falha ao remover o utilizador: ' + response.statusText);
            }

            await fetchUsersData(); // Atualiza a tabela após a remoção bem-sucedida
            console.log('Utilizador removido com sucesso.');
        } catch (error) {
            console.error('Erro ao remover o utilizador:', error);
        }
    }

    async function changeUserRole(userId, newRole) {
        if (!confirm('Confirma a alteração do cargo?')) return;
        try {
            const response = await fetch(`/utilizadores/${userId}/role?newRole=${encodeURIComponent(newRole)}`, {
                method: 'PUT'
            });
            if (!response.ok) {
                throw new Error('Falha ao atualizar o cargo: ' + response.statusText);
            }

            console.log('Cargo atualizado com sucesso.');
            await fetchUsersData();
        } catch (error) {
            console.error('Erro ao atualizar o cargo do utilizador:', error);
        }
    }

    async function showAssociateSensorModal(userId) {
        currentAction = 'associate';
        currentUserId = userId;
        modalTitle.textContent = 'Select a Sensor to Associate';
        confirmButton.textContent = 'Associate';
        sensorList.innerHTML = '';
        try {
            const response = await fetch('/api/sensors');
            if (!response.ok) {
                throw new Error('Failed to fetch sensors: ' + response.statusText);
            }
            const sensors = await response.json();
            sensors.forEach(sensor => {
                const li = document.createElement('li');
                li.textContent = sensor.id_sensor;
                li.dataset.sensorid = sensor.id_sensor;
                li.addEventListener('click', () => {
                    document.querySelectorAll('#sensorList li').forEach(li => li.classList.remove('selected'));
                    li.classList.add('selected');
                });
                sensorList.appendChild(li);
            });
            sensorModal.style.display = 'block';
        } catch (error) {
            console.error('Error fetching sensors:', error);
        }
    }

    async function showDissociateSensorModal(userId) {
        currentAction = 'dissociate';
        currentUserId = userId;
        modalTitle.textContent = 'Select a Sensor to Dissociate';
        confirmButton.textContent = 'Dissociate';
        sensorList.innerHTML = '';
        try {
            const response = await fetch(`/api/user/${userId}/sensors`);
            if (!response.ok) {
                throw new Error('Failed to fetch user sensors: ' + response.statusText);
            }
            const sensors = await response.json();
            sensors.forEach(sensor => {
                const li = document.createElement('li');
                li.textContent = sensor.id_sensor;
                li.dataset.sensorid = sensor.id_sensor;
                li.addEventListener('click', () => {
                    document.querySelectorAll('#sensorList li').forEach(li => li.classList.remove('selected'));
                    li.classList.add('selected');
                });
                sensorList.appendChild(li);
            });
            sensorModal.style.display = 'block';
        } catch (error) {
            console.error('Error fetching user sensors:', error);
        }
    }

    confirmButton.addEventListener('click', async function() {
        const selectedSensor = document.querySelector('#sensorList li.selected');
        if (!selectedSensor) {
            alert('Please select a sensor.');
            return;
        }
        const sensorId = selectedSensor.dataset.sensorid;
        if (currentAction === 'associate') {
            await associateSensor(currentUserId, sensorId);
        } else if (currentAction === 'dissociate') {
            await dissociateSensor(currentUserId, sensorId);
        }
        sensorModal.style.display = 'none';
    });

    async function associateSensor(userId, sensorId) {
        try {
            const response = await fetch(`/api/users/${userId}/sensors`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('jwtToken')}`
                },
                body: JSON.stringify({ sensorId })
            });
            if (!response.ok) {
                throw new Error('Falha ao associar o sensor: ' + response.statusText);
            }
            alert('Sensor associado com sucesso.');
        } catch (error) {
            console.error('Erro ao associar o sensor:', error);
        }
    }

    async function dissociateSensor(userId, sensorId) {
        try {
            const response = await fetch(`/api/users/${userId}/sensors/${sensorId}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('jwtToken')}`
                }
            });
            if (!response.ok) {
                throw new Error('Falha ao dissociar o sensor: ' + response.statusText);
            }
            alert('Sensor dissociado com sucesso.');
        } catch (error) {
            console.error('Erro ao dissociar o sensor:', error);
        }
    }

    // Close the modal when the user clicks on <span> (x)
    document.querySelector('.close').onclick = function() {
        sensorModal.style.display = 'none';
    }

    // Close the modal when the user clicks outside of it
    window.onclick = function(event) {
        if (event.target == sensorModal) {
            sensorModal.style.display = 'none';
        }
    }
});
