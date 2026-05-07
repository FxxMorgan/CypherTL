import app from "./app.js";
import { env } from "./config/env.js";
import { closeDb, pingDb } from "./db/mysql.js";
import { closeRedis, connectRedis } from "./db/redis.js";

let server;

async function startServer() {
  await pingDb();
  console.log("[boot] MariaDB OK");

  try {
    await connectRedis();
    console.log("[boot] Redis OK");
  } catch (error) {
    console.warn("[boot] Redis no disponible, se continua sin cache:", error.message);
  }

  server = app.listen(env.port, () => {
    console.log(`[boot] API escuchando en puerto ${env.port}`);
  });
}

async function shutdown(signal) {
  console.log(`[shutdown] Senal recibida: ${signal}`);

  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }

  try {
    await closeRedis();
  } catch {
    // noop
  }

  try {
    await closeDb();
  } catch {
    // noop
  }

  process.exit(0);
}

process.on("SIGINT", () => {
  shutdown("SIGINT");
});

process.on("SIGTERM", () => {
  shutdown("SIGTERM");
});

startServer().catch((error) => {
  console.error("[boot] Error fatal iniciando la API:", error);
  process.exit(1);
});
