// 记忆检索模块

import { prisma } from './prisma'

export type Memory = {
  id: string
  content: string
  category?: string
  importance: number
  tags: string[]
  source: string
  useCount: number
}

// 检索相关记忆（TOP 5）
export async function retrieveRelevantMemories(
  userId: string,
  query: string,
  limit: number = 5
): Promise<Memory[]> {
  // 简单关键词匹配 + 重要性排序
  // V2 可升级为向量检索
  const candidates = await prisma.memory.findMany({
    where: {
      userId,
      OR: [
        // 关键词匹配
        { content: { contains: query } },
        // 标签匹配
        { tags: { contains: query } },
      ],
    },
    orderBy: [
      { importance: 'desc' }, // 重要性高的优先
      { useCount: 'desc' },   // 使用多的优先
      { lastUsedAt: 'desc' }, // 最近使用的优先
    ],
    take: limit,
  })

  // 更新使用统计
  if (candidates.length > 0) {
    await prisma.memory.updateMany({
      where: { id: { in: candidates.map((m: typeof candidates[0]) => m.id) } },
      data: { useCount: { increment: 1 }, lastUsedAt: new Date() },
    })
  }

  return candidates.map((m: typeof candidates[0]) => ({
    id: m.id,
    content: m.content,
    category: m.category || undefined,
    importance: m.importance,
    tags: m.tags ? JSON.parse(m.tags) : [],
    source: m.source,
    useCount: m.useCount,
  }))
}

// 自动记忆提取（简单版）
const extractionRules = [
  { pattern: /我喜欢(.*)/i, category: 'preference' },
  { pattern: /我倾向(.*)/i, category: 'preference' },
  { pattern: /我主要写(.*)/i, category: 'industry' },
  { pattern: /我的领域是(.*)/i, category: 'industry' },
  { pattern: /我想(.*)/i, category: 'goal' },
  { pattern: /我的目标是(.*)/i, category: 'goal' },
  { pattern: /(.*)太(.*)了/i, category: 'style' },
]

export async function autoExtractMemory(
  userId: string,
  userInput: string
): Promise<{ success: boolean; memory?: Memory }> {
  for (const rule of extractionRules) {
    const match = userInput.match(rule.pattern)
    if (match) {
      const content = match[0]

      // 去重检查
      const existing = await prisma.memory.findFirst({
        where: {
          userId,
          content: { contains: content.slice(0, 10) }, // 前10字相似则跳过
        },
      })

      if (existing) {
        return { success: false }
      }

      // 创建记忆
      const created = await prisma.memory.create({
        data: {
          userId,
          content,
          category: rule.category,
          source: 'auto',
          importance: 3,
          tags: JSON.stringify([rule.category]),
        },
      })

      return {
        success: true,
        memory: {
          id: created.id,
          content: created.content,
          category: created.category || undefined,
          importance: created.importance,
          tags: [],
          source: created.source,
          useCount: 0,
        },
      }
    }
  }

  return { success: false }
}
