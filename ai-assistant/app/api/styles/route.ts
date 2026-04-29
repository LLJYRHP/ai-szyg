import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

const DEFAULT_USER_ID = 'local_user'

// GET - 获取所有风格
export async function GET() {
  try {
    const styles = await prisma.writingStyle.findMany({
      where: { userId: DEFAULT_USER_ID },
      orderBy: { createdAt: 'desc' },
    })

    // 解析 JSON 字段
    const parsed = styles.map((s: typeof styles[0]) => ({
      ...s,
      tabooWords: s.tabooWords ? JSON.parse(s.tabooWords) : [],
      forbiddenTopics: s.forbiddenTopics ? JSON.parse(s.forbiddenTopics) : [],
      sampleArticles: s.sampleArticles ? JSON.parse(s.sampleArticles) : [],
      writingPatterns: s.writingPatterns ? JSON.parse(s.writingPatterns) : null,
    }))

    return NextResponse.json(parsed)
  } catch (error) {
    console.error('Error fetching styles:', error)
    return NextResponse.json({ error: 'Failed to fetch styles' }, { status: 500 })
  }
}

// POST - 创建风格
export async function POST(request: Request) {
  try {
    const body = await request.json()

    // 如果设置为默认，取消其他默认
    if (body.isDefault) {
      await prisma.writingStyle.updateMany({
        where: { userId: DEFAULT_USER_ID },
        data: { isDefault: false },
      })
    }

    const style = await prisma.writingStyle.create({
      data: {
        userId: DEFAULT_USER_ID,
        name: body.name || '新风格',
        tone: body.tone || 'casual',
        structure: body.structure || 'narrative',
        expression: body.expression || 'simple',
        tabooWords: body.tabooWords ? JSON.stringify(body.tabooWords) : null,
        forbiddenTopics: body.forbiddenTopics ? JSON.stringify(body.forbiddenTopics) : null,
        sampleArticles: body.sampleArticles ? JSON.stringify(body.sampleArticles) : null,
        writingPatterns: body.writingPatterns ? JSON.stringify(body.writingPatterns) : null,
        isDefault: body.isDefault || false,
      },
    })

return NextResponse.json({
      ...style,
      tabooWords: body.tabooWords || [],
      forbiddenTopics: body.forbiddenTopics || [],
      sampleArticles: body.sampleArticles || [],
      writingPatterns: body.writingPatterns || null,
    })
  } catch (error) {
    console.error('Error creating style:', error)
    return NextResponse.json({ error: 'Failed to create style' }, { status: 500 })
  }
}
