jest.mock('uuid', () => ({
  v4: () => 'test-uuid-' + Math.random().toString(36).substring(2, 9),
}));

jest.mock('expo-sqlite', () => {
  const Database = require('better-sqlite3');
  const dbs = new Map();

  return {
    openDatabaseSync: (name) => {
      if (!dbs.has(name)) {
        dbs.set(name, new Database(':memory:'));
      }
      const db = dbs.get(name);
      
      return {
        execSync: (sql) => db.exec(sql),
        runSync: (sql, params = []) => db.prepare(sql).run(params),
        getFirstSync: (sql, params = []) => db.prepare(sql).get(params),
        getAllSync: (sql, params = []) => db.prepare(sql).all(params),
        withTransactionSync: (cb) => {
          const transaction = db.transaction(cb);
          transaction();
        },
        closeSync: () => {
          // keep open or clear
        }
      };
    }
  };
});
