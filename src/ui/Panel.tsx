import React from "react";

export default function Panel({
  headerLeft,
  headerRight,
  children,
  className = "",
  bodyClassName = "",
  headerClassName = "",
}: {
  headerLeft?: React.ReactNode;
  headerRight?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  bodyClassName?: string;
  headerClassName?: string;
}): React.JSX.Element {
  return (
    <div
      className={`flex max-h-[42vh] max-w-96 flex-col overflow-hidden rounded-3xl border border-white/15 bg-black/20 shadow-[0_30px_90px_rgba(0,0,0,0.45)] backdrop-blur-2xl ${className}`}
    >
      {headerLeft || headerRight ? (
        <div
          className={`flex items-center justify-between gap-4 border-b border-white/10 px-6 py-4 ${headerClassName}`}
        >
          <div className="min-w-0">{headerLeft}</div>
          {headerRight ? (
            <div className="flex items-center gap-2">{headerRight}</div>
          ) : null}
        </div>
      ) : null}
      <div className={`min-h-0 flex-1 ${bodyClassName}`}>{children}</div>
    </div>
  );
}
