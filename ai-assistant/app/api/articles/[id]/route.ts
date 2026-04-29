import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

// GET - 获取文章详情
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const article = await prisma.article.findUnique({
      where: { id },
      include: {
        style: true,
      },
    })

    if (!article) {
      return NextResponse.json({ error: 'Article not found' }, { status: 404 })
    }

    return NextResponse.json(article)
  } catch (error) {
    console.error('Error fetching article:', error)
    return NextResponse.json({ error: 'Failed to fetch article' }, { status: 500 })
  }
}

// PUT - 更新文章
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()

    const article = await prisma.article.update({
      where: { id },
      data: {
        title: body.title,
        topic: body.topic,
        outline: body.outline,
        content: body.content,
        stage: body.stage,
        styleId: body.styleId,
        modelId: body.modelId,
        feedback: body.feedback,
        styleFeedback: body.styleFeedback ? JSON.stringify(body.styleFeedback) : null,
        originalContent: body.originalContent,
        userEdits: body.userEdits ? JSON.stringify(body.userEdits) : null,
        styleRating: body.styleRating,
        revisionCount: body.revisionCount,
      },
    })

    return NextResponse.json(article)
  } catch (error) {
    console.error('Error updating article:', error)
    return NextResponse.json({ error: 'Failed to update article' }, { status: 500 })
  }
}

// DELETE - 删除文章
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    await prisma.article.delete({ where: { id } })
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error deleting article:', error)
    return NextResponse.json({ error: 'Failed to delete article' }, { status: 500 })
  }
}
