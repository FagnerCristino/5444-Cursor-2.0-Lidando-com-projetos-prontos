const fs = require('fs');
const path = require('path');
const { initDatabase, runQuery, closeDatabase } = require('./database');

// Ler dados do server.json
const serverDataPath = path.join(__dirname, 'database', 'server.json');
const serverData = JSON.parse(fs.readFileSync(serverDataPath, 'utf8'));

const seedDatabase = async (shouldCloseDatabase = true) => {
  try {
    console.log('Iniciando seed do banco de dados...');
    
    // Inicializar banco de dados
    if (shouldCloseDatabase) {
      await initDatabase();
    }
    
    // Limpar dados existentes
    await runQuery('DELETE FROM "Cars"');
    await runQuery('DELETE FROM "Categories"');
    
    // Inserir categorias
    console.log('Inserindo categorias...');
    for (const category of serverData.category) {
      await runQuery(
        'INSERT INTO "Categories" (id, title, description) VALUES (?, ?, ?)',
        [category.id, category.title, category.description]
      );
    }

    // Fetch locations so we can assign a pickup location to each car
    const locationRows = await new Promise((resolve, reject) => {
      const { db } = require('./database');
      db.all('SELECT id FROM "Locations" ORDER BY id', [], (err, rows) => {
        if (err) reject(err);
        else resolve(rows || []);
      });
    });
    const locationIds = locationRows.map((r) => r.id).filter((id) => typeof id === 'number');
    
    // Inserir carros
    console.log('Inserindo carros...');
    for (const car of serverData.car) {
      const locationId =
        locationIds.length > 0
          ? locationIds[(Number(car.id) - 1) % locationIds.length]
          : null;
      await runQuery(
        `INSERT INTO "Cars" (id, title, shortTitle, description, categoryId, locationId, price, image, specs, features) 
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          car.id,
          car.title,
          car.shortTitle,
          car.description,
          car.categoryId,
          locationId,
          car.price,
          car.image,
          JSON.stringify(car.specs),
          JSON.stringify(car.features)
        ]
      );
    }
    
    console.log('Seed concluído com sucesso!');
    console.log(`- ${serverData.category.length} categorias inseridas`);
    console.log(`- ${serverData.car.length} carros inseridos`);
    
  } catch (error) {
    console.error('Erro durante o seed:', error);
  } finally {
    if (shouldCloseDatabase) {
      await closeDatabase();
    }
  }
};

// Executar seed se o arquivo for chamado diretamente
if (require.main === module) {
  seedDatabase();
}

module.exports = { seedDatabase };
