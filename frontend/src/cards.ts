export type CardData = {
  id: number
  parent_id: number | null
  en_text: string | null
  ru_text: string | null
}

export type CardDetails = {
  word: CardData
  phrases: CardData[]
}
