import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

// DELETE - 删除记忆
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    await prisma.memory.delete({ where: { id } })
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error deleting memory:', error)
    return NextResponse.json({ error: 'Failed to delete memory' }, { status: 500 })
  }
}

// PUT - 更新记忆
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()

    const memory = await prisma.memory.update({
      where: { id },
      data: {
        content: body.content,
        category: body.category,
        importance: body.importance,
        tags: body.tags ? JSON.stringify(body.tags) : null,
      },
    })

    return NextResponse.json({
      ...memory,
      tags: body.tags || [],
    })
  } catch (error) {
    console.error('Error updating memory:', error)
    return NextResponse.json({ error: 'Failed to update memory' }, { status: 500 })
  }
}
