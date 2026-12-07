// Shared test setup. No .env file is loaded: the database tests take their
// connection only from TEST_DATABASE_URL in the shell (see src/lib/orders.test.ts),
// so nothing on disk, such as a .env.local pulled from Vercel, can point them at
// the app's database.
export {};
