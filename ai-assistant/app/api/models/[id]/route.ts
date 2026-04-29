import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

// DELETE - 删除模型
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    await prisma.model.delete({ where: { id } })
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error deleting model:', error)
    return NextResponse.json({ error: 'Failed to delete model' }, { status: 500 })
  }
}

// PUT - 更新模型
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()

    // 如果设置为默认，取消其他默认
    if (body.isDefault) {
      await prisma.model.updateMany({
        where: { id: { not: id } },
        data: { isDefault: false },
      })
    }

    const model = await prisma.model.update({
      where: { id },
      data: {
        name: body.name,
        provider: body.provider,
        apiKey: body.apiKey,
        baseUrl: body.baseUrl,
        isDefault: body.isDefault,
      },
    })

    return NextResponse.json(model)
  } catch (error) {
    console.error('Error updating model:', error)
    return NextResponse.json({ error: 'Failed to update model' }, { status: 500 })
  }
}
