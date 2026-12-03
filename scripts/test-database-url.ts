import "dotenv/config";

export function getLocalTestDatabaseUrl(): string {
  const connectionString = process.env.TEST_DATABASE_URL;
  if (!connectionString) {
    throw new Error(
      "Set TEST_DATABASE_URL to the local shop_test database before running database tests.",
    );
  }

  const url = new URL(connectionString);
  const localHosts = new Set(["localhost", "127.0.0.1", "[::1]"]);
  if (
    url.protocol !== "postgresql:" ||
    !localHosts.has(url.hostname.toLowerCase()) ||
    decodeURIComponent(url.pathname) !== "/shop_test"
  ) {
    throw new Error(
      "Safety check failed: database tests require a local PostgreSQL database named shop_test.",
    );
  }

  return connectionString;
}
