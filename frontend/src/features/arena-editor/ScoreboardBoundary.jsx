import { Component } from 'react';

export default class ScoreboardBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed
      ? <div role="status">Live match scoreboard unavailable. Arena remains available.</div>
      : this.props.children;
  }
}
