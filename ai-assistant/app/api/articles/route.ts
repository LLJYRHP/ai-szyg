import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

const DEFAULT_USER_ID = 'local_user'

// GET - 获取所有文章
export async function GET() {
  try {
    const articles = await prisma.article.findMany({
      where: { userId: DEFAULT_USER_ID },
      orderBy: { updatedAt: 'desc' },
      include: {
        style: { select: { name: true } },
      },
    })

    return NextResponse.json(articles)
  } catch (error) {
    console.error('Error fetching articles:', error)
    return NextResponse.json({ error: 'Failed to fetch articles' }, { status: 500 })
  }
}

// POST - 创建文章
export async function POST(request: Request) {
  try {
    const body = await request.json()

    const article = await prisma.article.create({
      data: {
        userId: DEFAULT_USER_ID,
        topic: body.topic,
        stage: 'topic',
        styleId: body.styleId,
        modelId: body.modelId,
      },
    })

    return NextResponse.json(article)
  } catch (error) {
    console.error('Error creating article:', error)
    return NextResponse.json({ error: 'Failed to create article' }, { status: 500 })
  }
}
