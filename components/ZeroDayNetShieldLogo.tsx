import React from "react";

interface ZeroDayNetShieldLogoProps {
  className?: string;
  iconOnly?: boolean;
}

export function ZeroDayNetShieldLogo({
  className = "",
  iconOnly = false,
}: ZeroDayNetShieldLogoProps) {
  return (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      {/* 미니멀 방패(Shield) SVG 심볼 */}
      <svg
        width="34"
        height="34"
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-label="제로데이넷 방패 로고"
        className="shrink-0"
      >
        {/* 방패 외곽 실루엣 */}
        <path
          d="M18 3.5L30.5 8.5V17.8C30.5 25.4 25.2 31.6 18 33.5C10.8 31.6 5.5 25.4 5.5 17.8V8.5L18 3.5Z"
          fill="#0F172A"
        />

        {/* 중앙 '0' 코어 링 (취약점 감지) */}
        <circle
          cx="18"
          cy="17"
          r="5.2"
          stroke="#F43F5E"
          strokeWidth="2.1"
        />

        {/* 코드 슬래시 (/) */}
        <line
          x1="16.2"
          y1="19.6"
          x2="19.8"
          y2="14.4"
          stroke="#F8FAFC"
          strokeWidth="2"
          strokeLinecap="round"
        />

        {/* 하단 방어 검증 도트 */}
        <circle cx="18" cy="26.5" r="1.8" fill="#10B981" />
      </svg>

      {!iconOnly && (
        <div className="flex items-baseline gap-1.5">
          <span className="text-lg font-extrabold tracking-tight text-slate-900">
            제로데이넷
          </span>
          <span className="font-mono text-xs font-semibold text-slate-400">
            ZeroDayNet
          </span>
        </div>
      )}
    </div>
  );
}