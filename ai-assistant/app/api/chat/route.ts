import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { callAI, buildMessages, type AIModel } from '@/lib/ai'
import { retrieveRelevantMemories, autoExtractMemory } from '@/lib/memory'
import { buildChatPrompt } from '@/lib/prompt'

const DEFAULT_USER_ID = 'local_user'

// POST - 发送消息
export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { conversationId, message, modelId } = body

    // 1. 获取对话信息
    const conversation = await prisma.conversation.findUnique({
      where: { id: conversationId },
      include: { messages: { orderBy: { createdAt: 'asc' }, take: 20 } },
    })

    if (!conversation) {
      return NextResponse.json({ error: 'Conversation not found' }, { status: 404 })
    }

    // 2. 获取用户信息和记忆
    const user = await prisma.user.findUnique({ where: { id: DEFAULT_USER_ID } })
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    // 获取默认风格
    const defaultStyle = await prisma.writingStyle.findFirst({
      where: { userId: DEFAULT_USER_ID, isDefault: true },
    })

    // 检索相关记忆
    const memories = await retrieveRelevantMemories(DEFAULT_USER_ID, message)

    // 3. 获取模型配置
    let model: AIModel | null = null
    if (modelId) {
      const modelConfig = await prisma.model.findUnique({ where: { id: modelId } })
      if (modelConfig) {
        model = {
          name: modelConfig.name,
          provider: modelConfig.provider,
          apiKey: modelConfig.apiKey,
          baseUrl: modelConfig.baseUrl || undefined,
        }
      }
    }

    // 如果没有指定模型，使用默认的
    if (!model) {
      const defaultModel = await prisma.model.findFirst({
        where: { isDefault: true },
      })
      if (defaultModel) {
        model = {
          name: defaultModel.name,
          provider: defaultModel.provider,
          apiKey: defaultModel.apiKey,
          baseUrl: defaultModel.baseUrl || undefined,
        }
      }
    }

    if (!model) {
      return NextResponse.json({ error: 'No model configured' }, { status: 400 })
    }

    // 4. 保存用户消息
    await prisma.message.create({
      data: {
        conversationId,
        role: 'user',
        content: message,
      },
    })

    // 5. 构建 Prompt（4层结构）
    const prompt = buildChatPrompt({
      user,
      style: defaultStyle
        ? {
            ...defaultStyle,
            tabooWords: defaultStyle.tabooWords ? JSON.parse(defaultStyle.tabooWords) : [],
            forbiddenTopics: defaultStyle.forbiddenTopics
              ? JSON.parse(defaultStyle.forbiddenTopics)
              : [],
            sampleArticleIds: defaultStyle.sampleArticleIds
              ? JSON.parse(defaultStyle.sampleArticleIds)
              : [],
            writingPatterns: defaultStyle.writingPatterns
              ? JSON.parse(defaultStyle.writingPatterns)
              : null,
          }
        : null,
      memories,
      conversationHistory: conversation.messages.map((m: { role: string; content: string }) => ({
        role: m.role,
        content: m.content,
      })),
      currentMessage: message,
    })

    // 6. 调用 AI
    const response = await callAI(model, buildMessages(prompt), {
      temperature: 0.7,
      maxTokens: 2000,
    })

    // 7. 保存 AI 回复
    const assistantMessage = await prisma.message.create({
      data: {
        conversationId,
        role: 'assistant',
        content: response.content,
        tokenUsage: response.usage?.totalTokens,
        modelName: response.model,
        contextUsed: memories.length > 0 ? JSON.stringify(memories.map((m) => m.id)) : null,
      },
    })

    // 8. 更新对话标题（如果是对话的第一条消息）
    if (conversation.messages.length === 0) {
      await prisma.conversation.update({
        where: { id: conversationId },
        data: {
          title: message.slice(0, 30) + (message.length > 30 ? '...' : ''),
          modelId: modelId || null,
        },
      })
    } else {
      await prisma.conversation.update({
        where: { id: conversationId },
        data: { updatedAt: new Date() },
      })
    }

    // 9. 自动记忆提取
    await autoExtractMemory(DEFAULT_USER_ID, message)

    return NextResponse.json({
      message: assistantMessage,
      memoriesUsed: memories.length,
    })
  } catch (error) {
    console.error('Error in chat:', error)
    return NextResponse.json({ error: 'Chat failed' }, { status: 500 })
  }
}
