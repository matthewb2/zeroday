"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/components/AuthProvider";

type Channel = {
  id: string;
  name: string;
  icon: string;
  description: string;
};

type ChatMessage = {
  id: string;
  authorId: number | null;
  authorName: string;
  content: string;
  createdAt: string;
};

const CHANNELS: Channel[] = [
  { id: "general", name: "일반", icon: "#", description: "팀 전체 공지와 자유로운 대화" },
  { id: "vuln-share", name: "취약점-공유", icon: "#", description: "취약점/패치 정보 공유" },
  { id: "notice", name: "공지", icon: "#", description: "중요한 안내 사항" },
];

function storageKey(channelId: string) {
  return `zerodaynet_chat_${channelId}`;
}

function seedMessages(channelId: string): ChatMessage[] {
  const now = new Date().toISOString();
  if (channelId === "general") {
    return [
      {
        id: "seed-1",
        authorId: null,
        authorName: "ZeroDayNet",
        content: "ZeroDayNet 워크스페이스에 오신 것을 환영합니다. 취약점 패턴과 보안 이슈를 팀과 함께 공유해 보세요.",
        createdAt: now,
      },
    ];
  }
  if (channelId === "vuln-share") {
    return [
      {
        id: "seed-2",
        authorId: null,
        authorName: "ZeroDayNet",
        content: "이 채널에서 CVE/CWE 패턴, 재현 방법, 방어 코드에 대한 이야기를 나눠보세요.",
        createdAt: now,
      },
    ];
  }
  return [
    {
      id: "seed-3",
      authorId: null,
      authorName: "ZeroDayNet",
      content: "공지 채널입니다. 중요한 업데이트를 여기에 남겨주세요.",
      createdAt: now,
    },
  ];
}

function loadMessages(channelId: string): ChatMessage[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(storageKey(channelId));
    if (!raw) return seedMessages(channelId);
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed as ChatMessage[];
    return seedMessages(channelId);
  } catch {
    return seedMessages(channelId);
  }
}

function saveMessages(channelId: string, messages: ChatMessage[]) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(storageKey(channelId), JSON.stringify(messages));
}

function formatTime(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString("ko-KR", {
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function avatarColor(name: string) {
  const colors = ["#1d9bd1", "#e01e5a", "#2eb67d", "#ecb22e", "#7c3aed", "#0f766e"];
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  return colors[hash % colors.length];
}

export function SlackApp() {
  const { user, logout } = useAuth();
  const [activeChannelId, setActiveChannelId] = useState(CHANNELS[0].id);
  const [messagesByChannel, setMessagesByChannel] = useState<Record<string, ChatMessage[]>>({});
  const [draft, setDraft] = useState("");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);

  const activeChannel = useMemo(
    () => CHANNELS.find((c) => c.id === activeChannelId) ?? CHANNELS[0],
    [activeChannelId]
  );

  useEffect(() => {
    const next: Record<string, ChatMessage[]> = {};
    for (const ch of CHANNELS) next[ch.id] = loadMessages(ch.id);
    setMessagesByChannel(next);
  }, []);

  useEffect(() => {
    // scroll to bottom on channel/messages change
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [activeChannelId, messagesByChannel[activeChannelId]?.length]);

  const messages = messagesByChannel[activeChannelId] ?? [];

  const sendMessage = () => {
    const content = draft.trim();
    if (!content || !user) return;
    const msg: ChatMessage = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      authorId: user._id,
      authorName: user.name || user.email || "사용자",
      content,
      createdAt: new Date().toISOString(),
    };
    setMessagesByChannel((prev) => {
      const nextList = [...(prev[activeChannelId] ?? []), msg];
      const next = { ...prev, [activeChannelId]: nextList };
      saveMessages(activeChannelId, nextList);
      return next;
    });
    setDraft("");
  };

  const handleComposerKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const displayName = user?.name || user?.email || "사용자";
  const initial = displayName.trim().charAt(0).toUpperCase() || "U";

  return (
    <div className="h-screen bg-white text-slate-900 flex overflow-hidden">
      {/* Mobile top bar */}
      <div className="md:hidden fixed top-0 inset-x-0 z-30 h-12 bg-[#3F0E40] text-white flex items-center justify-between px-3">
        <button
          type="button"
          onClick={() => setMobileNavOpen((v) => !v)}
          className="inline-flex items-center gap-2 rounded px-2 py-1 hover:bg-white/10"
          aria-label="메뉴 열기"
        >
          <i className="bi bi-list text-lg" aria-hidden="true" />
          <span className="text-sm font-semibold">ZeroDayNet</span>
        </button>
        <span className="text-sm font-medium truncate">#{activeChannel.name}</span>
      </div>

      {/* Sidebar */}
      <aside
        className={`${mobileNavOpen ? "flex" : "hidden"} md:flex w-72 shrink-0 flex-col bg-[#3F0E40] text-[#f3e8f3] pt-12 md:pt-0 fixed md:static inset-y-0 left-0 z-40`}
      >
        <div className="px-4 py-4 border-b border-white/10">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-base font-extrabold text-white tracking-tight">ZeroDayNet</p>
              <p className="mt-0.5 flex items-center gap-1.5 text-xs text-[#d7c6d7]">
                <span className="inline-block h-2 w-2 rounded-full bg-[#2BAC76]" />
                {displayName}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setMobileNavOpen(false)}
              className="md:hidden rounded p-1 hover:bg-white/10 text-white"
              aria-label="메뉴 닫기"
            >
              <i className="bi bi-x-lg" aria-hidden="true" />
            </button>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-2 py-3 space-y-5">
          <div>
            <p className="px-2 mb-1 text-xs font-semibold text-[#d7c6d7] uppercase tracking-wide">채널</p>
            <ul className="space-y-0.5">
              {CHANNELS.map((ch) => {
                const active = ch.id === activeChannelId;
                return (
                  <li key={ch.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveChannelId(ch.id);
                        setMobileNavOpen(false);
                      }}
                      className={`w-full flex items-center gap-2 rounded-md px-2 py-1.5 text-sm text-left transition ${
                        active ? "bg-[#1164A3] text-white" : "text-[#e6d6e6] hover:bg-white/10"
                      }`}
                    >
                      <span className="text-[#c9b7c9] font-medium">{ch.icon}</span>
                      <span className="truncate">{ch.name}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          <div>
            <p className="px-2 mb-1 text-xs font-semibold text-[#d7c6d7] uppercase tracking-wide">메뉴</p>
            <ul className="space-y-0.5">
              <li>
                <Link href="/patterns" className="flex items-center gap-2 rounded-md px-2 py-1.5 text-sm text-[#e6d6e6] hover:bg-white/10">
                  <i className="bi bi-shield-lock" aria-hidden="true" />
                  <span>취약점 패턴</span>
                </Link>
              </li>
              <li>
                <Link href="/patterns/new" className="flex items-center gap-2 rounded-md px-2 py-1.5 text-sm text-[#e6d6e6] hover:bg-white/10">
                  <i className="bi bi-plus-square" aria-hidden="true" />
                  <span>새 취약점 등록</span>
                </Link>
              </li>
              <li>
                <Link href="/me" className="flex items-center gap-2 rounded-md px-2 py-1.5 text-sm text-[#e6d6e6] hover:bg-white/10">
                  <i className="bi bi-person" aria-hidden="true" />
                  <span>내 정보</span>
                </Link>
              </li>
            </ul>
          </div>
        </nav>

        <div className="border-t border-white/10 p-3 space-y-2">
          <div className="flex items-center gap-2 px-1">
            <div
              className="h-8 w-8 rounded-md flex items-center justify-center text-white text-sm font-bold shrink-0"
              style={{ backgroundColor: avatarColor(displayName) }}
            >
              {initial}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-white truncate">{displayName}</p>
              <p className="text-[11px] text-[#d7c6d7] truncate">{user?.email}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={logout}
            className="w-full flex items-center justify-center gap-2 rounded-md border border-white/20 px-3 py-2 text-sm font-medium text-white hover:bg-white/10"
          >
            <i className="bi bi-box-arrow-right" aria-hidden="true" />
            로그아웃
          </button>
        </div>
      </aside>

      {mobileNavOpen && (
        <button
          type="button"
          className="md:hidden fixed inset-0 z-30 bg-black/30"
          onClick={() => setMobileNavOpen(false)}
          aria-label="메뉴 닫기"
        />
      )}

      {/* Main chat area */}
      <main className="flex-1 min-w-0 flex flex-col pt-12 md:pt-0 bg-white">
        <header className="h-14 shrink-0 border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-slate-500 font-semibold">#</span>
              <h1 className="text-[15px] font-extrabold text-slate-900 truncate">{activeChannel.name}</h1>
            </div>
            <p className="text-xs text-slate-500 truncate">{activeChannel.description}</p>
          </div>
          <div className="hidden sm:flex items-center gap-2 text-xs text-slate-500">
            <i className="bi bi-chat-left-text" aria-hidden="true" />
            <span>{messages.length}개 메시지</span>
          </div>
        </header>

        <div ref={listRef} className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 space-y-4">
          {messages.length === 0 ? (
            <div className="h-full flex items-center justify-center text-sm text-slate-500">
              아직 메시지가 없습니다. 첫 메시지를 보내보세요.
            </div>
          ) : (
            messages.map((msg, idx) => {
              const prev = messages[idx - 1];
              const sameAuthor =
                prev &&
                prev.authorName === msg.authorName &&
                new Date(msg.createdAt).getTime() - new Date(prev.createdAt).getTime() < 5 * 60 * 1000;
              return (
                <div key={msg.id} className={`flex gap-3 ${sameAuthor ? "pt-0.5" : "pt-1"}`}>
                  <div className="w-9 shrink-0">
                    {!sameAuthor && (
                      <div
                        className="h-9 w-9 rounded-lg flex items-center justify-center text-white text-sm font-bold"
                        style={{ backgroundColor: avatarColor(msg.authorName) }}
                      >
                        {msg.authorName.trim().charAt(0).toUpperCase() || "U"}
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    {!sameAuthor && (
                      <div className="flex items-baseline gap-2">
                        <span className="text-sm font-bold text-slate-900">{msg.authorName}</span>
                        <span className="text-[11px] text-slate-500">{formatTime(msg.createdAt)}</span>
                      </div>
                    )}
                    <p className="text-sm leading-relaxed text-slate-800 whitespace-pre-wrap break-words">
                      {msg.content}
                    </p>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="shrink-0 border-t border-slate-200 px-4 sm:px-6 py-4 bg-white">
          <div className="rounded-xl border border-slate-300 focus-within:border-slate-400 focus-within:ring-2 focus-within:ring-[#4A154B]/10 overflow-hidden">
            <textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={handleComposerKeyDown}
              rows={3}
              placeholder={`#${activeChannel.name}에 메시지 보내기`}
              className="w-full resize-none px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
            />
            <div className="flex items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-3 py-2">
              <p className="text-[11px] text-slate-500">
                <span className="font-medium">Enter</span> 전송 · <span className="font-medium">Shift+Enter</span> 줄바꿈
              </p>
              <button
                type="button"
                onClick={sendMessage}
                disabled={!draft.trim()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#007a5a] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#00684c] disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <i className="bi bi-send" aria-hidden="true" />
                보내기
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
