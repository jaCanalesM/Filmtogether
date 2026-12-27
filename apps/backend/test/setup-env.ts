// Se ejecuta antes de importar la aplicación: ConfigModule lee el entorno al
// importarse, y sin esto las pruebas usarían la base de datos de desarrollo.
const testDatabaseUrl = process.env.TEST_DATABASE_URL;
if (!testDatabaseUrl) {
  throw new Error('Define TEST_DATABASE_URL para ejecutar las pruebas e2e');
}
process.env.DATABASE_URL = testDatabaseUrl;
process.env.JWT_SECRET = 'secreto-exclusivo-para-pruebas-e2e-0123456789';
