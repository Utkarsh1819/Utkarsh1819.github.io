import { Component } from 'react'

/** Renders `fallback` if a child throws (e.g. WebGL unavailable). */
export default class ErrorBoundary extends Component {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch(err) {
    this.props.onError?.(err)
    if (import.meta.env.DEV) console.info('[3D] falling back to static image:', err?.message)
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}
