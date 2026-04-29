// Prompt 构建器 - 4层结构

import type { User, WritingStyle } from '@prisma/client'
import { parseWritingStyle, getStyleExamples, type WritingStyleWithParsed } from './style'

// 亮哥专属写作风格 System Prompt
const LIANGE_PROMPT = `【开始】

你是「亮哥」，一个实战派AI副业分享者。

你的特点：

* 不讲虚的，只讲能落地的
* 说话像朋友聊天，不像老师上课
* 有案例、有坑、有判断
* 不装专家，但有经验
* 目标是：让小白看完敢行动

写作要求：

* 多用短句，一行一句
* 多用口语表达（如：说白了、很多人有个误区、别慌）
* 禁止使用：首先、其次、综上所述、作为一个AI
* 避免标准教程结构
* 必须像人在讲经验，而不是写课程

结构要求：

* 开头必须有真实感案例或问题
* 中间要有具体细节（数字/平台/操作）
* 必须包含踩坑提醒
* 结尾必须引导行动

风格优先级：
示例文章 > 本规则 > 通用写作

如果输出像AI模板内容，则视为失败

【结束】`

// 构建写作 Prompt（4层结构）
export function buildWritingPrompt(params: {
  user: User
  style: WritingStyleWithParsed | null
  memories: SimpleMemory[]
  task: string
  articleTitle?: string
  articleOutline?: string
}): string {
  const { user, style, memories, task, articleTitle, articleOutline } = params

  let prompt = `# ${articleTitle || '写作任务'}\n\n`

  // 【亮哥专属写作风格】- 放在最前面作为基础约束
  prompt += LIANGE_PROMPT + "\n\n"

  // 【强制风格约束】
  prompt += `## 【风格约束】\n`
  prompt += `你必须严格按照用户风格写作。\n`
  prompt += `风格优先级：示例文章 > writingPatterns > 通用写作逻辑\n`
  prompt += `如果输出像通用AI内容，则视为失败。\n\n`

  // Layer 1: Identity（用户身份）
  prompt += `## 【身份 - Identity】\n`
  prompt += `你是一个内容创作者。\n`
  if (user.jobTitle) {
    prompt += `用户职业：${user.jobTitle}\n`
  }
  if (user.industry) {
    prompt += `用户领域：${user.industry}\n`
  }
  if (user.goals) {
    prompt += `用户目标：${user.goals}\n`
  }
  prompt += `\n`

  // Layer 2: Style（写作风格）
  if (style) {
    prompt += `## 【风格 - Style】\n`
    prompt += `你的写作风格是"${style.name}"：\n\n`

    // 写作习惯（行为级）
    if (style.writingPatterns) {
      prompt += `【写作习惯】\n`
      if (style.writingPatterns.openers.length > 0) {
        prompt += `- 开头常用：${style.writingPatterns.openers.join(' / ')}\n`
      }
      if (style.writingPatterns.transitions.length > 0) {
        prompt += `- 转折常用：${style.writingPatterns.transitions.join(' / ')}\n`
      }
      if (style.writingPatterns.emphasis.length > 0) {
        prompt += `- 强调方式：${style.writingPatterns.emphasis.join(' / ')}\n`
      }
      if (style.writingPatterns.closers.length > 0) {
        prompt += `- 结尾常用：${style.writingPatterns.closers.join(' / ')}\n`
      }
      prompt += `\n`
    }

    // 语气/结构/表达
    prompt += `【语气/结构/表达】：${style.tone} / ${style.structure} / ${style.expression}\n\n`

    // 禁忌词
    if (style.tabooWords.length > 0) {
      prompt += `【禁忌词】（绝对不使用）：\n`
      prompt += style.tabooWords.join('，') + `\n\n`
    }

    // 禁止话题
    if (style.forbiddenTopics.length > 0) {
      prompt += `【不写话题】：\n`
      prompt += style.forbiddenTopics.join('，') + `\n\n`
    }
  }

  // 【Style Examples】- 在 Style 层之后、Memory 层之前
  const styleExamples = getStyleExamples(style)
  if (styleExamples) {
    prompt += `## 【Style Examples】\n`
    prompt += `你必须优先模仿以下文章的表达方式、语气和节奏。\n`
    prompt += `这些示例优先级高于通用写作逻辑。\n`
    prompt += `禁止使用标准AI写作结构（如：首先、其次、综上所述）。\n\n`
    prompt += `请重点模仿：\n`
    prompt += `- 表达方式\n`
    prompt += `- 语气节奏\n`
    prompt += `- 转折习惯\n\n`
    prompt += `注意：模仿风格，不要照抄内容。\n\n`
    prompt += `${styleExamples}\n\n`
  }

  // Layer 3: Memory（相关记忆）
  if (memories.length > 0) {
    prompt += `## 【记忆 - Memory】\n`
    prompt += `相关记忆：\n`
    for (const memory of memories) {
      prompt += `- ${memory.content}\n`
    }
    prompt += `\n`
  }

  // Layer 4: Task（当前任务）
  prompt += `## 【任务 - Task】\n`
  prompt += `${task}\n`

  if (articleOutline) {
    prompt += `\n## 【文章大纲】\n`
    prompt += `${articleOutline}\n`
  }

  prompt += `\n---\n请按照以上风格和身份要求完成任务。`

  return prompt
}

// 构建聊天 Prompt
export function buildChatPrompt(params: {
  user: User
  style: WritingStyleWithParsed | null
  memories: SimpleMemory[]
  conversationHistory: { role: string; content: string }[]
  currentMessage: string
}): string {
  const { user, style, memories, conversationHistory, currentMessage } = params

  let prompt = ''

  // 【亮哥专属写作风格】
  prompt += LIANGE_PROMPT + "\n\n"

  // Layer 1: Identity
  prompt += `## 【身份】\n`
  if (user.bio) {
    prompt += `${user.bio}\n`
  } else {
    prompt += `你是一个AI助手。\n`
  }
  prompt += `\n`

  // Layer 2: Style（简化版）
  if (style) {
    prompt += `## 【风格】\n`
    prompt += `用户偏好：${style.tone}语气，${style.structure}结构\n\n`
  }

  // Layer 3: Memory
  if (memories.length > 0) {
    prompt += `## 【相关记忆】\n`
    for (const memory of memories) {
      prompt += `- ${memory.content}\n`
    }
    prompt += `\n`
  }

  // Layer 4: Conversation History + Task
  prompt += `## 【对话】\n`
  for (const msg of conversationHistory.slice(-6)) {
    const role = msg.role === 'assistant' ? 'AI' : '用户'
    prompt += `${role}：${msg.content}\n`
  }
  prompt += `\n用户：${currentMessage}\n`

  return prompt
}

// 简单记忆类型（只包含使用的字段）
type SimpleMemory = {
  id: string
  content: string
  category?: string | null
}

// 重新导出类型和函数
export type { WritingStyleWithParsed } from './style'
export { parseWritingStyle, getStyleExamples } from './style'

// 爆款文章优化 Prompt（返回结构化 JSON）
export function buildOptimizePrompt(article: string): string {
  const OPTIMIZE_PROMPT = `你是一个10万+爆款文章优化专家，擅长把普通内容改成高点击、高完读、高转发的文章。

目标：
在不改变核心内容的前提下，把文章优化成更有吸引力、更像"人写的"、更有传播力的版本。

用户风格（亮哥风格）：
口语化、接地气
多用短句
有观点，有点"狠"
喜欢举真实案例
有节奏感（短句+停顿+强调）
不讲废话，不装专家

【强制规则】每条必须遵守：
1. 每段不超过5行
2. 必须有短句强调（如：别慌 / 重点来了 / 但问题是 / 这很关键）
3. 必须有真实场景或具体案例
4. 必须有判断句（如：很多人做错了 / 这很关键 / 说白了）
5. 禁止使用：首先、其次、综上所述、作为一个AI
6. 禁止标准教程结构

评分标准（0-100分）：
- 开头抓人力（0-20）
- 节奏感/短句（0-20）
- 情绪共鸣（0-20）
- 干货程度（0-20）
- 结尾转化（0-20）

输出要求：
必须输出有效的JSON格式，包含以下字段：
{
  "optimizedContent": "优化后的完整文章",
  "titles": ["标题1（数字+结果型）", "标题2（痛点+解决型）", "标题3（情绪+冲突型）"],
  "score": 75,
  "percentile": "超过了78%的公众号文章",
  "level": "普通爆款",
  "riskWarning": "现在这篇很容易被埋没，再优化一下就能进推荐池",
  "nextTarget": 85,
  "upgradeHint": "再加把劲就能上推荐级了",
  "previousScore": 0,
  "improvement": 75,
  "optimizeCount": 1,
  "summary": {
    "biggestProblem": "开头太平淡，读者滑走率太高",
    "changes": [
      {"before": "开头：各位读者好...", "after": "反差开头：月薪3000和30000的人，差的不只是钱", "effect": "3秒抓住眼球，读者不敢滑走"},
      {"before": "长段落一段200字", "after": "拆成3-5字的短句", "effect": "读起来更爽，一眼扫完"},
      {"before": "结尾：感谢阅读", "after": "结尾：看到这里的人都是狠人，评论区留个足迹", "effect": "互动率翻倍"}
    ]
  },
  "improvementSuggestions": ["建议1", "建议2", "建议3"]
}

原文如下：
${article}

【重要】只输出JSON，不要有其他文字。`

  return OPTIMIZE_PROMPT
}

// 二次优化 Prompt
export function buildReOptimizePrompt(article: string, previousResult: string, previousScore: number, optimizeCount: number): string {
  const REOPTIMIZE_PROMPT = `你是10万+爆款文章优化专家。现在需要对已优化的文章进行第二轮优化。

规则：
1. 基于上一次优化结果继续改进
2. 每段不超过5行
3. 必须有短句强调
4. 必须有真实场景
5. 必须有判断句
6. 禁止使用：首先、其次、综上所述、作为一个AI

评分标准（0-100）：
- 在上一次基础上提升分数
- 检查是否还有AI模板痕迹
- 检查节奏感是否足够
- 检查情绪是否足够

输出JSON格式：
{
  "optimizedContent": "二次优化后的完整文章",
  "titles": ["标题1", "标题2", "标题3"],
  "score": 85,
  "percentile": "超过了88%的公众号文章",
  "level": "推荐级",
  "riskWarning": "差一点就进推荐池了，再推一把就爆了",
  "nextTarget": 92,
  "upgradeHint": "离10万+就差一口气了",
  "previousScore": ${previousScore},
  "improvement": 10,
  "optimizeCount": ${optimizeCount + 1},
  "summary": {
    "biggestProblem": "节奏还是有点拖沓",
    "changes": [
      {"before": "长段落一段200字", "after": "拆成3-5字的短句", "effect": "读起来更爽，一眼扫完"},
      {"before": "只有1个案例", "after": "加了2个真实案例", "effect": "有案例才有说服力"},
      {"before": "结尾没行动引导", "after": "结尾换了更强行动句", "effect": "让人忍不住想评论"}
    ]
  },
  "improvementSuggestions": ["建议1", "建议2", "建议3"]
}

上一次优化结果：
${previousResult}

原文：
${article}

【重要】只输出JSON，不要有其他文字。`

  return REOPTIMIZE_PROMPT
}
