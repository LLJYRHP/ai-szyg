import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

// GET - 获取所有模型
export async function GET() {
  try {
    const models = await prisma.model.findMany({
      orderBy: { createdAt: 'desc' },
    })

    return NextResponse.json(models)
  } catch (error) {
    console.error('Error fetching models:', error)
    return NextResponse.json({ error: 'Failed to fetch models' }, { status: 500 })
  }
}

// POST - 创建模型
export async function POST(request: Request) {
  try {
    const body = await request.json()

    // 如果设置为默认，取消其他默认
    if (body.isDefault) {
      await prisma.model.updateMany({
        where: {},
        data: { isDefault: false },
      })
    }

    const model = await prisma.model.create({
      data: {
        name: body.name,
        provider: body.provider || 'OpenAI',
        apiKey: body.apiKey,
        baseUrl: body.baseUrl,
        isDefault: body.isDefault || false,
      },
    })

    return NextResponse.json(model)
  } catch (error) {
    console.error('Error creating model:', error)
    return NextResponse.json({ error: 'Failed to create model' }, { status: 500 })
  }
}
