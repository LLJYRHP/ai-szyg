import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { optimizeArticle, reOptimizeArticle, type OptimizeResult, type AIModel } from '@/lib/ai'

export async function POST(request: Request) {
  try {
    const { article, previousResult, action } = await request.json()

    if (!article || !article.trim()) {
      return NextResponse.json({ error: '文章内容不能为空' }, { status: 400 })
    }

    // 从数据库获取默认模型
    const model = await prisma.model.findFirst({ where: { isDefault: true } })
    if (!model) {
      return NextResponse.json({ error: '请先在设置中配置 AI 模型' }, { status: 400 })
    }

    const aiModel: AIModel = {
      name: model.name,
      provider: model.provider,
      apiKey: model.apiKey,
      baseUrl: model.baseUrl || undefined,
    }

    let result: OptimizeResult

    if (action === 'reoptimize' && previousResult) {
      result = await reOptimizeArticle(article, previousResult, aiModel)
    } else {
      result = await optimizeArticle(article, aiModel)
    }

    return NextResponse.json(result)
  } catch (error) {
    console.error('Optimize error:', error)
    const message = error instanceof Error ? error.message : '未知错误'
    return NextResponse.json({ error: `优化失败: ${message}` }, { status: 500 })
  }
}
