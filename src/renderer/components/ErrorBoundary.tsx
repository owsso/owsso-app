import { Component, type ErrorInfo, type ReactNode } from 'react'

interface Props {
  children: ReactNode
}

interface State {
  error: Error | null
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Unhandled render error:', error, info.componentStack)
  }

  private handleRetry = (): void => {
    this.setState({ error: null })
  }

  render(): ReactNode {
    if (this.state.error) {
      return (
        <div className="min-h-screen bg-dark flex items-center justify-center px-6">
          <div
            className="w-full max-w-lg rounded-2xl border border-behind/30 bg-panel p-8 text-center"
            role="alert"
          >
            <p className="text-tag font-mono tracking-[0.2em] text-behind uppercase mb-3">
              Something went wrong
            </p>
            <h1 className="text-heading-sm font-semibold text-primary-text mb-2">
              Owsso OS hit an unexpected error
            </h1>
            <p className="text-body-sm text-muted mb-4 break-words">
              {this.state.error.message || 'An unknown error occurred.'}
            </p>
            <button
              type="button"
              onClick={this.handleRetry}
              className="rounded-md bg-accent px-4 py-2 text-body-sm font-semibold text-primary-text hover:opacity-90 transition-opacity"
            >
              Try again
            </button>
          </div>
        </div>
      )
    }

    return this.props.children
  }
}
