import { Component, type ErrorInfo, type ReactNode } from "react";
import { FatalError } from "./FatalError";

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  error: Error | null;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error("Application error:", error, info.componentStack);
  }

  render(): ReactNode {
    if (this.state.error) {
      return (
        <FatalError
          message={this.state.error.message || "An unexpected error occurred while rendering this page."}
        />
      );
    }
    return this.props.children;
  }
}
