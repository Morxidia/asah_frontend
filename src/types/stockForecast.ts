export type StockForecastProjection = {
  unit: string
  startingStock: number
  projectedStock: number
  daysUntilEmpty: number | null
  suggestedPurchase: number
  dailyStock: number[]
}

export type StockForecastPage = {
  requestId: string
  page: number
  pageSize: number
  total: number
  horizonDays: number
  model: string | null
  source: 'synthetic_demo' | null
  forecastStatus: 'available' | 'unavailable' | 'empty' | 'insufficient_history'
  demoEnabled: boolean
  items: {
    id: number
    name: string
    unit: string
    stock: number
    minimum: number
    projection: StockForecastProjection | null
  }[]
}
