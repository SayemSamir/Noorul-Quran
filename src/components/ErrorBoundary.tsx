import React from 'react';
import { getStoredLanguage, translate } from '../i18n/I18nContext';

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('App error caught by boundary:', error, info);
  }

  handleClearAndReload = () => {
    try {
      sessionStorage.clear();
    } catch {
      // ignore
    }
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      const lang = getStoredLanguage();
      return (
        <div
          className={`min-h-screen flex items-center justify-center bg-[#f8f6f0] dark:bg-[#080f0d] text-[#052e24] dark:text-[#f5f2ea] p-6 ${
            lang === 'bn' ? 'font-bengali' : 'font-sans'
          }`}
        >
          <div className="max-w-md w-full rounded-3xl border border-[#d6b36a]/30 bg-white dark:bg-[#101b17] p-6 text-center space-y-4 shadow-xl">
            <div className="w-12 h-12 rounded-2xl bg-[#0b4635] text-[#f0d99a] mx-auto flex items-center justify-center font-bold text-xl">
              ن
            </div>
            <h1 className="text-lg font-bold text-[#0b4635] dark:text-[#f0d99a]">
              {translate(lang, 'error.boundaryTitle')}
            </h1>
            <p className="text-xs opacity-80 leading-relaxed text-[#052e24] dark:text-[#f5f2ea]">
              {translate(lang, 'error.boundaryBody')}
            </p>
            <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="flex-1 py-2.5 px-4 rounded-xl bg-[#0b4635] hover:bg-[#083528] text-[#fcf8f2] text-xs font-bold cursor-pointer transition shadow-xs"
              >
                {translate(lang, 'error.reload')}
              </button>
              <button
                type="button"
                onClick={this.handleClearAndReload}
                className="py-2.5 px-3 rounded-xl border border-[#d6b36a]/40 hover:bg-[#d6b36a]/10 text-xs font-semibold cursor-pointer transition text-[#0b4635] dark:text-[#f0d99a]"
              >
                {translate(lang, 'error.resetCache')}
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
