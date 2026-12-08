import { useState } from 'react'
import { MoonIcon, ShareIcon, SunIcon } from 'lucide-react'
import { useThemeMode } from '../hooks/useThemeMode'
import { ShareModal } from './ShareModal'
import { Button } from './ui'

/** Share card + theme toggle shown in page headers. */
export function HeaderActions() {
  const { isDark, toggleDark } = useThemeMode()
  const [sharing, setSharing] = useState(false)

  return (
    <>
      <Button onClick={() => setSharing(true)}>
        <ShareIcon size={15} /> Share progress
      </Button>
      <Button variant="ghost" onClick={toggleDark} aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}>
        {isDark ? <SunIcon size={16} /> : <MoonIcon size={16} />}
      </Button>
      {sharing && <ShareModal onClose={() => setSharing(false)} />}
    </>
  )
}
