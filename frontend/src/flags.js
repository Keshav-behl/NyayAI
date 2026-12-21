// Feature flags. Anything not ready for advocates stays hidden until its flag is set to "true"
// in the Vercel/Vite environment. Defaults are OFF.
const on = (v) => String(v ?? '').toLowerCase() === 'true'

export const FLAGS = {
  marketplace: on(import.meta.env.VITE_FEATURE_MARKETPLACE), // Lawyers + Consultations
  orgs: on(import.meta.env.VITE_FEATURE_ORGS),               // Organizations
  citizenChat: on(import.meta.env.VITE_FEATURE_CITIZEN_CHAT),
}

export const DISCLAIMER = 'NyayAI is a research and drafting aid for advocates. It does not give legal advice.'
