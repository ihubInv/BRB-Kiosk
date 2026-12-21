import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/baloo-2/500.css'
import '@fontsource/baloo-2/700.css'
import '@fontsource/baloo-2/800.css'
import './index.css'
import App from './App'
import { applyPack } from './content/pack'
import { kiosk } from './lib/kiosk'

// Load the newest validated content pack (if the server sent one) before first render.
kiosk
  .getContent()
  .catch(() => null)
  .then((pack) => {
    if (pack) applyPack(pack)
    createRoot(document.getElementById('root')).render(
      <StrictMode>
        <App />
      </StrictMode>
    )
  })
