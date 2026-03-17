const sqlite3 = require('sqlite3').verbose();
const path = require('path');

// Caminho para o banco de dados
const dbPath = path.join(__dirname, 'locadora.db');

// Criar conexão com o banco de dados
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Erro ao conectar com o banco de dados:', err.message);
  } else {
    console.log('Conectado ao banco de dados SQLite.');
  }
});

const ensureCarsLocationIdColumn = () => {
  return new Promise((resolve, reject) => {
    db.all('PRAGMA table_info("Cars")', [], (err, rows) => {
      if (err) return reject(err);

      const hasLocationId = Array.isArray(rows) && rows.some((r) => r && r.name === 'locationId');
      if (hasLocationId) return resolve();

      db.run('ALTER TABLE "Cars" ADD COLUMN locationId INTEGER', (alterErr) => {
        if (alterErr) return reject(alterErr);
        resolve();
      });
    });
  });
};

// Inicializar o banco de dados com as tabelas
const initDatabase = () => {
  return new Promise((resolve, reject) => {
    db.serialize(() => {
      // Criar tabela categories
      db.run(`
        CREATE TABLE IF NOT EXISTS "Categories" (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          title TEXT NOT NULL,
          description TEXT NOT NULL
        )
      `, (err) => {
        if (err) {
          console.error('Erro ao criar tabela categories:', err.message);
          reject(err);
        }
      });

      // Criar tabela cars
      db.run(`
        CREATE TABLE IF NOT EXISTS "Cars" (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          title TEXT NOT NULL,
          shortTitle TEXT NOT NULL,
          description TEXT NOT NULL,
          categoryId INTEGER NOT NULL,
          locationId INTEGER,
          price REAL NOT NULL,
          image TEXT NOT NULL,
          specs TEXT NOT NULL,
          features TEXT NOT NULL,
          FOREIGN KEY (categoryId) REFERENCES "Categories" (id),
          FOREIGN KEY (locationId) REFERENCES "Locations" (id)
        )
      `, (err) => {
        if (err) {
          console.error('Erro ao criar tabela cars:', err.message);
          reject(err);
        }
      });

      // Criar tabela users
      db.run(`
        CREATE TABLE IF NOT EXISTS "Users" (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL,
          email TEXT UNIQUE NOT NULL,
          password TEXT NOT NULL,
          createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `, (err) => {
        if (err) {
          console.error('Erro ao criar tabela users:', err.message);
          reject(err);
        }
      });

      // Criar tabela favorites
      db.run(`
        CREATE TABLE IF NOT EXISTS "Favorites" (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          userId INTEGER NOT NULL,
          carId INTEGER NOT NULL,
          createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (userId) REFERENCES "Users" (id) ON DELETE CASCADE,
          FOREIGN KEY (carId) REFERENCES "Cars" (id) ON DELETE CASCADE,
          UNIQUE(userId, carId)
        )
      `, (err) => {
        if (err) {
          console.error('Erro ao criar tabela favorites:', err.message);
          reject(err);
        }
      });

      // Criar tabela locations
      db.run(`
        CREATE TABLE IF NOT EXISTS "Locations" (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL,
          address TEXT NOT NULL,
          description TEXT NOT NULL,
          emoji TEXT NOT NULL,
          city TEXT NOT NULL,
          state TEXT NOT NULL,
          createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `, (err) => {
        if (err) {
          console.error('Erro ao criar tabela locations:', err.message);
          reject(err);
        }
      });

      // Criar tabela reservations
      db.run(`
        CREATE TABLE IF NOT EXISTS "Reservations" (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          userId INTEGER NOT NULL,
          carId INTEGER NOT NULL,
          pickupLocation TEXT NOT NULL,
          pickupDate TEXT NOT NULL,
          pickupTime TEXT NOT NULL,
          returnLocation TEXT NOT NULL,
          returnDate TEXT NOT NULL,
          returnTime TEXT NOT NULL,
          protectionPlanId TEXT NOT NULL,
          protectionPlanName TEXT NOT NULL,
          protectionPlanPrice REAL NOT NULL,
          paymentMethod TEXT NOT NULL,
          totalValue REAL NOT NULL,
          status TEXT NOT NULL DEFAULT 'confirmed',
          createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (userId) REFERENCES "Users" (id) ON DELETE CASCADE,
          FOREIGN KEY (carId) REFERENCES "Cars" (id) ON DELETE CASCADE
        )
      `, (err) => {
        if (err) {
          console.error('Erro ao criar tabela reservations:', err.message);
          reject(err);
        } else {
          ensureCarsLocationIdColumn()
            .then(() => {
              console.log('Tabelas criadas com sucesso.');
              resolve();
            })
            .catch((migrationErr) => {
              console.error('Erro ao migrar tabela cars (locationId):', migrationErr.message);
              reject(migrationErr);
            });
        }
      });
    });
  });
};

// Função para executar queries
const runQuery = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function(err) {
      if (err) {
        reject(err);
      } else {
        resolve({ id: this.lastID, changes: this.changes });
      }
    });
  });
};

// Função para buscar dados
const getQuery = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) {
        reject(err);
      } else {
        resolve(row);
      }
    });
  });
};

// Função para buscar múltiplos dados
const allQuery = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) {
        reject(err);
      } else {
        resolve(rows);
      }
    });
  });
};

// Fechar conexão com o banco
const closeDatabase = () => {
  return new Promise((resolve, reject) => {
    db.close((err) => {
      if (err) {
        reject(err);
      } else {
        console.log('Conexão com o banco de dados fechada.');
        resolve();
      }
    });
  });
};

module.exports = {
  db,
  initDatabase,
  runQuery,
  getQuery,
  allQuery,
  closeDatabase
};
