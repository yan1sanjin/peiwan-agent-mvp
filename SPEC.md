# peiwan-agent-mvp · 项目规格文档

> 用途：在另一台机器上把这份文档丢给 Claude（或任何 AI coding agent），它可以**不依赖上下文**地把整个项目重建一次。也可用于未来自己对照升级 / 重构。

---

## 1. 产品定位（必须保留的诚实表述）

- **本质**：个人学习 demo。目的是巩固 Agent 开发全链路能力。
- **不是**：可落地的产品。作为独立垂类 Agent 必死。
- **要落地的唯一路径**：嵌入比心 / 鱼泡 / 好玩这种**千万级用户的大型陪玩 App**。单个俱乐部 / 小 SaaS 的规模不足以支撑业务闭环。
- **README 必须以这段诚实定位开头**，不要吹成"改变行业的 AI 产品"。

---

## 2. 技术选型（严格遵守）

| 层级 | 选型 | 版本范围 | 备注 |
|---|---|---|---|
| 框架 | Next.js | `^14.2.15` | App Router（不用 pages router） |
| 语言 | TypeScript | `^5.6.0` | strict mode 打开 |
| UI | React | `^18.3.1` | |
| 样式 | Tailwind CSS | `^3.4.13` | + autoprefixer, postcss |
| LLM 协议 | Vercel AI SDK | `^4.0.0` | 用 `generateObject` |
| LLM Provider | `@ai-sdk/deepseek` | `^0.1.0` | 模型 ID：`deepseek-chat` |
| Schema 校验 | zod | `^3.23.8` | 结构化输出必需 |
| 数据存储 | 内存数组 | — | mock data，不接 DB |

**不要引入**：数据库（Postgres / Prisma / pgvector）、身份认证（NextAuth）、状态管理（Zustand / Redux）、UI 组件库（shadcn / antd）——保持轻量。

---

## 3. 文件结构（必须一致）

```
peiwan-agent-mvp/
├── .env.example              # 占位符版本，不能有真实 key
├── .gitignore                # 必须包含 .env*.local / .next / node_modules
├── README.md                 # 诚实定位 + 启动说明 + 扩展方向
├── SPEC.md                   # 本文件
├── app/
│   ├── layout.tsx            # 根布局，加载 globals.css
│   ├── globals.css           # Tailwind base/components/utilities + 字体
│   ├── page.tsx              # 主页：表单 + 结果渲染 + 卡片（client component）
│   └── api/
│       └── match/
│           └── route.ts      # 后端：LLM 解析 + 匹配
├── lib/
│   └── companions.ts         # Companion 类型 + 25 条 mock 数据 + RANK_SCORE
├── next.config.mjs           # reactStrictMode: true 即可
├── package.json
├── postcss.config.mjs        # 标准 Tailwind + autoprefixer
├── tailwind.config.ts        # content 路径 + brand 色系
└── tsconfig.json             # Next.js 标准配置 + paths "@/*"
```

---

## 4. 核心数据模型（lib/companions.ts）

### 类型定义

```ts
export type Vibe = "娱乐" | "技术";

export type GameLevel = {
  game: string;
  rank: string;
  rankScore: number;   // 1-10，数值化段位，用于跟 LLM 解析出的 minRankScore 比较
  peakRank?: string;   // 可选巅峰段位描述
};

export type Companion = {
  id: string;          // "c001", "c002"...
  name: string;        // 中文昵称
  avatar: string;      // emoji 字符，如 "🍇" "🧋" "🐺"
  gender: "女" | "男";
  age: number;
  games: GameLevel[];  // 至少 1 个，最多 2-3 个
  vibes: Vibe[];       // 至少 1 个，最多 2 个
  rating: number;      // 4.5 - 5.0 之间，保留 2 位小数
  pricePerHour: number;// 28 - 200 之间，CNY
  completedOrders: number; // 200 - 5000 之间
  tags: string[];      // 3-4 个描述性标签
  description: string; // 一句话自我介绍
};
```

### 段位数值化映射表（必须包含）

```ts
export const RANK_SCORE: Record<string, number> = {
  青铜: 1, 白银: 2, 黄金: 3, 铂金: 4, 钻石: 5,
  星耀: 6, 王者: 7, 最强王者: 8,
  大师: 7, 宗师: 8,
  战神: 8, 超级王牌: 7, 星钻: 6,
  "WL 6": 4, "WL 7": 5, "WL 8": 6,  // 原神世界等级
  大地球: 6, 全球: 7,  // CS2
};
```

### 25 条陪玩 mock 数据的生成规则

- **游戏覆盖（必须）**：王者荣耀、英雄联盟、和平精英、原神、CS2、DNF、永劫无间、LOL手游
- **段位分布**：每个游戏必须有高段（王者/大师/战神）+ 中段（钻石/星耀）+ 低段（黄金/铂金）代表
- **风格分布**：娱乐型约 40%，技术型约 40%，双兼约 20%
- **价格分布**：28 / 38 / 48 / 58 / 68 / 78 / 88 / 118 / 128 / 148 / 158 / 168 / 180 / 188 / 200，覆盖低中高
- **评分分布**：4.60 - 4.96 之间，高评分的 + 高单量的占约 1/3
- **性别**：女陪玩约 60%（符合行业实际），男陪玩约 40%
- **头像**：全部用 emoji（🍇🧋🎮🐰🐺🌼🗡️🍬♠️🍮⚡🍫⛈️🍑🪶🫘🌙🍃🌑🥐🌾☁️🌲🥤⚙️ 等）
- **tags**：要体现差异化特征（"国服前 100"、"声音甜"、"教学型"、"FPS 老炮"、"中单专精"、"学生党"等）

### 3 条示例数据（参照这个风格生成剩下 22 条）

```ts
{
  id: "c001",
  name: "蓝莓酱",
  avatar: "🍇",
  gender: "女",
  age: 23,
  games: [{ game: "王者荣耀", rank: "最强王者", rankScore: 8, peakRank: "国服前 100" }],
  vibes: ["技术"],
  rating: 4.95,
  pricePerHour: 168,
  completedOrders: 3421,
  tags: ["国服前 100", "射手专精", "教学型", "温柔"],
  description: "王者荣耀最强王者，国服射手前 100。带你从青铜到星耀，可教学可carry。",
},
{
  id: "c008",
  name: "糖糖",
  avatar: "🍬",
  gender: "女",
  age: 20,
  games: [
    { game: "王者荣耀", rank: "铂金", rankScore: 4 },
    { game: "英雄联盟", rank: "黄金", rankScore: 3 },
  ],
  vibes: ["娱乐"],
  rating: 4.75,
  pricePerHour: 38,
  completedOrders: 612,
  tags: ["新手向", "陪聊为主", "不卷段位"],
  description: "段位不高，但陪聊一流，适合下班放松的朋友。",
},
{
  id: "c009",
  name: "老 K",
  avatar: "♠️",
  gender: "男",
  age: 32,
  games: [{ game: "CS2", rank: "大地球", rankScore: 6 }, { game: "CS2", rank: "全球", rankScore: 7 }],
  vibes: ["技术"],
  rating: 4.96,
  pricePerHour: 200,
  completedOrders: 2987,
  tags: ["CSGO 老炮", "枪法教学", "战术复盘"],
  description: "10 年 CS 老炮，G2 段位稳定，可做 1v1 训练。",
},
```

### 导出约定

```ts
export const COMPANIONS: Companion[] = [ /* 25 条 */ ];
export const SUPPORTED_GAMES = Array.from(
  new Set(COMPANIONS.flatMap((c) => c.games.map((g) => g.game)))
).sort();
```

---

## 5. 后端 API 设计（app/api/match/route.ts）

### 路由契约

- 方法：`POST`
- 路径：`/api/match`
- 入参：`{ userInput: string }` —— 用户的自然语言需求
- 出参：`{ need: Need, matches: MatchedCompanion[] }`
  - 错误：`{ error: string }` + status 400/500

### 运行时配置

```ts
export const runtime = "nodejs";
export const maxDuration = 60;
```

### Zod Schema（LLM 结构化输出）

```ts
const NeedSchema = z.object({
  game: z.string().describe(`用户想玩的游戏，必须是以下之一：${SUPPORTED_GAMES.join(" / ")}。若用户没说清楚，选最接近的一个。`),
  minRankScore: z.number().int().min(0).max(10).describe(
    "用户对陪玩段位的最低要求 (0-10)。0=无要求；3=黄金；5=钻石；6=星耀；7=王者/大师；8=最强王者/宗师/战神。用户明说'上分'或'技术'或'教学'时，默认至少 5。"
  ),
  vibe: z.enum(["娱乐", "技术", "皆可"]).describe(
    "用户偏好的陪玩风格。用户提'上分/教学/卡段'→技术；提'开心/陪聊/放松/声控'→娱乐；没说清楚→皆可。"
  ),
  maxPrice: z.number().optional().describe("用户的最高预算（每小时人民币），没提就不返回此字段。"),
  reasoning: z.string().describe("一句话解释你为什么这样解析用户的需求。"),
});
```

### LLM 调用（关键 Prompt，必须逐字保留）

```ts
const { object: need } = await generateObject({
  model: deepseek("deepseek-chat"),
  schema: NeedSchema,
  prompt: `你是一个陪玩匹配助手，负责把用户的自然语言需求解析成结构化查询。

支持的游戏清单：${SUPPORTED_GAMES.join(" / ")}

用户的需求描述如下：
"""
${userInput}
"""

请严格按 schema 输出 JSON。`,
  temperature: 0.3,
});
```

### 匹配打分算法（`rankCompanions` 函数）

对 COMPANIONS 逐条打分：

```
初始分 = 0

1) 游戏匹配：
   - 如果不会这个游戏 → 直接跳过（return null）
   - 会 → +50，理由："会玩 {game}"

2) 段位匹配：
   - 段位 >= minRankScore → +20 + (多出的段位差 × 3)，理由："段位 {rank}（满足要求）"
   - 段位 < minRankScore → -30，理由："段位 {rank}（低于期望）"

3) 风格匹配：
   - vibe === "皆可" 或 陪玩 vibes 包含用户 vibe → +15，理由："风格匹配（娱乐 / 技术）"
   - 不匹配 → -15

4) 预算匹配（如果用户指定了 maxPrice）：
   - 价格 <= maxPrice → +10，理由："价格 ¥X/h 在预算内"
   - 价格 > maxPrice → -20，理由："价格 ¥X/h 超预算"

5) 质量微调：
   - (rating - 4.5) × 20     → 高分陪玩加分
   - min(completedOrders / 200, 10)  → 多单量加分但封顶 10

最终：
- 按 score 降序排序
- 取前 6 条返回
- 每条附 matchScore (取整) + matchReasons 数组
```

### 错误处理

- `userInput` 为空 → 400 + `{ error: "userInput 不能为空" }`
- LLM / 匹配异常 → 500 + `{ error: "LLM 调用或匹配失败：${err.message}" }`
- 日志：`console.error("[match] error", err)`

---

## 6. 前端设计（app/page.tsx）

### 组件结构

```
<main>
  <header>
    <Badge>🎮 MVP · 嵌入业务型 Agent</Badge>
    <h1>陪玩匹配 <span>Agent</span></h1>
    <p>用一句话描述你的需求...</p>
  </header>

  <Card>  {/* 输入区 */}
    <label>你想要什么样的陪玩？</label>
    <textarea placeholder="例如：..." rows={3} />
    <ExampleChips />  {/* 4 个示例 prompt 的快捷按钮 */}
    <Button>🔍 让 AI 帮我匹配</Button>
  </Card>

  {error && <ErrorPanel />}

  {need && (
    <NeedResultCard>
      <Chip label="游戏" value={need.game} />
      <Chip label="最低段位" value={scoreToRank(need.minRankScore)} />
      <Chip label="风格" value={need.vibe} />
      {need.maxPrice && <Chip label="预算" value={`¥${need.maxPrice}/h`} />}
      <p>💭 {need.reasoning}</p>
    </NeedResultCard>
  )}

  {matches.length > 0 && (
    <section>
      <h2>为你匹配了 {matches.length} 位陪玩师</h2>
      <Grid cols={2}>
        {matches.map(c => <CompanionCard key={c.id} companion={c} />)}
      </Grid>
    </section>
  )}

  <footer>
    MVP by sanjin · Next.js + Vercel AI SDK + DeepSeek · 验证"嵌入业务型 Agent 能活"的判断
  </footer>
</main>
```

### CompanionCard 组件内部结构

```
<article>
  <header>
    <Avatar />                 {/* 大圆形，显示 emoji */}
    <Info>                     {/* 名字 + 性别年龄 tag + 评分/单量 */}
    <Price>¥{n}/小时</Price>
  </header>

  <description />              {/* 陪玩自我介绍 */}

  <tags />                     {/* 最多 4 个 tag */}

  <MatchReasonBlock>           {/* AI 推荐理由（必须！区别于普通陪玩卡片的关键）*/}
    <title>🎯 AI 推荐理由</title>
    <ul>
      {reasons.map(r => <li>· {r}</li>)}
    </ul>
  </MatchReasonBlock>

  <Button>立即下单</Button>
</article>
```

### 4 个示例 Prompt（必须保留，方便用户快速试用）

```ts
const EXAMPLES = [
  "我周五晚上想打王者上分，从星耀冲王者，找技术好的大神带我，预算 150 以内",
  "和平精英娱乐局，声音甜的妹妹，陪聊就行，不用太强",
  "想找个 LOL 大师段位的教我中单对线，英语能沟通更好",
  "原神深渊打不过，需要带过 12 层的陪玩帮我一下",
];
```

### 状态管理（useState，不引入外部状态库）

```ts
const [userInput, setUserInput] = useState("");
const [loading, setLoading] = useState(false);
const [error, setError] = useState<string | null>(null);
const [need, setNeed] = useState<Need | null>(null);
const [matches, setMatches] = useState<MatchedCompanion[]>([]);
```

### scoreToRank 辅助函数

```ts
function scoreToRank(score: number): string {
  if (score >= 8) return "最强王者 / 宗师 / 战神";
  if (score >= 7) return "王者 / 大师";
  if (score >= 6) return "星耀";
  if (score >= 5) return "钻石";
  if (score >= 4) return "铂金";
  if (score >= 3) return "黄金";
  return "不限";
}
```

---

## 7. 样式系统

### Tailwind 自定义色系（紫色调）

```ts
// tailwind.config.ts
theme: {
  extend: {
    colors: {
      brand: {
        50: "#fdf4ff",
        100: "#fae8ff",
        500: "#a855f7",
        600: "#9333ea",
        700: "#7e22ce",
      },
    },
  },
},
```

### 关键样式约定

- **整体背景**：`bg-zinc-50` + `text-zinc-900`
- **卡片**：`rounded-2xl bg-white p-6 shadow-sm ring-1 ring-zinc-200`
- **主按钮**：`rounded-lg bg-brand-600 hover:bg-brand-700 text-white`
- **次要按钮**：`rounded-full bg-zinc-100 hover:bg-zinc-200 text-zinc-600 text-xs`
- **Chip**：`rounded-full bg-white px-3 py-1 text-xs shadow-sm ring-1 ring-zinc-200`
- **成功色块**（Need 解析结果）：`bg-gradient-to-br from-brand-50 to-purple-50 ring-1 ring-brand-100`
- **错误色块**：`bg-red-50 text-red-700 ring-1 ring-red-200`
- **AI 推荐理由块**：`rounded-lg bg-brand-50/60 p-3` + 图标 🎯
- **字体**：`-apple-system, BlinkMacSystemFont, "PingFang SC", "Segoe UI", Helvetica, "Microsoft YaHei", sans-serif`

### 响应式

- 卡片网格：`grid gap-4 sm:grid-cols-2`（移动端单列，桌面双列）
- 顶部标题：`text-4xl sm:text-5xl`
- 整体容器：`mx-auto max-w-4xl`

---

## 8. 环境变量

### .env.example（模板，可以 commit）

```
# DeepSeek API Key — 在 https://platform.deepseek.com/ 申请
DEEPSEEK_API_KEY=sk-your-deepseek-key-here

# 复制此文件为 .env.local 并填入真实的 key:
# cp .env.example .env.local
```

### .env.local（本地真实 key，**一定要 gitignore**）

```
DEEPSEEK_API_KEY=sk-xxxxxxxxxxxxxxxxxxxx
```

### .gitignore 关键规则

```
/node_modules
/.next/
.env*.local
.env
.DS_Store
next-env.d.ts
*.tsbuildinfo
```

---

## 9. 启动与开发流程

```bash
# 1. 安装依赖
npm install

# 2. 配置 API key
cp .env.example .env.local
# 编辑 .env.local，填 DeepSeek Key

# 3. 启动
npm run dev
# 访问 http://localhost:3000
```

### 验收标准（功能跑通判定）

- [ ] 页面加载正常，能看到输入框和 4 个示例按钮
- [ ] 点击任一示例按钮 → 自动填充 textarea
- [ ] 提交后显示 loading 态，按钮变"AI 正在分析需求..."
- [ ] 500ms - 3s 内：
  - 上方出现"AI 解析结果"紫色色块，显示 game / 段位 / 风格 / 预算 chip + reasoning
  - 下方出现 2x3 网格，6 张陪玩卡片
  - 每张卡片底部必须有 "🎯 AI 推荐理由" 列表
- [ ] 主动输入奇怪 prompt（如"你好"）→ 有合理降级或 error 处理
- [ ] 未配置 API key → 前端显示红色 error 框，提示"检查 .env.local"

---

## 10. README 必须包含的框架

1. **诚实定位标题卡**（放最上方）：`⚠️ 个人学习 demo，不宣称商业可行性`
2. **为什么做这个**（两个动机）：
   - 给自己的技能库加一块拼图（独立跑通 Agent 全链路）
   - 用熟悉的陪玩行业做题材（比烂大街的 RAG-over-PDF 更贴业务）
3. **关于"能不能变成产品"**（诚实判断）：
   - ❌ 独立产品：必死
   - ❌ 单俱乐部 SaaS：TAM 太小
   - ✅ 嵌入比心 / 鱼泡 / 好玩这种千万级大型陪玩 App
4. **技术链路图**（ASCII 或用 markdown 箭头）
5. **技术选型表**
6. **启动指南**
7. **扩展方向**（扩充数据 / 向量召回 / 多轮对话 / 用户画像 / 反馈闭环 / UI 深化）
8. **关联作品**（MCP Server demo / 公开复盘文章）

---

## 11. Git commit message 约定

用 Conventional Commits 中文变体：

```
feat: 初始化 peiwan-agent-mvp — 陪玩 AI 匹配 Agent 学习 demo

技术链路：自然语言需求 → DeepSeek 解析 → Zod 结构化输出 →
内存 RAG 打分召回 → 业务型陪玩卡片 UI（附 AI 推荐理由）

- 技术栈：Next.js 14 + Vercel AI SDK + DeepSeek + Tailwind + TS
- 数据：25 条陪玩 mock 数据，覆盖 6+ 款主流游戏
- 定位：个人技能建设作品，不宣称商业可行性
```

---

## 12. 重新生成时给 AI 的一句话指令

> "基于这份 SPEC.md，完整生成 peiwan-agent-mvp 项目。保留第 1 节的诚实定位（不要改成吹嘘式），严格使用第 2 节的技术栈版本，第 4 节的 25 条 mock 数据按规则生成可以微调但必须覆盖所有列出的游戏和段位档次，第 5 节的 Prompt 文本逐字保留，第 7 节的紫色色系照搬。产出完整可跑通的项目。"

---

## 13. 上下文延续（如果需要关联到我的简历与其他作品）

如果 AI 问起"为什么做这个、放在简历哪里"，关键信息：

- **作者**：sanjin（6 年前端转 AI 产品方向）
- **这个作品在简历里的位置**：第六节「个人作品」中的第 2 件，排在 sanjin-mcp-demo（第 1 件）之后、公开复盘文章之前
- **对应的公开复盘文章**：《我做过的 4 个 AI 产品，死了 3 个》——里面提出的"三档能活的 Agent"框架中，这个作品演示"第二档（嵌入业务型）"长什么样，**但不是真的嵌入——只是演示**
- **相关个人作品仓库**：
  - `sanjin-mcp-demo`（Browser MCP Server，11 工具 + AI Planning，独立作者）
  - 简历仓库：见本地 `~/Desktop/code/简历/AI产品经理-简历-sanjin-2026-04.md`

---

**文档版本**：v1.0 · 2026-04-23
**作者**：sanjin（通过 Claude Code 协作整理）
