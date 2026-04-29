import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

const DEFAULT_USER_ID = 'local_user'

// GET - 获取用户信息
export async function GET() {
  try {
    let user = await prisma.user.findUnique({
      where: { id: DEFAULT_USER_ID },
    })

    // 如果不存在，创建默认用户
    if (!user) {
      user = await prisma.user.create({
        data: { id: DEFAULT_USER_ID },
      })
    }

    return NextResponse.json(user)
  } catch (error) {
    console.error('Error fetching user:', error)
    return NextResponse.json({ error: 'Failed to fetch user' }, { status: 500 })
  }
}

// PUT - 更新用户信息
export async function PUT(request: Request) {
  try {
    const body = await request.json()

    const user = await prisma.user.upsert({
      where: { id: DEFAULT_USER_ID },
      update: body,
      create: { id: DEFAULT_USER_ID, ...body },
    })

    return NextResponse.json(user)
  } catch (error) {
    console.error('Error updating user:', error)
    return NextResponse.json({ error: 'Failed to update user' }, { status: 500 })
  }
}
