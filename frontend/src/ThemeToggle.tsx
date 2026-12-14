import { useEffect, useState } from 'react'
import { Moon, Sun } from 'lucide-react'
import { Button } from '@/components/ui/button'

type Theme = 'light' | 'dark'

const themeKey = 'my-perfect-flash-cards.theme'
const systemDarkQuery = '(prefers-color-scheme: dark)'

function readTheme(): Theme | null {
  try {
    const saved = localStorage.getItem(themeKey)
    if (saved === 'light' || saved === 'dark') return saved
  } catch {
    // В браузере с ограниченным хранилищем можно переключать тему на этой вкладке.
  }
  return null
}

export function ThemeToggle() {
  const [preference, setPreference] = useState(readTheme)
  const [systemDark, setSystemDark] = useState(() => matchMedia(systemDarkQuery).matches)
  const isDark = preference === null ? systemDark : preference === 'dark'
  const Icon = isDark ? Sun : Moon

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark)
  }, [isDark])

  useEffect(() => {
    if (preference !== null) return

    const query = matchMedia(systemDarkQuery)
    const sync = () => setSystemDark(query.matches)
    sync()
    query.addEventListener('change', sync)
    return () => query.removeEventListener('change', sync)
  }, [preference])

  function toggleTheme() {
    const next = isDark ? 'light' : 'dark'
    setPreference(next)
    try {
      localStorage.setItem(themeKey, next)
    } catch {
      // Тема уже переключена в состоянии компонента.
    }
  }

  return (
    <Button
      type="button"
      variant="outline"
      size="icon"
      className="icon-button theme-toggle"
      aria-label="Тёмная тема"
      aria-pressed={isDark}
      title={isDark ? 'Включить светлую тему' : 'Включить тёмную тему'}
      onClick={toggleTheme}
    >
      <Icon aria-hidden="true" />
    </Button>
  )
}
