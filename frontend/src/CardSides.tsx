import type { CardData } from './cards'

export function CardSides({ card }: { card: CardData }) {
  return (
    <dl className="card-sides">
      <div>
        <dt className="language-tag">EN</dt>
        <dd lang="en">
          {card.en_text ?? '—'}
        </dd>
      </div>
      <div>
        <dt className="language-tag language-tag-ru">RU</dt>
        <dd lang="ru">
          {card.ru_text ?? '—'}
        </dd>
      </div>
    </dl>
  )
}
