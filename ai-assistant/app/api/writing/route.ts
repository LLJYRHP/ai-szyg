import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { callAI, buildMessages, type AIModel } from '@/lib/ai'
import { buildWritingPrompt } from '@/lib/prompt'

const DEFAULT_USER_ID = 'local_user'

async function generateTopic(body: { topic: string; styleId?: string }) {
  const { topic, styleId } = body
  const user = await prisma.user.findUnique({ where: { id: DEFAULT_USER_ID } })
  if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 })

  let style = await prisma.writingStyle.findFirst({ where: { userId: DEFAULT_USER_ID, isDefault: true } })
  if (styleId) style = await prisma.writingStyle.findUnique({ where: { id: styleId } })

  const prompt = `你是一个内容策划专家。用户想要写一篇关于「${topic}」的文章。请生成5-8个具体的选题建议，每个选题应该：1. 吸引读者点击 2. 有明确的价值点 3. 适合公众号传播。请以列表形式返回，每个选题一行，不要编号。`

  const model = await prisma.model.findFirst({ where: { isDefault: true } })
  if (!model) return NextResponse.json({ error: 'No model configured' }, { status: 400 })

  const aiModel: AIModel = { name: model.name, provider: model.provider, apiKey: model.apiKey, baseUrl: model.baseUrl || undefined }
  const response = await callAI(aiModel, buildMessages(prompt), { temperature: 0.8, maxTokens: 1500 })
  const topics = response.content.split('\n').map((t) => t.trim()).filter((t) => t.length > 0)
  return NextResponse.json({ topics })
}

async function generateOutline(body: { topic: string; styleId?: string }) {
  const { topic, styleId } = body
  const user = await prisma.user.findUnique({ where: { id: DEFAULT_USER_ID } })
  if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 })

  let style = await prisma.writingStyle.findFirst({ where: { userId: DEFAULT_USER_ID, isDefault: true } })
  if (styleId) style = await prisma.writingStyle.findUnique({ where: { id: styleId } })

  const styleData = style ? { ...style, tabooWords: style.tabooWords ? JSON.parse(style.tabooWords) : [], forbiddenTopics: style.forbiddenTopics ? JSON.parse(style.forbiddenTopics) : [], sampleArticleIds: style.sampleArticleIds ? JSON.parse(style.sampleArticleIds) : [], writingPatterns: style.writingPatterns ? JSON.parse(style.writingPatterns) : null } : null

  const prompt = buildWritingPrompt({ user, style: styleData, memories: [], task: `请为选题「${topic}」生成一个三级文章大纲，包含开头、中间、结尾。请用JSON格式返回：{"title":"文章标题","outline":[{"main":"章节","sub":["子点"]}]}` })

  const model = await prisma.model.findFirst({ where: { isDefault: true } })
  if (!model) return NextResponse.json({ error: 'No model configured' }, { status: 400 })

  const aiModel: AIModel = { name: model.name, provider: model.provider, apiKey: model.apiKey, baseUrl: model.baseUrl || undefined }
  const response = await callAI(aiModel, buildMessages(prompt), { temperature: 0.7, maxTokens: 2000 })

  let outlineData
  try {
    const jsonMatch = response.content.match(/\{[\s\S]*\}/)
    outlineData = jsonMatch ? JSON.parse(jsonMatch[0]) : { title: topic, outline: response.content }
  } catch { outlineData = { title: topic, outline: response.content } }
  return NextResponse.json(outlineData)
}

async function generateDraft(body: { articleId?: string; topic: string; outline: any; styleId?: string }) {
  const { articleId, topic, outline, styleId } = body
  const user = await prisma.user.findUnique({ where: { id: DEFAULT_USER_ID } })
  if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 })

  let style = await prisma.writingStyle.findFirst({ where: { userId: DEFAULT_USER_ID, isDefault: true } })
  if (styleId) style = await prisma.writingStyle.findUnique({ where: { id: styleId } })

  const styleData = style ? { ...style, tabooWords: style.tabooWords ? JSON.parse(style.tabooWords) : [], forbiddenTopics: style.forbiddenTopics ? JSON.parse(style.forbiddenTopics) : [], sampleArticleIds: style.sampleArticleIds ? JSON.parse(style.sampleArticleIds) : [], writingPatterns: style.writingPatterns ? JSON.parse(style.writingPatterns) : null } : null

  let outlineText = typeof outline === 'string' ? outline : (outline.outline ? outline.outline.map((item: { main: string; sub: string[] }) => `${item.main}\n  ${item.sub.join('\n  ')}`).join('\n\n') : '')

  const prompt = buildWritingPrompt({ user, style: styleData, memories: [], task: `请根据以下大纲写一篇1500-2500字的公众号文章。选题：${topic}。大纲：${outlineText}。要求：语言生动，有感染力，适当使用小标题，开头要吸引人，结尾要有行动召唤。不要使用"首先、其次、最后"。`, articleTitle: typeof outline === 'object' && outline.title ? outline.title : topic })

  const model = await prisma.model.findFirst({ where: { isDefault: true } })
  if (!model) return NextResponse.json({ error: 'No model configured' }, { status: 400 })

  const aiModel: AIModel = { name: model.name, provider: model.provider, apiKey: model.apiKey, baseUrl: model.baseUrl || undefined }
  const response = await callAI(aiModel, buildMessages(prompt), { temperature: 0.75, maxTokens: 4000 })

  if (articleId) await prisma.article.update({ where: { id: articleId }, data: { content: response.content, originalContent: response.content, stage: 'draft' } })
  return NextResponse.json({ content: response.content })
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { action } = body
    switch (action) {
      case 'generate_topics': return generateTopic(body)
      case 'generate_outline': return generateOutline(body)
      case 'generate_draft': return generateDraft(body)
      default: return NextResponse.json({ error: 'Unknown action' }, { status: 400 })
    }
  } catch (error) {
    console.error('Error in writing API:', error)
    return NextResponse.json({ error: 'Writing failed' }, { status: 500 })
  }
}
