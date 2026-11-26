import { Component, type ReactNode } from 'react'
import i18n from 'i18next'

// Catches rendering errors.
export class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  constructor(props: { children: ReactNode }) {
    super(props)
    this.state = { error: null }
  }

  static getDerivedStateFromError(error: Error) {
    return { error }
  }

  componentDidCatch(error: Error, info: { componentStack: string }) {
    // eslint-disable-next-line no-console
    console.error('Uncaught render error:', error, info.componentStack)
  }

  render() {
    if (this.state.error) {
      return (
        <div style={{
          minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
          background: '#0a0b11', color: '#e2e4f0', fontFamily: 'system-ui, sans-serif', padding: 24,
        }}>
          <div style={{ maxWidth: 480, border: '1.5px solid #ff2d78', borderRadius: 10, padding: 24 }}>
            <h1 style={{ fontSize: 18, color: '#ff6096', marginBottom: 12 }}>{i18n.t('error.title', 'Something went wrong')}</h1>
            <p style={{ fontSize: 14, lineHeight: 1.5, marginBottom: 12 }}>
              {this.state.error.message || String(this.state.error)}
            </p>
            <button
              onClick={() => { this.setState({ error: null }); window.location.href = '/' }}
              style={{
                background: '#00ffe7', color: '#0a0b11', border: 'none', borderRadius: 8,
                padding: '8px 16px', fontWeight: 700, cursor: 'pointer',
              }}
            >
              {i18n.t('error.home', 'Back to home')}
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}
