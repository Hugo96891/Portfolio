const express = require('express');
const path = require('path');
const app = express();
const jwt = require('jsonwebtoken');
const session = require('express-session');
const mysql = require('mysql2/promise');
const SECRET_KEY = 'your_secret_key'; // Keep this key secret, and consider loading from an environment variable

app.use(express.static('public'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(session({
  secret: 'your_secret_key',
  resave: false,
  saveUninitialized: false, // Change to false unless you want a session to be saved even when unmodified
  cookie: { secure: process.env.NODE_ENV === 'production' } // Ensure cookies are secure in production
}));
app.use((req, res, next) => {
  console.log('Session ID:', req.sessionID);
  console.log('User ID:', req.session.userId);
  next();
});

// Cria uma pool de conexões MySQL
const pool = mysql.createPool({
  host: 'localhost',
  user: 'root',
  database: 'pit',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  password: 'Xandrinho02*'
});

pool.getConnection()
  .then(connection => {
    console.log('A conexão com a base de dados foi bem sucedida!');
    connection.release(); // Libera a conexão de volta para o pool
  })
  .catch(err => {
    console.error('Não foi possível conectar à base de dados:', err);
  });

  
  // Middleware para lidar com o body da requisição
  app.use(express.urlencoded({ extended: true }));
  app.set('view engine', 'ejs');
  app.set('views', path.join(__dirname, 'views'));
  
  const verifyToken = (req, res, next) => {
    const token = req.headers['authorization']?.split(' ')[1]; // Extract token from Authorization header
    if (!token) {
      return res.status(401).send('Access Denied: No token provided!');
    }
    try {
      const decoded = jwt.verify(token, SECRET_KEY);
      req.user = decoded; // Add decoded user id to request object
      next();
    } catch (error) {
      res.status(400).send('Invalid Token');
    }
  };



  // Rota inicial para a página de login
  app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'login.html'));
  });
  
  app.post('/login', async (req, res) => {
    const { username, password } = req.body;
    try {
        const query = 'SELECT * FROM Utilizador WHERE utilizador = ? AND palavra_passe = ?';
        const [rows] = await pool.query(query, [username, password]);
        if (rows.length > 0) {
            const user = rows[0];
            req.session.userId = user.id_utilizador;  // Setting session here
            const token = jwt.sign({ id: user.id_utilizador, role: user.cargo }, SECRET_KEY, { expiresIn: '1h' });
            res.json({ token, redirect: user.cargo === 'admin' ? '/dashboard.html' : '/index.html' });
        } else {
            res.status(401).json({ message: 'Credenciais Inválidas' });
        }
    } catch (err) {
        console.error('Error verifying login:', err);
        res.status(500).json({ message: 'Unexpected error' });
    }
});



// Example Node.js route to fetch historical sensor data for a specific sensor
app.get('/api/sensor-data/:sensorId', verifyToken, async (req, res) => {
  const sensorId = req.params.sensorId;
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;
  const offset = (page - 1) * limit;
  const startDate = req.query.startDate ? new Date(req.query.startDate) : null;
  const endDate = req.query.endDate ? new Date(req.query.endDate) : null;

  let query = `
      SELECT temperature, humidity, timestamp
      FROM sensor_data
      WHERE id_sensor = ?
  `;
  let countQuery = `
      SELECT COUNT(*) AS total
      FROM sensor_data
      WHERE id_sensor = ?
  `;
  const queryParams = [sensorId];
  const countParams = [sensorId];

  if (startDate) {
    query += ' AND timestamp >= ?';
    countQuery += ' AND timestamp >= ?';
    queryParams.push(startDate);
    countParams.push(startDate);
  }

  if (endDate) {
    // Adjust end date to include the entire day
    endDate.setHours(23, 59, 59, 999);
    query += ' AND timestamp <= ?';
    countQuery += ' AND timestamp <= ?';
    queryParams.push(endDate);
    countParams.push(endDate);
  }

  query += ' ORDER BY timestamp DESC LIMIT ? OFFSET ?';
  queryParams.push(limit, offset);

  try {
      const [data] = await pool.query(query, queryParams);
      const [countResult] = await pool.query(countQuery, countParams);
      const total = countResult[0].total;
      const totalPages = Math.ceil(total / limit);

      res.json({
          data,
          page,
          totalPages,
          total
      });
  } catch (error) {
      console.error('Failed to fetch sensor history:', error);
      res.status(500).send('Error fetching sensor history');
  }
});




  

  
  
  app.get('/registo', (req, res) => {
    res.sendFile(path.join(__dirname, 'registo.html'));
  });
  
  app.post('/registo', async (req, res) => {
    const { username, password, role } = req.body;
  
    const query = `
      INSERT INTO Utilizador (utilizador, palavra_passe, cargo)
      VALUES (?, ?, ?)
    `;
  
    try {
        await pool.query(query, [username, password, role]);
        res.json({ success: true });
    } catch (err) {
        console.error('Erro ao registrar o usuário:', err);
        res.json({ success: false, message: 'Failed to register user' });
    }
});

  app.get('/sensor-data', async (req, res) => {
    try {
        const [rows] = await pool.query('SELECT id, id_sensor, timestamp, temperature, humidity FROM sensor_data ORDER BY timestamp DESC'); // Ajuste a consulta conforme necessário
        res.json(rows);
    } catch (err) {
        console.error('Erro ao buscar dados dos sensores:', err);
        res.status(500).send('Erro ao buscar dados dos sensores');
    }
});

  app.get('/movimento-data', async (req, res) => {
    try {
      const [rows] = await pool.query('SELECT * FROM movimento ORDER BY id ASC');
      res.json(rows);
  } catch (err) {
      console.error('Erro ao buscar dados de movimento:', err);
      res.status(500).send('Erro ao buscar dados de movimento');
  }
});

app.get('/sensor-ids', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT id_sensor FROM sensors'); // Ajuste a consulta conforme necessário

    console.log("Sensor IDs:", rows);  // Adiciona console.log para exibir os IDs

    const sensorOptions = rows.map(sensor => `<option value="${sensor.id_sensor}">${sensor.id_sensor}</option>`);
    res.send(sensorOptions.join(''));
  } catch (err) {
    console.error('Erro ao buscar IDs dos sensores:', err);
    res.status(500).send('Erro ao buscar IDs dos sensores');
  }
});



  // Rota para a página de dashboard
  app.get('/dashboard.html', (req, res) => {
    res.sendFile(path.join(__dirname, 'dashboard.html'));
  });
  
  app.get('/index.html', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
  });
  
  
  // Iniciar o servidor
  const port = 3000;
  app.listen(port, () => {
    console.log(`Server running at http://localhost:${port}`);
  });

  // Add a new route to get the last movement for a specific sensor
app.get('/last-movement', async (req, res) => {
  const sensorID = req.query.sensorID; // Get the sensorID from the query parameters
  if (!sensorID) {
    res.status(400).send('Sensor ID is required');
    return;
  }

  try {
    const [rows] = await pool.query('SELECT * FROM movimento WHERE id_sensor = ? ORDER BY timestamp DESC LIMIT 1', [sensorID]);
    // Send the latest movement data for the sensor
    res.json(rows[0] || {});
  } catch (err) {
    console.error('Erro ao buscar o último movimento:', err);
    res.status(500).send('Erro ao buscar o último movimento');
  }
});

app.get('/api/permissions', verifyToken, async (req, res) => {
  const id_utilizador = req.user.id; // Use id from verified JWT

  try {
    const [permissions] = await pool.query(`
      SELECT Areas.localizacao
      FROM Permissions
      JOIN Areas ON Permissions.id_area = Areas.id_area
      WHERE Permissions.id_utilizador = ?
    `, [id_utilizador]);
    res.json(permissions);
  } catch (error) {
    console.error('Database error:', error);
    res.status(500).json({ error: 'Database error', details: error.message });
  }
});

app.post('/api/areas', async (req, res) => {
  const { location, id_sensor } = req.body;
  const id_utilizador = req.session.userId;
  console.log(location, id_sensor, id_utilizador);
  try {
      const query = 'INSERT INTO sensors (id_sensor, area) VALUES (?, ?)';
      await pool.query(query, [id_sensor, location]);
      const queryPermission = 'INSERT INTO Permissions (id_sensor, id_utilizador) VALUES (?, ?)';
      await pool.query(queryPermission, [id_sensor, id_utilizador]);
      res.status(200).json({ message: 'Sensor created successfully' }); // Send a response
  } catch (error) {
      console.error('Database error:', error);
      res.status(500).json({ error: 'Database error', details: error.message });
  }
});




app.get('/utilizadores-data', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM Utilizador ORDER BY id_utilizador ASC');
    res.json(rows);
} catch (err) {
    console.error('Erro ao tentar aceder aos dados de utilizador:', err);
    res.status(500).send('ERRO');
}
});
app.delete('/utilizadores/:userId', async (req, res) => {
  const userId = req.params.userId;

  try {
      // Fetch all sensors associated with the user
      const [sensors] = await pool.query('SELECT id_sensor FROM Permissions WHERE id_utilizador = ?', [userId]);

      // Remove each sensor using the existing remove-sensor API
      for (const sensor of sensors) {
          const response = await fetch(`http://localhost:3000/api/remove-sensor/${sensor.id_sensor}`, {
              method: 'DELETE',
              headers: {
                  'Authorization': `Bearer ${req.headers.authorization.split(' ')[1]}`, // Pass the token for authorization
                  'Content-Type': 'application/json'
              },
              body: JSON.stringify({ userId }) // Send the userId in the body
          });

          if (!response.ok) {
              console.error(`Failed to remove sensor ${sensor.id_sensor}: ${response.statusText}`);
          }
      }

      // Delete the user
      const deleteUserQuery = 'DELETE FROM Utilizador WHERE id_utilizador = ?';
      const [result] = await pool.query(deleteUserQuery, [userId]);

      if (result.affectedRows > 0) {
          res.status(200).send('User and associated sensors removed successfully');
      } else {
          res.status(404).send('User not found');
      }
  } catch (err) {
      console.error('Error deleting user and associated sensors:', err);
      res.status(500).send('Unexpected error');
  }
});

app.put('/utilizadores/:id_utilizador/role', async (req, res) => {
  const { id_utilizador } = req.params;
  console.log('id:',id_utilizador);
  const { newRole } = req.query; // Captura o novo cargo da URL
  console.log('role:',newRole);
  try {
    const query = 'UPDATE Utilizador SET cargo = ? WHERE id_utilizador = ?';
    const result = await pool.query(query, [newRole, id_utilizador]);

    if (result.affectedRows === 0) {
      res.status(404).send('Usuário não encontrado.');
    } else {
      res.send('Cargo atualizado com sucesso.');
    }
  } catch (error) {
    console.error('Erro ao atualizar o cargo:', error);
    res.status(500).send('Erro ao atualizar o cargo.');
  }
});

app.get('/opcoes.html', (req, res) => {
  res.sendFile(path.join(__dirname, 'opcoes.html'));
});

app.get('/api/userdata', verifyToken, async (req, res) => {
  const userId = req.user.id;  // Assuming this comes from your verified JWT
  console.log(`Fetching data for user ID: ${userId}`);
  try {
      const query = `
          SELECT sd.*
          FROM sensor_data sd
          JOIN sensors s ON sd.id_sensor = s.id_sensor
          JOIN Permissions p ON s.id_sensor = p.id_sensor
          WHERE p.id_utilizador = ?;
      `;
      const [sensorData] = await pool.query(query, [userId]);
      console.log('Fetched sensor data:', sensorData); // Log fetched data
      res.json(sensorData);
  } catch (err) {
      console.error('Failed to fetch sensor data:', err);
      res.status(500).send('Error fetching sensor data');
  }
});


app.get('/api/user-sensors', verifyToken, async (req, res) => {
  const userId = req.user.id; // Use id from verified JWT
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;
  const offset = (page - 1) * limit;

  const query = `
      SELECT sd.id_sensor, s.area, sd.temperature, sd.humidity, sd.timestamp
      FROM sensor_data sd
      JOIN sensors s ON sd.id_sensor = s.id_sensor
      JOIN Permissions p ON p.id_sensor = sd.id_sensor
      JOIN Utilizador u ON p.id_utilizador = u.id_utilizador
      WHERE u.id_utilizador = ? 
      AND sd.timestamp = (
          SELECT MAX(timestamp) 
          FROM sensor_data 
          WHERE id_sensor = sd.id_sensor
      )
      LIMIT ? OFFSET ?;
  `;

  const countQuery = `
      SELECT COUNT(*) AS total
      FROM sensor_data sd
      JOIN sensors s ON sd.id_sensor = s.id_sensor
      JOIN Permissions p ON p.id_sensor = sd.id_sensor
      JOIN Utilizador u ON p.id_utilizador = u.id_utilizador
      WHERE u.id_utilizador = ? 
      AND sd.timestamp = (
          SELECT MAX(timestamp) 
          FROM sensor_data 
          WHERE id_sensor = sd.id_sensor
      );
  `;

  try {
    const [results] = await pool.query(query, [userId, limit, offset]);
    const [countResult] = await pool.query(countQuery, [userId]);
    const total = countResult[0].total;
    const totalPages = Math.ceil(total / limit);

    console.log('Fetched sensor data:', results); // Log fetched data
    res.json({
      data: results,
      page,
      totalPages,
    });
  } catch (err) {
    console.error('Error executing query:', err);
    res.status(500).send('Server error');
  }
});


app.get('/api/movement-data/:sensorId', verifyToken, async (req, res) => {
  const sensorId = req.params.sensorId;
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;
  const offset = (page - 1) * limit;
  const startDate = req.query.startDate ? new Date(req.query.startDate) : null;
  const endDate = req.query.endDate ? new Date(req.query.endDate) : null;

  let query = `
      SELECT timestamp
      FROM movimento
      WHERE id_sensor = ?
  `;
  let countQuery = `
      SELECT COUNT(*) AS total
      FROM movimento
      WHERE id_sensor = ?
  `;
  const queryParams = [sensorId];
  const countParams = [sensorId];

  if (startDate) {
    query += ' AND timestamp >= ?';
    countQuery += ' AND timestamp >= ?';
    queryParams.push(startDate);
    countParams.push(startDate);
  }

  if (endDate) {
    // Adjust end date to include the entire day
    endDate.setHours(23, 59, 59, 999);
    query += ' AND timestamp <= ?';
    countQuery += ' AND timestamp <= ?';
    queryParams.push(endDate);
    countParams.push(endDate);
  }

  query += ' ORDER BY timestamp DESC LIMIT ? OFFSET ?';
  queryParams.push(limit, offset);

  try {
      const [data] = await pool.query(query, queryParams);
      const [countResult] = await pool.query(countQuery, countParams);
      const total = countResult[0].total;
      const totalPages = Math.ceil(total / limit);

      res.json({
          data,
          page,
          totalPages,
          total
      });
  } catch (error) {
      console.error('Failed to fetch movement data:', error);
      res.status(500).send('Error fetching movement data');
  }
});

app.get('/api/movement-sensors', verifyToken, async (req, res) => {
  const userId = req.user.id;
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;
  const offset = (page - 1) * limit;

  const query = `
      SELECT m.id_sensor, s.area, m.timestamp
      FROM movimento m
      JOIN sensors s ON m.id_sensor = s.id_sensor
      JOIN Permissions p ON p.id_sensor = m.id_sensor
      WHERE p.id_utilizador = ?
      AND m.timestamp = (
          SELECT MAX(timestamp)
          FROM movimento
          WHERE id_sensor = m.id_sensor
      )
      LIMIT ? OFFSET ?;
  `;

  const countQuery = `
      SELECT COUNT(*) AS total
      FROM movimento m
      JOIN sensors s ON m.id_sensor = s.id_sensor
      JOIN Permissions p ON p.id_sensor = m.id_sensor
      WHERE p.id_utilizador = ?
      AND m.timestamp = (
          SELECT MAX(timestamp)
          FROM movimento
          WHERE id_sensor = m.id_sensor
      );
  `;

  try {
    const [results] = await pool.query(query, [userId, limit, offset]);
    const [countResult] = await pool.query(countQuery, [userId]);
    const total = countResult[0].total;
    const totalPages = Math.ceil(total / limit);

    console.log('Fetched movement data:', results); // Log fetched data
    res.json({
      data: results,
      page,
      totalPages,
    });
  } catch (err) {
    console.error('Error executing query:', err);
    res.status(500).send('Server error');
  }
});

app.get('/api/full-sensor-data/:sensorId', verifyToken, async (req, res) => {
  const sensorId = req.params.sensorId;
  const startDate = req.query.startDate ? new Date(req.query.startDate) : null;
  const endDate = req.query.endDate ? new Date(req.query.endDate) : null;

  let query = `
      SELECT temperature, humidity, timestamp
      FROM sensor_data
      WHERE id_sensor = ?
  `;
  const queryParams = [sensorId];

  if (startDate) {
    query += ' AND timestamp >= ?';
    queryParams.push(startDate);
  }

  if (endDate) {
    // Adjust end date to include the entire day
    endDate.setHours(23, 59, 59, 999);
    query += ' AND timestamp <= ?';
    queryParams.push(endDate);
  }

  query += ' ORDER BY timestamp DESC';

  try {
    const [data] = await pool.query(query, queryParams);
    res.json(data);
  } catch (error) {
    console.error('Failed to fetch full sensor data:', error);
    res.status(500).send('Error fetching full sensor data');
  }
});

app.delete('/api/remove-sensor/:sensorId', verifyToken, async (req, res) => { //admin
  const sensorId = req.params.sensorId;
  console.log('id sensor', sensorId);
  const { userId } = req.body; // Get userId from the request body
  console.log('userId', userId);
  try {
    // First, remove the sensor from the Permissions table
    const [result] = await pool.query('DELETE FROM Permissions WHERE id_sensor = ? AND id_utilizador = ?', [sensorId, userId]);

    if (result.affectedRows === 0) {
        return res.status(404).json({ message: 'Sensor not found or user does not have permission to remove this sensor' });
    }

    // Then, remove the sensor data from the sensor_data table
    const [dadosresult] = await pool.query('DELETE FROM sensor_data WHERE id_sensor = ?', [sensorId]);

    // Remove the sensor data from the movimento table
    const [movimentoresult] = await pool.query('DELETE FROM movimento WHERE id_sensor = ?', [sensorId]);

    // Finally, remove the sensor from the sensors table
    const [sensorResult] = await pool.query('DELETE FROM sensors WHERE id_sensor = ?', [sensorId]);

    res.status(200).json({ message: 'Sensor removed successfully' });
  } catch (error) {
    console.error('Failed to remove sensor:', error);
    res.status(500).json({ error: 'Failed to remove sensor', details: error.message });
  }
});

app.delete('/api/remover-sensor/:sensorId', verifyToken, async (req, res) => { //utilizador
  const sensorId = req.params.sensorId;
  const userId = req.user.id; // Assuming this comes from your verified JWT

  try {
    // then, remove the sensor from the Permissions table
    const [movimentoresult] = await pool.query('DELETE FROM movimento WHERE id_sensor = ?', [sensorId]);

    if (movimentoresult.affectedRows === 0) {
        return res.status(404).json({ message: 'Sensor not found or you do not have permission to remove this sensor' });
    }  
    
    // First, remove the sensor from the Permissions table
      const [result] = await pool.query('DELETE FROM Permissions WHERE id_sensor = ? AND id_utilizador = ?', [sensorId, userId]);

      if (result.affectedRows === 0) {
          return res.status(404).json({ message: 'Sensor not found or you do not have permission to remove this sensor' });
      }

      // then, remove the sensor from the Permissions table
      const [dadosresult] = await pool.query('DELETE FROM sensor_data WHERE id_sensor = ?', [sensorId]);

      if (dadosresult.affectedRows === 0) {
          return res.status(404).json({ message: 'Sensor not found or you do not have permission to remove this sensor' });
      }

      

      // Then, remove the sensor from the sensors table
      const [sensorResult] = await pool.query('DELETE FROM sensors WHERE id_sensor = ?', [sensorId]);

      if (sensorResult.affectedRows === 0) {
          return res.status(404).json({ message: 'Sensor not found in sensors table' });
      }

      res.status(200).json({ message: 'Sensor removed successfully' });
  } catch (error) {
      console.error('Failed to remove sensor:', error);
      res.status(500).json({ error: 'Failed to remove sensor', details: error.message });
  }
});


// associar sensor a utilizador
app.post('/api/users/:userId/sensors', async (req, res) => {
  const userId = req.params.userId;
  const { sensorId } = req.body;

  try {
      // Insert a new entry in the Permissions table
      const query = 'INSERT INTO Permissions (id_sensor, id_utilizador) VALUES (?, ?)';
      const [result] = await pool.query(query, [sensorId, userId]);

      if (result.affectedRows === 0) {
          res.status(400).json({ message: 'Failed to associate sensor with user' });
      } else {
          res.status(200).json({ message: 'Sensor successfully associated with user' });
      }
  } catch (error) {
      console.error('Failed to associate sensor with user:', error);
      res.status(500).json({ message: 'Server error', details: error.message });
  }
});

// desassociar sensor de utilizador
app.delete('/api/users/:userId/sensors/:sensorId', async (req, res) => {
  const userId = req.params.userId;
  const sensorId = req.params.sensorId;
  console.log('userId: ' + userId + ' sensorId: ' + sensorId);
  try {
      // Delete the entry from the Permissions table
      const query = 'DELETE FROM Permissions WHERE id_sensor = ? AND id_utilizador = ?';
      const [result] = await pool.query(query, [sensorId, userId]);

      if (result.affectedRows === 0) {
          res.status(404).json({ message: 'No permission found or already removed' });
      } else {
          res.status(200).json({ message: 'Sensor access successfully removed from user' });
      }
  } catch (error) {
      console.error('Failed to remove sensor access from user:', error);
      res.status(500).json({ message: 'Server error', details: error.message });
  }
});



// Fetch all sensors
app.get('/api/sensors', async (req, res) => {
  try {
      const [sensors] = await pool.query('SELECT id_sensor FROM sensors');
      res.json(sensors);
  } catch (error) {
      console.error('Failed to fetch sensors:', error);
      res.status(500).json({ error: 'Failed to fetch sensors' });
  }
});

// Fetch sensors a user has permission to see
app.get('/api/user/:userId/sensors', async (req, res) => {
  const userId = req.params.userId;
  try {
      const [sensors] = await pool.query(
          'SELECT id_sensor FROM Permissions WHERE id_utilizador = ?',
          [userId]
      );
      res.json(sensors);
  } catch (error) {
      console.error('Failed to fetch user sensors:', error);
      res.status(500).json({ error: 'Failed to fetch user sensors' });
  }
});





