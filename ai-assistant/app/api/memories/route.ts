import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

const DEFAULT_USER_ID = 'local_user'

// GET - 获取所有记忆
export async function GET() {
  try {
    const memories = await prisma.memory.findMany({
      where: { userId: DEFAULT_USER_ID },
      orderBy: [{ importance: 'desc' }, { createdAt: 'desc' }],
    })

    const parsed = memories.map((m: typeof memories[0]) => ({
      ...m,
      tags: m.tags ? JSON.parse(m.tags) : [],
    }))

    return NextResponse.json(parsed)
  } catch (error) {
    console.error('Error fetching memories:', error)
    return NextResponse.json({ error: 'Failed to fetch memories' }, { status: 500 })
  }
}

// POST - 创建记忆
export async function POST(request: Request) {
  try {
    const body = await request.json()

    const memory = await prisma.memory.create({
      data: {
        userId: DEFAULT_USER_ID,
        content: body.content,
        category: body.category || 'personal',
        importance: body.importance || 3,
        tags: body.tags ? JSON.stringify(body.tags) : null,
        source: 'manual',
      },
    })

    return NextResponse.json({
      ...memory,
      tags: body.tags || [],
    })
  } catch (error) {
    console.error('Error creating memory:', error)
    return NextResponse.json({ error: 'Failed to create memory' }, { status: 500 })
  }
}
