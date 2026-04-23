import { NextResponse } from "next/server";
import { generateObject } from "ai";
import { deepseek } from "@ai-sdk/deepseek";
import { z } from "zod";
import { COMPANIONS, SUPPORTED_GAMES, type Companion } from "@/lib/companions";

export const runtime = "nodejs";
export const maxDuration = 60;

const NeedSchema = z.object({
  game: z
    .string()
    .describe(
      `用户想玩的游戏，必须是以下之一：${SUPPORTED_GAMES.join(
        " / "
      )}。若用户没说清楚，选最接近的一个。`
    ),
  minRankScore: z
    .number()
    .int()
    .min(0)
    .max(10)
    .describe(
      "用户对陪玩段位的最低要求 (0-10)。0=无要求；3=黄金；5=钻石；6=星耀；7=王者/大师；8=最强王者/宗师/战神。用户明说'上分'或'技术'或'教学'时，默认至少 5。"
    ),
  vibe: z
    .enum(["娱乐", "技术", "皆可"])
    .describe(
      "用户偏好的陪玩风格。用户提'上分/教学/卡段'→技术；提'开心/陪聊/放松/声控'→娱乐；没说清楚→皆可。"
    ),
  maxPrice: z
    .number()
    .nullable()
    .describe("用户的最高预算（每小时人民币），没提就填 null。"),
  reasoning: z.string().describe("一句话解释你为什么这样解析用户的需求。"),
});

const TurnSchema = z.object({
  action: z
    .enum(["ask", "match"])
    .describe(
      "ask=信息不足需要追问用户；match=信息已经够了可以进行匹配。"
    ),
  question: z
    .string()
    .nullable()
    .describe(
      "当 action=ask 时，这里填一条要问用户的问题（口语化、一次只问一件事）；action=match 时填 null。"
    ),
  need: NeedSchema.nullable().describe(
    "当 action=match 时，这里填完整的结构化需求；action=ask 时填 null。"
  ),
});

export type Need = z.infer<typeof NeedSchema>;

export type MatchedCompanion = Companion & {
  matchScore: number;
  matchReasons: string[];
};

type Message = { role: "user" | "assistant"; content: string };

type ScoreResult = {
  companion: Companion;
  score: number;
  reasons: string[];
};

function rankCompanions(companions: Companion[], need: Need): MatchedCompanion[] {
  const scored: ScoreResult[] = [];

  for (const c of companions) {
    const gameLevel = c.games.find((g) => g.game === need.game);
    if (!gameLevel) continue;

    let score = 0;
    const reasons: string[] = [];

    score += 50;
    reasons.push(`会玩 ${gameLevel.game}`);

    if (gameLevel.rankScore >= need.minRankScore) {
      const extra = gameLevel.rankScore - need.minRankScore;
      score += 20 + extra * 3;
      reasons.push(`段位 ${gameLevel.rank}（满足要求）`);
    } else {
      score -= 30;
      reasons.push(`段位 ${gameLevel.rank}（低于期望）`);
    }

    const userVibe = need.vibe;
    const vibeMatch =
      userVibe === "皆可" || c.vibes.includes(userVibe as "娱乐" | "技术");
    if (vibeMatch) {
      score += 15;
      reasons.push(`风格匹配（${c.vibes.join(" / ")}）`);
    } else {
      score -= 15;
    }

    const maxPrice = need.maxPrice;
    if (typeof maxPrice === "number") {
      if (c.pricePerHour <= maxPrice) {
        score += 10;
        reasons.push(`价格 ¥${c.pricePerHour}/h 在预算内`);
      } else {
        score -= 20;
        reasons.push(`价格 ¥${c.pricePerHour}/h 超预算`);
      }
    }

    score += (c.rating - 4.5) * 20;
    score += Math.min(c.completedOrders / 200, 10);

    scored.push({ companion: c, score, reasons });
  }

  scored.sort((a, b) => b.score - a.score);

  return scored.slice(0, 6).map((s) => ({
    ...s.companion,
    matchScore: Math.round(s.score),
    matchReasons: s.reasons,
  }));
}

function formatHistory(messages: Message[]): string {
  return messages
    .map((m) => (m.role === "user" ? `用户：${m.content}` : `助手：${m.content}`))
    .join("\n");
}

export async function POST(req: Request) {
  try {
    const { messages } = (await req.json()) as { messages?: Message[] };

    if (!Array.isArray(messages) || messages.length === 0) {
      return NextResponse.json(
        { error: "messages 不能为空" },
        { status: 400 }
      );
    }

    const last = messages[messages.length - 1];
    if (!last || last.role !== "user" || !last.content?.trim()) {
      return NextResponse.json(
        { error: "最后一条必须是用户消息" },
        { status: 400 }
      );
    }

    const { object: turn } = await generateObject({
      model: deepseek("deepseek-chat"),
      schema: TurnSchema,
      mode: "json",
      prompt: `你是一个陪玩匹配助手，通过多轮对话收集用户需求，然后进行匹配。

支持的游戏清单：${SUPPORTED_GAMES.join(" / ")}

【收集规则】
1. 必须知道的信息：游戏名（必须是上面清单里的一个）
2. 锦上添花的信息：风格（娱乐 / 技术 / 皆可）、段位要求、预算
3. 如果已有游戏名，且从对话中能合理推断出风格，就可以直接 action=match
4. 如果缺少游戏名，必须 action=ask，问"你想玩什么游戏？（${SUPPORTED_GAMES.join(" / ")}）"
5. 如果有游戏名但风格完全判断不出来（例如"帮我找个王者陪玩"），可以 action=ask 问"你是想上分还是娱乐陪聊？"
6. 任何时候只问一个最关键的问题，问题要口语化、简短、自然
7. 对话中已经回答过的问题绝对不要重复问
8. 即使段位 / 预算缺失，只要有游戏 + 风格就可以 match（段位填 0 表示不限，预算填 null 表示不限）

【输出规则】
- action=ask → question 填问题文本，need 填 null
- action=match → need 填完整解析结果，question 填 null
- 不要输出 schema 以外的字段

【对话历史】
${formatHistory(messages)}

请严格按 schema 输出 JSON。`,
      temperature: 0.3,
    });

    if (turn.action === "ask") {
      if (!turn.question) {
        return NextResponse.json(
          { error: "模型要求追问但未提供问题，请重试" },
          { status: 500 }
        );
      }
      return NextResponse.json({ type: "ask", question: turn.question });
    }

    if (!turn.need) {
      return NextResponse.json(
        { error: "模型决定匹配但未提供需求结构，请重试" },
        { status: 500 }
      );
    }

    const matches = rankCompanions(COMPANIONS, turn.need);
    return NextResponse.json({
      type: "match",
      need: turn.need,
      matches,
    });
  } catch (err) {
    const error = err as Error;
    console.error("[match] error", error);
    return NextResponse.json(
      { error: `LLM 调用或匹配失败：${error.message}` },
      { status: 500 }
    );
  }
}
