
try {
  process.loadEnvFile();
} catch {
}

// Optional: point the tests at a separate database.
if (process.env.TEST_DATABASE_URL) {
  process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
}

// Fallback so the tests also work on a machine without a .env file (e.g. CI).
process.env.JWT_SECRET ??= "test-secret-do-not-use-in-production";