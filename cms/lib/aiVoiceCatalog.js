const GEMINI_VOICES = [
  ['Achernar', 'female'],
  ['Achird', 'male'],
  ['Algenib', 'male'],
  ['Algieba', 'male'],
  ['Alnilam', 'male'],
  ['Aoede', 'female'],
  ['Autonoe', 'female'],
  ['Callirrhoe', 'female'],
  ['Charon', 'male'],
  ['Despina', 'female'],
  ['Enceladus', 'male'],
  ['Erinome', 'female'],
  ['Fenrir', 'male'],
  ['Gacrux', 'female'],
  ['Iapetus', 'male'],
  ['Kore', 'female'],
  ['Laomedeia', 'female'],
  ['Leda', 'female'],
  ['Orus', 'male'],
  ['Pulcherrima', 'female'],
  ['Puck', 'male'],
  ['Rasalgethi', 'male'],
  ['Sadachbia', 'male'],
  ['Sadaltager', 'male'],
  ['Schedar', 'male'],
  ['Sulafat', 'female'],
  ['Umbriel', 'male'],
  ['Vindemiatrix', 'female'],
  ['Zephyr', 'female'],
  ['Zubenelgenubi', 'male'],
]

const GEMINI_MODELS = [
  {
    id: 'gemini-3.8-flash-lite-tts',
    status: 'ga',
    accountTier: 'free',
    displayName: 'Gemini 3.8 Flash-Lite TTS (Free)',
    notes: 'Fast v1beta Interactions TTS narration using the configured Free-tier Gemini key; Hindi (hi-IN) supported.',
  },
  {
    id: 'gemini-3.8-flash-tts',
    status: 'ga',
    accountTier: 'paid',
    displayName: 'Gemini 3.8 Flash TTS',
    notes: 'Studio-grade v1beta Interactions TTS narration; explicit Paid selection required.',
  },
  {
    id: 'gemini-2.5-flash-tts',
    status: 'ga',
    accountTier: 'paid',
    displayName: 'Gemini 2.5 Flash TTS (Paid)',
    notes: 'Low-latency controllable narration; explicit Paid selection required.',
  },
  {
    id: 'gemini-2.5-flash-lite-preview-tts',
    status: 'preview',
    accountTier: 'paid',
    displayName: 'Gemini 2.5 Flash Lite TTS Preview (Paid)',
    notes: 'Single-speaker preview model; explicit Paid selection required.',
  },
  {
    id: 'gemini-2.5-pro-tts',
    status: 'ga',
    accountTier: 'paid',
    displayName: 'Gemini 2.5 Pro TTS (Paid)',
    notes: 'High-control long-form model; explicit Paid selection required.',
  },
]

const SARVAM_VOICES = [
  {
    voiceId: 'anand_hi_documentary',
    displayName: 'Anand',
    languageCode: 'hi-IN',
    languageKind: 'hindi',
    gender: 'male',
    style: 'documentary',
    verification: 'official-catalog',
  },
  {
    voiceId: 'shubh_hi_customer',
    displayName: 'Shubh',
    languageCode: 'hi-IN',
    languageKind: 'hindi',
    gender: 'male',
    style: 'customer',
    verification: 'official-catalog',
  },
  {
    voiceId: 'shubh_hi_ecomm',
    displayName: 'Shubh',
    languageCode: 'hi-IN',
    languageKind: 'hindi',
    gender: 'male',
    style: 'ecommerce',
    verification: 'official-catalog',
  },
  {
    voiceId: 'aayan_hi_conversational',
    displayName: 'Aayan',
    languageCode: 'hi-IN',
    languageKind: 'hindi',
    gender: 'male',
    style: 'conversational',
    verification: 'official-catalog',
  },
  {
    voiceId: 'roopa_hi_narration',
    displayName: 'Roopa',
    languageCode: 'hi-IN',
    languageKind: 'hindi',
    gender: 'female',
    style: 'narration',
    verification: 'official-catalog',
  },
  {
    voiceId: 'ishita_hi_devotional',
    displayName: 'Ishita',
    languageCode: 'hi-IN',
    languageKind: 'hindi',
    gender: 'female',
    style: 'devotional',
    verification: 'official-catalog',
  },
  {
    voiceId: 'aparna_hi_customer',
    displayName: 'Aparna',
    languageCode: 'hi-IN',
    languageKind: 'hindi',
    gender: 'female',
    style: 'customer',
    verification: 'official-catalog',
  },
  {
    voiceId: 'kavya_hi_conversational',
    displayName: 'Kavya',
    languageCode: 'hi-IN',
    languageKind: 'hindi',
    gender: 'female',
    style: 'conversational',
    verification: 'official-catalog',
  },
  {
    voiceId: 'sunny_en_social',
    displayName: 'Sunny',
    languageCode: 'en-IN',
    languageKind: 'english',
    gender: 'male',
    style: 'social',
    verification: 'official-catalog',
  },
  {
    voiceId: 'shubh_en_recovery',
    displayName: 'Shubh',
    languageCode: 'en-IN',
    languageKind: 'english',
    gender: 'male',
    style: 'recovery',
    verification: 'official-catalog',
  },
  {
    voiceId: 'rohan_en_recovery',
    displayName: 'Rohan',
    languageCode: 'en-IN',
    languageKind: 'english',
    gender: 'male',
    style: 'recovery',
    verification: 'official-catalog',
  },
  {
    voiceId: 'dev_en_recovery',
    displayName: 'Dev',
    languageCode: 'en-IN',
    languageKind: 'english',
    gender: 'male',
    style: 'recovery',
    verification: 'official-catalog',
  },
  {
    voiceId: 'simran_en_sales',
    displayName: 'Simran',
    languageCode: 'en-IN',
    languageKind: 'english',
    gender: 'female',
    style: 'sales',
    verification: 'official-catalog',
  },
  {
    voiceId: 'aparna_en_companion',
    displayName: 'Aparna',
    languageCode: 'en-IN',
    languageKind: 'english',
    gender: 'female',
    style: 'companion',
    verification: 'official-catalog',
  },
  {
    voiceId: 'sanchita_en_companion',
    displayName: 'Sanchita',
    languageCode: 'en-IN',
    languageKind: 'english',
    gender: 'female',
    style: 'companion',
    verification: 'official-catalog',
  },
  {
    voiceId: 'zarina_en_conversation',
    displayName: 'Zarina',
    languageCode: 'en-IN',
    languageKind: 'english',
    gender: 'female',
    style: 'conversation',
    verification: 'official-catalog',
  },
  {
    voiceId: 'simran_enhi_customer',
    displayName: 'Simran',
    languageCode: 'hi-IN',
    languageKind: 'hinglish',
    gender: 'female',
    style: 'customer',
    verification: 'official-catalog',
  },
  {
    voiceId: 'ishita_enhi_customer',
    displayName: 'Ishita',
    languageCode: 'hi-IN',
    languageKind: 'hinglish',
    gender: 'female',
    style: 'customer',
    verification: 'official-catalog',
  },
  {
    voiceId: 'shubh_enhi_banking',
    displayName: 'Shubh',
    languageCode: 'hi-IN',
    languageKind: 'hinglish',
    gender: 'male',
    style: 'banking',
    verification: 'official-catalog',
  },
  {
    voiceId: 'shubh_enhi_companion',
    displayName: 'Shubh',
    languageCode: 'hi-IN',
    languageKind: 'hinglish',
    gender: 'male',
    style: 'companion',
    verification: 'official-catalog',
  },
]

function geminiCatalogEntries() {
  return GEMINI_MODELS.flatMap((model) => (
    ['hi-IN', 'en-IN'].flatMap((languageCode) => (
      GEMINI_VOICES.map(([voiceId, gender]) => ({
        provider: 'gemini',
        model: model.id,
        modelStatus: model.status,
        voiceId,
        displayName: voiceId,
        languageCode,
        languageKind: languageCode === 'hi-IN' ? 'hindi' : 'english',
        gender,
        style: 'prompt-controlled',
        verification: 'official-catalog',
      }))
    ))
  ))
}

export const AI_VOICE_CATALOG_VERSION = '2026-12-22'

export function aiVoiceCatalog() {
  return {
    version: AI_VOICE_CATALOG_VERSION,
    providers: [
      {
        id: 'gemini',
        displayName: 'Google Gemini TTS',
        configured: false,
        models: GEMINI_MODELS,
        languages: [
          { code: 'hi-IN', kind: 'hindi', status: 'ga' },
          { code: 'en-IN', kind: 'english', status: 'ga' },
        ],
        voices: geminiCatalogEntries(),
      },
      {
        id: 'sarvam',
        displayName: 'Sarvam Bulbul V4',
        configured: false,
        models: [{
          id: 'bulbul:v4-flash',
          status: 'ga',
          displayName: 'Bulbul V4 Flash',
          notes: 'Persona-based Hindi, Indian English and English-Hindi voices.',
        }],
        languages: [
          { code: 'hi-IN', kind: 'hindi', status: 'ga' },
          { code: 'en-IN', kind: 'english', status: 'ga' },
          { code: 'hi-IN', kind: 'hinglish', status: 'ga' },
        ],
        voices: SARVAM_VOICES.map((voice) => ({ provider: 'sarvam', model: 'bulbul:v4-flash', ...voice })),
      },
    ],
    notes: [
      'Catalog entries are static documentation metadata and do not contact either provider.',
      'Voice suitability for astrology narration is unverified until same-script auditions are generated.',
      'Edge Madhur/Swara are intentionally excluded.',
    ],
  }
}

export function publicAiVoiceCatalog(env = process.env) {
  const catalog = aiVoiceCatalog()
  return {
    ...catalog,
    providers: catalog.providers.map((provider) => ({
      ...provider,
      configured: provider.id === 'gemini'
        ? Boolean(String(env.GEMINI_FREE_TTS_API_KEY || env.GEMINI_API_KEY || '').trim())
        : provider.id === 'sarvam'
          ? Boolean(String(env.SARVAM_API_KEY || '').trim())
          : false,
    })),
  }
}

export function findAiVoice(provider, model, voiceId, languageKind) {
  const selected = aiVoiceCatalog().providers.find((item) => item.id === provider)
  return selected?.voices.find((voice) => (
    voice.model === model
    && voice.voiceId === voiceId
    && voice.languageKind === languageKind
  )) || null
}
