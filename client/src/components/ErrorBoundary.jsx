import { Component } from 'react';
import { AlertTriangle } from 'lucide-react';

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('ErrorBoundary caught an error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-6 text-center text-white">
          <div className="max-w-md w-full bg-slate-900 border border-slate-800 p-8 rounded-2xl space-y-6 shadow-2xl flex flex-col items-center">
            <AlertTriangle className="w-12 h-12 text-rose-500" />
            <h1 className="text-xl font-bold">Something went wrong</h1>
            <p className="text-xs text-slate-400">
              An unexpected error occurred in the application. Please try reloading the page.
            </p>
            <button
              onClick={() => window.location.reload()}
              className="w-full py-2.5 bg-sky-600 hover:bg-sky-500 rounded-xl text-xs font-bold transition-all shadow-md"
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
