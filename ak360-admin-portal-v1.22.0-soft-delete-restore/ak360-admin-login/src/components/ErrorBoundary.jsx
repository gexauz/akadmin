import React from 'react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    // Keep diagnostics local; do not send user data to an undocumented endpoint.
    console.error('AK360 UI render error:', error, info?.componentStack);
  }

  render() {
    if (this.state.error) {
      return <main className="fatal-error-screen" role="alert">
        <div className="fatal-error-card">
          <span className="fatal-error-kicker">AK360 ADMINISTRATION</span>
          <h1>This screen could not be displayed</h1>
          <p>The page encountered an unexpected interface error. Your saved API records have not been changed by this screen error.</p>
          <details><summary>Technical details</summary><pre>{this.state.error.message || 'Unknown rendering error'}</pre></details>
          <button onClick={() => window.location.reload()}>Reload application</button>
        </div>
      </main>;
    }
    return this.props.children;
  }
}
