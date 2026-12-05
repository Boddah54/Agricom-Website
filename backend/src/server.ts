import app, { ensureAppReady } from './app.js';
import { closeDatabase, execute, queryOne } from './db/database.js';
import { getWeatherForAllRegions } from './services/weatherService.js';
import { syncMarketQuotesFromSources } from './services/quotesService.js';

const PORT = Number(process.env.PORT || 3001);

async function bootstrap() {
  await ensureAppReady();

  const server = app.listen(PORT, () => {
    console.log(`Agricom API (Supabase PostgreSQL) em execução na porta ${PORT}`);

    getWeatherForAllRegions(false).catch(() => {});

    queryOne<{ c: string | number }>(
      'SELECT COUNT(*) AS c FROM quote_regions WHERE last_sync_at IS NOT NULL'
    )
      .then((row) => {
        if (Number(row?.c ?? 0) === 0) {
          syncMarketQuotesFromSources().catch(() => {});
        }
      })
      .catch(() => {});

    // Re-sincronização periódica a cada 6 horas em execução local/dedicada
    setInterval(() => {
      syncMarketQuotesFromSources().catch(() => {});
    }, 6 * 60 * 60 * 1000).unref();

    // Manutenção diária: limpa sessões expiradas e mantém últimos 200 logs de sincronização
    setInterval(async () => {
      try {
        await execute('DELETE FROM admin_sessions WHERE expires_at <= $1', [
          new Date().toISOString(),
        ]);
        await execute(
          `DELETE FROM sync_logs
           WHERE id NOT IN (SELECT id FROM sync_logs ORDER BY id DESC LIMIT 200)`
        );
      } catch {
        // Ignora falha silenciosa na limpeza de rotina
      }
    }, 24 * 60 * 60 * 1000).unref();
  });

  function gracefulShutdown(signal: string) {
    console.log(`Recebido ${signal}, encerrando servidor com segurança...`);
    server.close(async () => {
      try {
        await closeDatabase();
      } catch {
        // ignore
      }
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 5000).unref();
  }

  process.on('SIGINT', () => gracefulShutdown('SIGINT'));
  process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
}

bootstrap().catch((err) => {
  console.error('[Backend Startup Error]', err);
  process.exit(1);
});
