import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

const DEFAULT_USER_ID = 'local_user'

// GET - 获取所有对话
export async function GET() {
  try {
    const conversations = await prisma.conversation.findMany({
      where: { userId: DEFAULT_USER_ID },
      orderBy: { updatedAt: 'desc' },
      include: {
        messages: {
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
      },
    })

    return NextResponse.json(conversations)
  } catch (error) {
    console.error('Error fetching conversations:', error)
    return NextResponse.json({ error: 'Failed to fetch conversations' }, { status: 500 })
  }
}

// POST - 创建对话
export async function POST() {
  try {
    const conversation = await prisma.conversation.create({
      data: {
        userId: DEFAULT_USER_ID,
        title: '新对话',
      },
    })

    return NextResponse.json(conversation)
  } catch (error) {
    console.error('Error creating conversation:', error)
    return NextResponse.json({ error: 'Failed to create conversation' }, { status: 500 })
  }
}
