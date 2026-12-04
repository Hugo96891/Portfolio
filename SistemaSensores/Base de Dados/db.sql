DROP DATABASE PIT;
CREATE DATABASE PIT;
use PIT;

SHOW DATABASES;
DROP TABLE IF EXISTS movimento;
DROP TABLE IF EXISTS Permissions;
DROP TABLE IF EXISTS sensor_data;
DROP TABLE IF EXISTS sensors;
DROP TABLE IF EXISTS Utilizador;





-- Tabela do sistema sensor --
CREATE TABLE sensors (
  id_sensor INT PRIMARY KEY,
  area VARCHAR(20)
);

-- Tabela que contém todos os dados a analisar --
CREATE TABLE sensor_data (
  id_sensor INT,
  id INT AUTO_INCREMENT PRIMARY KEY,
  temperature FLOAT,
  humidity FLOAT,
  timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT FK_sensors FOREIGN KEY (id_sensor)
       REFERENCES sensors(id_sensor)
       ON UPDATE CASCADE
       ON DELETE RESTRICT

);

-- Tabela de utilizadores/administradores --
CREATE TABLE Utilizador (
  id_utilizador INT AUTO_INCREMENT PRIMARY KEY,
  utilizador VARCHAR(50) NOT NULL UNIQUE,
  palavra_passe CHAR(60) NOT NULL,
  cargo VARCHAR(20) NOT NULL
);

-- Tabela que contém as permissões --
CREATE TABLE Permissions(
    id_sensor    INT,
    id_utilizador        INT,
    PRIMARY KEY(id_sensor, id_utilizador),
    FOREIGN KEY(id_sensor) REFERENCES sensors(id_sensor)
        ON UPDATE CASCADE
        ON DELETE RESTRICT,
    FOREIGN KEY(id_utilizador) REFERENCES Utilizador(id_utilizador)
        ON UPDATE CASCADE
        ON DELETE RESTRICT
);

CREATE TABLE movimento(
	id_sensor    INT,
    id INT AUTO_INCREMENT PRIMARY KEY,
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
	FOREIGN KEY(id_sensor) REFERENCES sensors(id_sensor)
        ON UPDATE CASCADE
        ON DELETE RESTRICT
 );       
 


INSERT INTO Utilizador (id_utilizador, utilizador, palavra_passe, cargo) VALUES 
(0, 'adm', '123', 'admin');

INSERT INTO Permissions (id_sensor, id_utilizador) VALUES
(0, 5);
INSERT INTO Permissions (id_sensor, id_utilizador) VALUES
(1, 5);


SELECT * FROM sensors;
SELECT * FROM sensor_data;
SELECT * FROM Utilizador;
SELECT * FROM movimento;
SELECT * FROM Permissions;

SHOW TABLES FROM pit;