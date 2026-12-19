import { EventBus } from './EventBus'

export type QualityTier = 'low' | 'medium' | 'high' | 'ultra'

export interface QualityPreset {
  tier: QualityTier
  label: string
  dprCap: number
  pixelBudgetDesktop: number
  pixelBudgetMobile: number
  shadows: boolean
  shadowMapScale: number
  postProcessing: boolean
  bloom: boolean
  floorReflection: boolean
  anisotropy: number
}

export const QUALITY_PRESETS: Record<QualityTier, QualityPreset> = {
  low: {
    tier: 'low',
    label: '省电 (Low)',
    dprCap: 1,
    pixelBudgetDesktop: 1_200_000,
    pixelBudgetMobile: 850_000,
    shadows: false,
    shadowMapScale: 0.5,
    postProcessing: false,
    bloom: false,
    floorReflection: false,
    anisotropy: 1,
  },
  medium: {
    tier: 'medium',
    label: '均衡 (Medium)',
    dprCap: 1.25,
    pixelBudgetDesktop: 2_073_600,
    pixelBudgetMobile: 1_150_000,
    shadows: true,
    shadowMapScale: 0.5,
    postProcessing: true,
    bloom: false,
    floorReflection: false,
    anisotropy: 2,
  },
  high: {
    tier: 'high',
    label: '高画质 (High)',
    dprCap: 1.5,
    pixelBudgetDesktop: 3_072_000,
    pixelBudgetMobile: 1_450_000,
    shadows: true,
    shadowMapScale: 1,
    postProcessing: true,
    bloom: true,
    floorReflection: true,
    anisotropy: 4,
  },
  ultra: {
    tier: 'ultra',
    label: '极致 (Ultra)',
    dprCap: 2,
    pixelBudgetDesktop: 4_800_000,
    pixelBudgetMobile: 2_000_000,
    shadows: true,
    shadowMapScale: 1,
    postProcessing: true,
    bloom: true,
    floorReflection: true,
    anisotropy: 8,
  },
}

const STORAGE_KEY = 'awesomest.quality'

function isQualityTier(value: string | null): value is QualityTier {
  return value === 'low' || value === 'medium' || value === 'high' || value === 'ultra'
}

export class QualityManager {
  private current: QualityTier
  private readonly events = new EventBus<{ change: QualityPreset }>()

  constructor(initialTier?: QualityTier) {
    this.current = initialTier ?? QualityManager.detectDefaultTier()
  }

  static detectDefaultTier(): QualityTier {
    if (typeof location !== 'undefined') {
      const param = new URLSearchParams(location.search).get('quality')
      if (isQualityTier(param)) return param
    }
    try {
      const saved = globalThis.localStorage?.getItem(STORAGE_KEY) ?? null
      if (isQualityTier(saved)) return saved
    } catch {
      // Ignore restricted storage environments.
    }
    const mobile = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches
    return mobile ? 'medium' : 'high'
  }

  get tier(): QualityTier {
    return this.current
  }

  get preset(): QualityPreset {
    return QUALITY_PRESETS[this.current]
  }

  setTier(tier: QualityTier): QualityPreset {
    if (tier === this.current) return this.preset
    this.current = tier
    try {
      globalThis.localStorage?.setItem(STORAGE_KEY, tier)
    } catch {
      // Ignore storage errors.
    }
    const next = this.preset
    this.events.emit('change', next)
    return next
  }

  onChange(handler: (preset: QualityPreset) => void): () => void {
    return this.events.on('change', handler)
  }
}
