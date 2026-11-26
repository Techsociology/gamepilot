import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './i18n/config'
import { configError } from './data'
import { ErrorBoundary } from './components/ErrorBoundary'

const root = ReactDOM.createRoot(document.getElementById('root')!)

if (configError) {
  // Keep this screen independent of CSS and i18n.
  root.render(
    <div style={{
      minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: '#0a0b11', color: '#e2e4f0', fontFamily: 'system-ui, sans-serif', padding: 24,
    }}>
      <div style={{ maxWidth: 480, border: '1.5px solid #ff2d78', borderRadius: 10, padding: 24 }}>
        <h1 style={{ fontSize: 18, color: '#ff6096', marginBottom: 12 }}>Configuration error</h1>
        <p style={{ fontSize: 14, lineHeight: 1.5, marginBottom: 12 }}>
          GamePilot couldn't start because of a configuration problem:
        </p>
        <pre style={{
          background: '#13162a', border: '1px solid #1e2240', borderRadius: 6,
          padding: 12, fontSize: 13, whiteSpace: 'pre-wrap', wordBreak: 'break-word',
        }}>{configError}</pre>
        <p style={{ fontSize: 13, color: '#6b7199', marginTop: 12 }}>
          Check your .env file (VITE_DATA_PROVIDER and the matching VITE_* keys), then reload.
        </p>
      </div>
    </div>
  )
} else {
  root.render(
    <React.StrictMode>
      <ErrorBoundary>
        <App />
      </ErrorBoundary>
    </React.StrictMode>
  )
}
