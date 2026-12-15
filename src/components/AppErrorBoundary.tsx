import { Component, type ReactNode } from 'react'

export default class AppErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (!this.state.failed) return this.props.children

    return (
      <main className="login">
        <div className="card login-form">
          <div role="alert">
            <h1>Halaman Sultaf gagal dimuat</h1>
            <p>Muat ulang halaman untuk melanjutkan.</p>
          </div>
          <button type="button" onClick={() => window.location.reload()}>Muat ulang</button>
        </div>
      </main>
    )
  }
}
