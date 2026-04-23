"use client";

import { useEffect, useRef, useState } from "react";
import type { Companion } from "@/lib/companions";

type Message = { role: "user" | "assistant"; content: string };

type Need = {
  game: string;
  minRankScore: number;
  vibe: "娱乐" | "技术" | "皆可";
  maxPrice?: number | null;
  reasoning: string;
};

type MatchedCompanion = Companion & {
  matchScore: number;
  matchReasons: string[];
};

type ApiResponse =
  | { type: "ask"; question: string }
  | { type: "match"; need: Need; matches: MatchedCompanion[] }
  | { error: string };

const EXAMPLES = [
  "我周五晚上想打王者上分，从星耀冲王者，找技术好的大神带我，预算 150 以内",
  "和平精英娱乐局，声音甜的妹妹，陪聊就行，不用太强",
  "想找个 LOL 大师段位的教我中单对线，英语能沟通更好",
  "帮我找个陪玩",
];

function scoreToRank(score: number): string {
  if (score >= 8) return "最强王者 / 宗师 / 战神";
  if (score >= 7) return "王者 / 大师";
  if (score >= 6) return "星耀";
  if (score >= 5) return "钻石";
  if (score >= 4) return "铂金";
  if (score >= 3) return "黄金";
  return "不限";
}

export default function Home() {
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [need, setNeed] = useState<Need | null>(null);
  const [matches, setMatches] = useState<MatchedCompanion[]>([]);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, matches, loading]);

  async function send(text: string) {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    const nextMessages: Message[] = [
      ...messages,
      { role: "user", content: trimmed },
    ];
    setMessages(nextMessages);
    setInput("");
    setError(null);
    setNeed(null);
    setMatches([]);
    setLoading(true);

    try {
      const res = await fetch("/api/match", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: nextMessages }),
      });
      const data = (await res.json()) as ApiResponse;
      if (!res.ok || "error" in data) {
        throw new Error(("error" in data && data.error) || `请求失败：${res.status}`);
      }
      if (data.type === "ask") {
        setMessages((prev) => [
          ...prev,
          { role: "assistant", content: data.question },
        ]);
      } else {
        setNeed(data.need);
        setMatches(data.matches);
        setMessages((prev) => [
          ...prev,
          {
            role: "assistant",
            content: `好的 ✨ 根据你的描述，我帮你匹配了 ${data.matches.length} 位陪玩师，请看下方卡片 👇`,
          },
        ]);
      }
    } catch (err) {
      const e = err as Error;
      setError(e.message || "未知错误，请检查 .env.local 中的 DEEPSEEK_API_KEY");
    } finally {
      setLoading(false);
    }
  }

  function reset() {
    setMessages([]);
    setInput("");
    setError(null);
    setNeed(null);
    setMatches([]);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      send(input);
    }
  }

  const hasChat = messages.length > 0;

  return (
    <main className="mx-auto max-w-4xl px-4 py-10 sm:py-14">
      <header className="mb-8 text-center">
        <span className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-3 py-1 text-xs font-medium text-brand-700 ring-1 ring-brand-100">
          🎮 MVP · 嵌入业务型 Agent
        </span>
        <h1 className="mt-4 text-4xl font-bold tracking-tight sm:text-5xl">
          陪玩匹配 <span className="text-brand-600">Agent</span>
        </h1>
        <p className="mt-3 text-sm text-zinc-500 sm:text-base">
          跟 AI 聊聊你想要的陪玩，它会帮你匹配最合适的 6 位。
        </p>
      </header>

      {!hasChat && (
        <section className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-zinc-200">
          <p className="text-sm text-zinc-500">
            点一个例子试试，或直接在下面的输入框用自己的话描述：
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {EXAMPLES.map((ex) => (
              <button
                key={ex}
                type="button"
                onClick={() => send(ex)}
                className="rounded-full bg-zinc-100 px-3 py-1.5 text-xs text-zinc-600 transition hover:bg-zinc-200"
              >
                {ex.length > 28 ? ex.slice(0, 28) + "…" : ex}
              </button>
            ))}
          </div>
        </section>
      )}

      {hasChat && (
        <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-zinc-200 sm:p-6">
          <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
            <span className="text-xs text-zinc-500">💬 与 AI 对话</span>
            <button
              type="button"
              onClick={reset}
              className="text-xs text-zinc-400 transition hover:text-zinc-700"
            >
              重新开始
            </button>
          </div>
          <div className="mt-4 space-y-3">
            {messages.map((m, i) => (
              <ChatBubble key={i} message={m} />
            ))}
            {loading && <TypingBubble />}
          </div>
        </section>
      )}

      <section className="mt-4 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-zinc-200">
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          rows={3}
          disabled={loading}
          placeholder={
            hasChat
              ? "继续补充信息…（Enter 发送，Shift+Enter 换行）"
              : "例如：周末想打王者上分，从星耀冲王者，预算 150 以内"
          }
          className="block w-full resize-none rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-900 outline-none ring-brand-500 focus:bg-white focus:ring-2 disabled:cursor-not-allowed disabled:opacity-60"
        />
        <button
          type="button"
          onClick={() => send(input)}
          disabled={loading || !input.trim()}
          className="mt-3 w-full rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? "AI 正在思考…" : hasChat ? "继续对话" : "🔍 让 AI 帮我匹配"}
        </button>
      </section>

      {error && (
        <div className="mt-6 rounded-2xl bg-red-50 p-4 text-sm text-red-700 ring-1 ring-red-200">
          <div className="font-medium">❌ 出错了</div>
          <div className="mt-1">{error}</div>
          <div className="mt-1 text-xs text-red-500">
            若是 key 问题，请检查根目录的 .env.local 是否正确配置 DEEPSEEK_API_KEY
          </div>
        </div>
      )}

      {need && (
        <section className="mt-6 rounded-2xl bg-gradient-to-br from-brand-50 to-purple-50 p-5 ring-1 ring-brand-100">
          <div className="mb-3 text-sm font-medium text-brand-700">
            ✨ AI 解析结果
          </div>
          <div className="flex flex-wrap gap-2">
            <Chip label="游戏" value={need.game} />
            <Chip label="最低段位" value={scoreToRank(need.minRankScore)} />
            <Chip label="风格" value={need.vibe} />
            {typeof need.maxPrice === "number" && (
              <Chip label="预算" value={`¥${need.maxPrice}/h`} />
            )}
          </div>
          <p className="mt-3 text-sm text-zinc-600">💭 {need.reasoning}</p>
        </section>
      )}

      {matches.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-4 text-lg font-semibold text-zinc-800">
            🎯 为你匹配了 {matches.length} 位陪玩师
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {matches.map((c) => (
              <CompanionCard key={c.id} companion={c} />
            ))}
          </div>
        </section>
      )}

      <div ref={bottomRef} />

      <footer className="mt-16 text-center text-xs text-zinc-400">
        MVP by sanjin · Next.js + Vercel AI SDK + DeepSeek · 验证"嵌入业务型 Agent 能活"的判断
      </footer>
    </main>
  );
}

function ChatBubble({ message }: { message: Message }) {
  const isUser = message.role === "user";
  return (
    <div className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
      <div
        className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-2 text-sm leading-relaxed ${
          isUser
            ? "bg-brand-600 text-white"
            : "bg-zinc-100 text-zinc-800 ring-1 ring-zinc-200"
        }`}
      >
        {message.content}
      </div>
    </div>
  );
}

function TypingBubble() {
  return (
    <div className="flex justify-start">
      <div className="flex items-center gap-1 rounded-2xl bg-zinc-100 px-4 py-3 ring-1 ring-zinc-200">
        <Dot delay="0ms" />
        <Dot delay="150ms" />
        <Dot delay="300ms" />
      </div>
    </div>
  );
}

function Dot({ delay }: { delay: string }) {
  return (
    <span
      className="h-1.5 w-1.5 animate-bounce rounded-full bg-zinc-400"
      style={{ animationDelay: delay }}
    />
  );
}

function Chip({ label, value }: { label: string; value: string }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-xs text-zinc-700 shadow-sm ring-1 ring-zinc-200">
      <span className="text-zinc-400">{label}</span>
      <span className="font-medium text-zinc-900">{value}</span>
    </span>
  );
}

function CompanionCard({ companion: c }: { companion: MatchedCompanion }) {
  return (
    <article className="flex flex-col rounded-2xl bg-white p-5 shadow-sm ring-1 ring-zinc-200 transition hover:shadow-md">
      <header className="flex items-start gap-3">
        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-brand-50 text-3xl ring-1 ring-brand-100">
          {c.avatar}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h3 className="truncate text-base font-semibold text-zinc-900">
              {c.name}
            </h3>
            <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-[11px] text-zinc-600">
              {c.gender} · {c.age}
            </span>
          </div>
          <div className="mt-1 text-xs text-zinc-500">
            ⭐ {c.rating.toFixed(2)} · {c.completedOrders} 单完成
          </div>
        </div>
        <div className="shrink-0 text-right">
          <div className="text-lg font-bold text-brand-600">¥{c.pricePerHour}</div>
          <div className="text-[11px] text-zinc-400">/ 小时</div>
        </div>
      </header>

      <p className="mt-3 text-sm leading-relaxed text-zinc-600">
        {c.description}
      </p>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {c.tags.slice(0, 4).map((t) => (
          <span
            key={t}
            className="rounded-full bg-zinc-100 px-2 py-0.5 text-[11px] text-zinc-600"
          >
            #{t}
          </span>
        ))}
      </div>

      <div className="mt-4 rounded-lg bg-brand-50/60 p-3">
        <div className="text-xs font-medium text-brand-700">🎯 AI 推荐理由</div>
        <ul className="mt-1.5 space-y-0.5 text-xs text-zinc-700">
          {c.matchReasons.map((r, i) => (
            <li key={i}>· {r}</li>
          ))}
        </ul>
      </div>

      <button
        type="button"
        className="mt-4 w-full rounded-lg bg-brand-600 py-2 text-sm font-medium text-white transition hover:bg-brand-700"
      >
        立即下单
      </button>
    </article>
  );
}
