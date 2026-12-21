// Server-side feature flags. Anything not ready for advocates stays off unless
// its FEATURE_* variable is exactly "true". Read at app start-up.
const on = (name) => String(process.env[name] || '').toLowerCase() === 'true';

function readFlags() {
  return {
    marketplace: on('FEATURE_MARKETPLACE'), // lawyers + consultations
    orgs: on('FEATURE_ORGS'),
    citizenChat: on('FEATURE_CITIZEN_CHAT'),
  };
}

module.exports = { readFlags };
