// Copyright (C) 2026 Mr-Aurevo-X
// SPDX-License-Identifier: GPL-3.0-or-later

import { Component, type ErrorInfo, type ReactNode } from "react";

type Props = { children: ReactNode };
type State = { failed: boolean };

/** Filet de sécurité : une vue qui plante affiche un message au lieu de laisser la fenêtre blanche. */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  componentDidCatch(error: unknown, info: ErrorInfo): void {
    console.error("CryptoView : vue interrompue", error, info.componentStack);
  }

  render(): ReactNode {
    if (!this.state.failed) return this.props.children;
    return (
      <main className="app">
        <p className="banner" role="alert">
          Une vue de CryptoView a rencontré une donnée inattendue. · A CryptoView view hit unexpected data.
        </p>
        <p className="banner">
          <button type="button" onClick={() => this.setState({ failed: false })}>
            Réessayer · Retry
          </button>
        </p>
      </main>
    );
  }
}
