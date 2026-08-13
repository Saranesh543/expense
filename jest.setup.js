let mockUuidCounter = 0;
jest.mock('uuid', () => ({
  v4: () => 'mock-uuid-' + (++mockUuidCounter)
}));

jest.mock('expo-sqlite', () => {
  const Database = require('better-sqlite3');
  return {
    openDatabaseSync: (name) => {
      // Create an in-memory db for testing
      const db = new Database(':memory:');
      
      return {
        execSync: (sql) => db.exec(sql),
        runSync: (sql, params = []) => db.prepare(sql).run(params),
        getFirstSync: (sql, params = []) => db.prepare(sql).get(params),
        getAllSync: (sql, params = []) => db.prepare(sql).all(params),
        withTransactionSync: (cb) => {
          const transaction = db.transaction(cb);
          transaction();
        },
        closeSync: () => db.close()
      };
    }
  };
});
