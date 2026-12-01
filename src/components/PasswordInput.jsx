import { Eye, EyeOff } from 'lucide-react'
import { useState } from 'react'

export default function PasswordInput({ id, className = '', ...props }) {
  const [visible, setVisible] = useState(false)
  const Icon = visible ? EyeOff : Eye
  const action = visible ? 'Hide password' : 'Show password'

  return (
    <div className="relative">
      <input
        {...props}
        id={id}
        type={visible ? 'text' : 'password'}
        autoCapitalize="none"
        spellCheck={false}
        className={`${className} pr-11`}
      />
      <button
        type="button"
        aria-label={action}
        aria-controls={id}
        title={action}
        onClick={() => setVisible((current) => !current)}
        className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-xl text-gray-500 transition hover:text-ulm-purple focus-visible:outline-2 focus-visible:outline-ulm-purple"
      >
        <Icon className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  )
}
