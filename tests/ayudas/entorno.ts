import { existsSync } from 'node:fs';

// Las pruebas leen la base de prueba del mismo .env que el desarrollo.
if (existsSync('.env')) process.loadEnvFile('.env');
