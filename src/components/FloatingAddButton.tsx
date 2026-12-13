import React from 'react';

interface FloatingAddButtonProps {
  onClick: () => void;
}

export const FloatingAddButton: React.FC<FloatingAddButtonProps> = ({ onClick }) => {
  return (
    <div
      className="fixed bottom-5 right-5 sm:bottom-7 sm:right-8 z-30"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      <button
        type="button"
        onClick={onClick}
        className="h-14 px-5 rounded-full bg-iosBlue text-white font-semibold text-sm shadow-ios-float hover:brightness-105 active:scale-95 transition flex items-center gap-2"
      >
        <svg
          className="w-5 h-5"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M5 12h14" />
          <path d="M12 5v14" />
        </svg>
        <span>Add Subscription</span>
      </button>
    </div>
  );
};
