export type ChatCartItem = {
  id: number
  materialName: string
  quantity: string
  unit: string
  supplierName: string | null
  supplierPublic: boolean
  needsMaterialReview: boolean
}

export type ChatCart = {
  conversationId: string
  version: number
  items: ChatCartItem[]
}

export type TelegramPreview = {
  code: string
  preview: string
  version: number
  expiresAt: string
}

export type ChatResponse = {
  jawaban: string
  outcome?: string
  cart?: ChatCart
  telegram?: TelegramPreview
}
