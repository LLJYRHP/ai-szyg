// 风格相关工具函数

import type { WritingStyle } from '@prisma/client'

export type WritingStyleWithParsed = WritingStyle & {
  tabooWords: string[]
  forbiddenTopics: string[]
  sampleArticleIds: string[]
  sampleArticles: { title: string; content: string }[]
  writingPatterns: {
    openers: string[]
    transitions: string[]
    emphasis: string[]
    closers: string[]
  } | null
}

// 解析 JSON 字段
export function parseWritingStyle(style: WritingStyle): WritingStyleWithParsed {
  return {
    ...style,
    tabooWords: style.tabooWords ? JSON.parse(style.tabooWords) : [],
    forbiddenTopics: style.forbiddenTopics ? JSON.parse(style.forbiddenTopics) : [],
    sampleArticleIds: style.sampleArticleIds ? JSON.parse(style.sampleArticleIds) : [],
    sampleArticles: style.sampleArticles ? JSON.parse(style.sampleArticles) : [],
    writingPatterns: style.writingPatterns ? JSON.parse(style.writingPatterns) : null,
  }
}

// 提取风格示例文章用于 Prompt
export function getStyleExamples(style: WritingStyleWithParsed | null): string {
  if (!style?.sampleArticles || style.sampleArticles.length === 0) {
    return ""
  }

  const articles = style.sampleArticles
    .slice(0, 2) // 最多2篇
    .map((item: { title: string; content: string }, index: number) => {
      const content = item.content
        .slice(0, 500) // 生成时截断500字
        .replace(/\n+/g, "\n")

      return `示例${index + 1}（${item.title}）：\n${content}`
    })

  return articles.join("\n\n")
}
