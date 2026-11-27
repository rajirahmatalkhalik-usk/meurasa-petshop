import { Star } from 'lucide-react'

export function Stars({ value, size = 14, onChange }: { value: number; size?: number; onChange?: (n: number) => void }) {
  return (
    <span className="inline-flex gap-0.5">
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} type="button" disabled={!onChange} onClick={() => onChange?.(n)} className={onChange ? 'cursor-pointer' : 'cursor-default'} aria-label={`${n} bintang`}>
          <Star style={{ width: size, height: size }} className={n <= Math.round(value) ? 'fill-orange text-orange' : 'text-line fill-line'} />
        </button>
      ))}
    </span>
  )
}

export default Stars
