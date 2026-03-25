import { useState } from 'react'
import { Copy, Check } from 'lucide-react'

interface CopyableKeyProps {
  apiKey: string
}

export function CopyableKey({ apiKey }: CopyableKeyProps) {
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    await navigator.clipboard.writeText(apiKey)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="bg-gray-900 rounded-md p-4">
      <p className="text-xs text-gray-400 mb-2">
        Copy this key now. It will not be shown again.
      </p>
      <div className="flex items-center gap-2">
        <code className="text-green-400 text-sm flex-1 break-all font-mono">
          {apiKey}
        </code>
        <button
          onClick={handleCopy}
          className="text-gray-400 hover:text-white shrink-0"
        >
          {copied ? <Check size={18} /> : <Copy size={18} />}
        </button>
      </div>
    </div>
  )
}
