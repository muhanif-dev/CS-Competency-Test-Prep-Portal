import { secondaryButtonClass } from './teacherStyles'

export default function PageControls({ page, totalPages, onChange, disabled = false }) {
  if (totalPages <= 1) return null

  return (
    <div className="flex items-center justify-between gap-2">
      <button type="button" className={secondaryButtonClass} disabled={disabled || page <= 1} onClick={() => onChange(page - 1)}>Previous</button>
      <span className="text-center text-xs text-gray-600">Page {page} of {totalPages}</span>
      <button type="button" className={secondaryButtonClass} disabled={disabled || page >= totalPages} onClick={() => onChange(page + 1)}>Next</button>
    </div>
  )
}
