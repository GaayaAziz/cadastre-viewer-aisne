import { Module, Global } from '@nestjs/common';
import { Pool } from 'pg';

export const DATABASE_POOL = 'DATABASE_POOL';

/**
 * Module base de données (PostgreSQL/PostGIS)
 *
 * - Expose un `pg.Pool` partagé (connexion poolée) à travers l'application.
 * - Le module est marqué `@Global()` pour éviter de devoir l'importer partout :
 *   tout module peut injecter DATABASE_POOL.
 *
 * Configuration:
 * - La connexion est pilotée via `DATABASE_URL` 
 * - Le conteneur PostGIS est lancé via docker-compose (image postgis/postgis).
 */
@Global()
@Module({
  providers: [
    {
      provide: DATABASE_POOL,
      useFactory: () => {
        // Pool de connexions PostgreSQL (réutilisé par les repositories)
        return new Pool({
          connectionString: process.env.DATABASE_URL,
        });
      },
    },
  ],
  exports: [DATABASE_POOL],
})
export class DatabaseModule {}
