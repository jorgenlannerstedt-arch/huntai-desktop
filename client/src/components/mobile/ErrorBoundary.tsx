import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  error?: Error;
}

interface ErrorBoundaryProps {
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    // Update state so the next render will show the fallback UI
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    // Log the error for hunting safety debugging
    console.error('🚨 HUNTING SAFETY: Critical error caught by boundary:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      // Custom fallback UI for hunting safety
      return this.props.fallback || (
        <div className="flex items-center justify-center h-screen bg-red-900 text-white p-4">
          <div className="text-center">
            <h2 className="text-xl font-bold mb-4">🚨 HUNTING SAFETY ERROR</h2>
            <p className="mb-4">A critical error occurred in the navigation system.</p>
            <p className="mb-4">For your safety, please:</p>
            <ul className="text-left mb-4">
              <li>• Use backup navigation methods</li>
              <li>• Inform hunt leader of technical issues</li>
              <li>• Stay in safe designated areas</li>
            </ul>
            <button 
              onClick={() => window.location.reload()} 
              className="bg-orange-600 hover:bg-orange-700 px-4 py-2 rounded"
            >
              Restart Application
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}