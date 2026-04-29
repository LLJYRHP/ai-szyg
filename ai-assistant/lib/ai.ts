// AI 调用封装 - 支持多模型

export type AIModel = {
  name: string
  provider: string
  apiKey: string
  baseUrl?: string
}

export type Message = {
  role: 'system' | 'user' | 'assistant'
  content: string
}

export type AIResponse = {
  content: string
  usage?: {
    promptTokens: number
    completionTokens: number
    totalTokens: number
  }
  model: string
}

// 默认模型配置（从环境或设置获取）
export function getDefaultModel(): AIModel {
  return {
    name: 'MiniMax-M2.7',
    provider: 'MiniMax',
    apiKey: process.env.MINIMAX_API_KEY || process.env.NEXT_PUBLIC_MINIMAX_API_KEY || '',
    baseUrl: 'https://api.minimax.chat/v1',
  }
}

// 构建 OpenAI 兼容格式的 messages
export function buildMessages(prompt: string): Message[] {
  return [{ role: 'user', content: prompt }]
}

// 调用 AI（带重试）
export async function callAI(
  model: AIModel,
  messages: Message[],
  options?: {
    temperature?: number
    maxTokens?: number
    retry?: number
  }
): Promise<AIResponse> {
  const { temperature = 0.7, maxTokens = 4000, retry = 2 } = options || {}

  // 根据提供商选择合适的端点
  let url: string
  if (model.baseUrl) {
    if (model.provider === 'MiniMax') {
      // MiniMax 使用不同的端点
      url = `${model.baseUrl}/text/chatcompletion_v2`
    } else {
      url = `${model.baseUrl}/chat/completions`
    }
  } else {
    url = 'https://api.openai.com/v1/chat/completions'
  }

  let lastError: Error | null = null

  for (let i = 0; i <= retry; i++) {
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${model.apiKey}`,
        },
        body: JSON.stringify({
          model: model.name,
          messages,
          temperature,
          max_tokens: maxTokens,
        }),
      })

      if (!response.ok) {
        const text = await response.text().catch(() => '')
        throw new Error(`API error ${response.status}: ${text || response.statusText}`)
      }

      const text = await response.text()
      let data
      try {
        data = JSON.parse(text)
      } catch {
        throw new Error(`Invalid JSON response: ${text.slice(0, 200)}`)
      }

      return {
        content: data.choices[0]?.message?.content || '',
        usage: data.usage
          ? {
              promptTokens: data.usage.prompt_tokens,
              completionTokens: data.usage.completion_tokens,
              totalTokens: data.usage.total_tokens,
            }
          : undefined,
        model: model.name,
      }
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error))
      if (i < retry) {
        await new Promise((r) => setTimeout(r, 1000 * (i + 1)))
      }
    }
  }

  throw lastError
}

// 优化结果类型
export type OptimizeResult = {
  optimizedContent: string
  titles: string[]
  score: number
  percentile: string
  level: string
  riskWarning: string
  nextTarget: number
  upgradeHint: string
  previousScore: number
  improvement: number
  optimizeCount: number
  summary: {
    biggestProblem: string
    changes: { before: string; after: string; effect: string }[]
  }
  improvementSuggestions: string[]
}

// 爆款文章优化（使用传入的 model 配置）
export async function optimizeArticle(article: string, model: AIModel): Promise<OptimizeResult> {
  const { buildOptimizePrompt } = await import('./prompt')
  const prompt = buildOptimizePrompt(article)
  const messages = buildMessages(prompt)

  const response = await callAI(model, messages, { temperature: 0.8 })
  const content = response.content.trim()

  // 解析 JSON
  try {
    // 尝试提取 JSON（可能包含在 ```json ... ``` 中）
    const jsonMatch = content.match(/\{[\s\S]*\}/)
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0])
    }
    return JSON.parse(content)
  } catch (e) {
    console.error('Failed to parse optimize result:', e)
    // 返回错误格式
    return {
      optimizedContent: content,
      titles: [],
      summary: '解析失败，请重试',
      score: 0,
      improvementSuggestions: ['解析失败'],
    }
  }
}

// 二次优化（使用传入的 model 配置）
export async function reOptimizeArticle(article: string, previousResult: OptimizeResult, model: AIModel): Promise<OptimizeResult> {
  const { buildReOptimizePrompt } = await import('./prompt')
  const prompt = buildReOptimizePrompt(article, JSON.stringify(previousResult, null, 2), previousResult.score, previousResult.optimizeCount || 1)
  const messages = buildMessages(prompt)

  const response = await callAI(model, messages, { temperature: 0.8 })
  const content = response.content.trim()

  try {
    const jsonMatch = content.match(/\{[\s\S]*\}/)
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0])
    }
    return JSON.parse(content)
  } catch (e) {
    console.error('Failed to parse re-optimize result:', e)
    return {
      optimizedContent: content,
      titles: previousResult.titles,
      summary: '二次优化解析失败',
      score: previousResult.score,
      improvementSuggestions: ['解析失败'],
    }
  }
}
