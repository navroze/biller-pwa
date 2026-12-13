import React from 'react';

interface AppLoaderProps {
  message: string | null;
}

export const AppLoader: React.FC<AppLoaderProps> = ({ message }) => {
  if (!message) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center gap-3.5 bg-[#F2F2F7] dark:bg-black text-[var(--text-secondary)] text-[13px] font-medium"
    >
      <div className="w-[34px] h-[34px] rounded-full border-[3px] border-iosBlue/20 border-t-iosBlue animate-spin" />
      <span>{message}</span>
    </div>
  );
};
