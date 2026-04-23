import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "陪玩匹配 Agent · MVP",
  description: "自然语言 → AI 解析 → 陪玩卡片推荐（个人学习 demo）",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="zh-CN">
      <body className="bg-zinc-50 text-zinc-900 antialiased">{children}</body>
    </html>
  );
}
