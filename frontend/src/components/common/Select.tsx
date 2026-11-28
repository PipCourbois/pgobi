/**
 * Select Component
 *
 * Reusable dropdown select component with consistent styling.
 * Used for axis selection, encoding selection, etc.
 */

interface SelectOption {
  value: string
  label: string
}

interface SelectProps {
  value: string | null
  options: SelectOption[]
  onChange: (value: string) => void
  label?: string
  placeholder?: string
  className?: string
}

export function Select({
  value,
  options,
  onChange,
  label,
  placeholder = 'Select...',
  className = '',
}: SelectProps) {
  return (
    <div className={`flex flex-col gap-2 ${className}`}>
      {label && (
        <label className="text-sm font-medium text-gray-700">{label}</label>
      )}
      <select
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value)}
        className="px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white text-gray-900"
      >
        <option value="" disabled>
          {placeholder}
        </option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  )
}
