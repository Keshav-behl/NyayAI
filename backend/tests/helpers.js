// Integration-test helpers. These tests need a real Postgres (CI provides one)
// and are skipped when DATABASE_URL is not set.
const crypto = require('crypto');

const hasDb = Boolean(process.env.DATABASE_URL);
const describeDb = hasDb ? describe : describe.skip;

// Loads a fresh copy of the app (and its Prisma client) with extra env vars, so
// flags and rate limits read at start-up can differ per test file.
function loadApp(env = {}) {
  const saved = {};
  for (const [k, v] of Object.entries(env)) {
    saved[k] = process.env[k];
    process.env[k] = v;
  }
  let loaded;
  jest.isolateModules(() => {
    loaded = {
      app: require('../src/app'),
      prisma: require('../src/utils/prisma').prisma,
      tokens: require('../src/lib/tokens'),
    };
  });
  loaded.restoreEnv = () => {
    for (const [k, v] of Object.entries(saved)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  };
  return loaded;
}

const PASSWORD = 'Str0ngPassw0rd';
const unique = (label) => `${label}.${crypto.randomBytes(6).toString('hex')}@test.nyayai.local`;

async function createUser(prisma, { role = 'CLIENT', label = 'user' } = {}) {
  const bcrypt = require('bcryptjs');
  return prisma.user.create({
    data: { email: unique(label), passwordHash: await bcrypt.hash(PASSWORD, 4), role },
    select: { id: true, email: true, role: true, tokenVersion: true },
  });
}

function bearer(tokens, user) {
  return `Bearer ${tokens.signAccessToken(user)}`;
}

// Extracts "nyay_rt=..." from a supertest response's Set-Cookie headers.
function refreshCookie(res) {
  const cookies = res.headers['set-cookie'] || [];
  return cookies.find((c) => c.startsWith('nyay_rt=')) || null;
}

const cookiePair = (setCookie) => setCookie && setCookie.split(';')[0];

async function cleanup(prisma, users) {
  const ids = users.filter(Boolean).map((u) => u.id);
  if (ids.length) {
    await prisma.auditLog.deleteMany({ where: { userId: { in: ids } } });
    await prisma.document.deleteMany({ where: { userId: { in: ids } } });
    await prisma.matter.deleteMany({ where: { ownerId: { in: ids } } });
    await prisma.user.deleteMany({ where: { id: { in: ids } } });
  }
  await prisma.$disconnect();
}

module.exports = { hasDb, describeDb, loadApp, createUser, bearer, refreshCookie, cookiePair, cleanup, PASSWORD };
