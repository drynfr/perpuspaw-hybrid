require("reflect-metadata");
const { AppDataSource } = require("../dist/config/data-source");
const app = require("../dist/app").default;

let initPromise = null;

async function ensureDb() {
  if (AppDataSource.isInitialized) return;
  if (!initPromise) {
    initPromise = AppDataSource.initialize()
      .then(() => undefined)
      .catch((err) => {
        initPromise = null;
        throw err;
      });
  }
  await initPromise;
}

module.exports = async function handler(req, res) {
  await ensureDb();
  return app(req, res);
};
