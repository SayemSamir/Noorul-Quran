import React from 'react';

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error): void {
    console.error('App error caught by boundary:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#f8f6f0] text-[#052e24] p-6">
          <div className="max-w-sm w-full rounded-2xl border border-[#052e24]/15 bg-white p-6 text-center space-y-4 shadow-sm font-bengali">
            <h1 className="text-lg font-bold text-[#0b4635]">সাময়িক ত্রুটি হয়েছে</h1>
            <p className="text-sm opacity-80 leading-relaxed">
              অনুগ্রহ করে পৃষ্ঠাটি পুনরায় লোড করুন। আপনার সংরক্ষিত বুকমার্ক ও অফলাইন বই নিরাপদ আছে।
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 rounded-xl bg-[#101b17] hover:bg-[#17251f] text-[#f0d99a] text-sm font-bold cursor-pointer transition"
            >
              পুনরায় লোড করুন
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
