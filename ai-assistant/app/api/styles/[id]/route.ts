import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

const DEFAULT_USER_ID = 'local_user'

// GET - 获取单个风格
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const style = await prisma.writingStyle.findUnique({
      where: { id },
    })

    if (!style) {
      return NextResponse.json({ error: 'Style not found' }, { status: 404 })
    }

    return NextResponse.json({
      ...style,
      tabooWords: style.tabooWords ? JSON.parse(style.tabooWords) : [],
      forbiddenTopics: style.forbiddenTopics ? JSON.parse(style.forbiddenTopics) : [],
      sampleArticles: style.sampleArticles ? JSON.parse(style.sampleArticles) : [],
      writingPatterns: style.writingPatterns ? JSON.parse(style.writingPatterns) : null,
    })
  } catch (error) {
    console.error('Error fetching style:', error)
    return NextResponse.json({ error: 'Failed to fetch style' }, { status: 500 })
  }
}

// PUT - 更新风格
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()

    // 如果设置为默认，取消其他默认
    if (body.isDefault) {
      await prisma.writingStyle.updateMany({
        where: { userId: DEFAULT_USER_ID, id: { not: id } },
        data: { isDefault: false },
      })
    }

    const style = await prisma.writingStyle.update({
      where: { id },
      data: {
        name: body.name,
        tone: body.tone,
        structure: body.structure,
        expression: body.expression,
        tabooWords: body.tabooWords ? JSON.stringify(body.tabooWords) : null,
        forbiddenTopics: body.forbiddenTopics ? JSON.stringify(body.forbiddenTopics) : null,
        sampleArticles: body.sampleArticles ? JSON.stringify(body.sampleArticles) : null,
        writingPatterns: body.writingPatterns ? JSON.stringify(body.writingPatterns) : null,
        isDefault: body.isDefault,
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
    console.error('Error updating style:', error)
    return NextResponse.json({ error: 'Failed to update style' }, { status: 500 })
  }
}

// DELETE - 删除风格
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    await prisma.writingStyle.delete({ where: { id } })
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error deleting style:', error)
    return NextResponse.json({ error: 'Failed to delete style' }, { status: 500 })
  }
}
