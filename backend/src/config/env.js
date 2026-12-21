const { z } = require('zod');

// Variables the API cannot run without. In production all are required; in
// development and test only DATABASE_URL and JWT_SECRET are.
const PRODUCTION_REQUIRED = ['DATABASE_URL', 'JWT_SECRET', 'REFRESH_TOKEN_PEPPER', 'FRONTEND_URL'];
const ALWAYS_REQUIRED = ['DATABASE_URL', 'JWT_SECRET'];

const nonEmpty = z.string().trim().min(1);

function validateEnv(env = process.env) {
  const required = env.NODE_ENV === 'production' ? PRODUCTION_REQUIRED : ALWAYS_REQUIRED;
  const schema = z.object(Object.fromEntries(required.map((k) => [k, nonEmpty])));
  const result = schema.safeParse(env);
  if (result.success) return { ok: true, missing: [] };
  // Only variable NAMES are reported, never values.
  const missing = [...new Set(result.error.issues.map((i) => String(i.path[0])))].sort();
  return { ok: false, missing };
}

function assertEnv(env = process.env, { exit = process.exit, log = console.error } = {}) {
  const { ok, missing } = validateEnv(env);
  if (!ok) {
    log(`Missing required environment variables: ${missing.join(', ')}`);
    exit(1);
  }
  return ok;
}

module.exports = { validateEnv, assertEnv, PRODUCTION_REQUIRED, ALWAYS_REQUIRED };
