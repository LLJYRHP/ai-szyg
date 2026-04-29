'use client'

import { useState, useEffect } from 'react'

type Article = {
  id: string
  title: string | null
  topic: string | null
  outline: string | null
  content: string | null
  stage: string
  style: { name: string } | null
  createdAt: string
  updatedAt: string
}

type WritingStyle = {
  id: string
  name: string
  isDefault: boolean
}

type GenerationStatus = 'idle' | 'generating' | 'completed' | 'error'

export default function WritingPage() {
  const [articles, setArticles] = useState<Article[]>([])
  const [currentArticle, setCurrentArticle] = useState<Article | null>(null)
  const [styles, setStyles] = useState<WritingStyle[]>([])
  const [loading, setLoading] = useState(true)

  // 写作流程状态
  const [step, setStep] = useState<'topic' | 'outline' | 'draft' | 'edit'>('topic')
  const [topicInput, setTopicInput] = useState('')
  const [generatedTopics, setGeneratedTopics] = useState<string[]>([])
  const [selectedTopic, setSelectedTopic] = useState<string | null>(null)
  const [outline, setOutline] = useState<any>(null)
  const [draft, setDraft] = useState<string>('')
  const [editedDraft, setEditedDraft] = useState<string>('')

  // 状态
  const [status, setStatus] = useState<GenerationStatus>('idle')
  const [error, setError] = useState<string | null>(null)
  const [selectedStyleId, setSelectedStyleId] = useState<string | null>(null)

  // 爆款优化状态
  const [optimizing, setOptimizing] = useState(false)
  const [optimizeResult, setOptimizeResult] = useState<any>(null)
  const [showCompare, setShowCompare] = useState(false)

  useEffect(() => {
    fetchArticles()
    fetchStyles()
  }, [])

  const fetchArticles = async () => {
    try {
      const res = await fetch('/api/articles')
      const data = await res.json()
      setArticles(data)
    } catch (error) {
      console.error('Failed to fetch articles:', error)
    } finally {
      setLoading(false)
    }
  }

  const fetchStyles = async () => {
    try {
      const res = await fetch('/api/styles')
      const data = await res.json()
      setStyles(data)
      const defaultStyle = data.find((s: WritingStyle) => s.isDefault)
      if (defaultStyle) {
        setSelectedStyleId(defaultStyle.id)
      }
    } catch (error) {
      console.error('Failed to fetch styles:', error)
    }
  }

  const startNewArticle = () => {
    setCurrentArticle(null)
    setStep('topic')
    setTopicInput('')
    setGeneratedTopics([])
    setSelectedTopic(null)
    setOutline(null)
    setDraft('')
    setEditedDraft('')
    setStatus('idle')
    setError(null)
  }

  const generateTopics = async () => {
    if (!topicInput.trim()) return

    setStatus('generating')
    setError(null)

    try {
      const res = await fetch('/api/writing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'generate_topics',
          topic: topicInput,
          styleId: selectedStyleId,
        }),
      })

      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || '生成失败')
      }

      const data = await res.json()
      setGeneratedTopics(data.topics)
      setStatus('completed')
    } catch (err) {
      setError(err instanceof Error ? err.message : '生成失败')
      setStatus('error')
    }
  }

  const selectTopic = async (topic: string) => {
    setSelectedTopic(topic)
    setStep('outline')
    setStatus('generating')
    setError(null)

    try {
      const res = await fetch('/api/writing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'generate_outline',
          topic,
          styleId: selectedStyleId,
        }),
      })

      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || '生成失败')
      }

      const data = await res.json()
      setOutline(data)

      // 创建文章记录
      const articleRes = await fetch('/api/articles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic,
          styleId: selectedStyleId,
        }),
      })

      if (articleRes.ok) {
        const article = await articleRes.json()
        setCurrentArticle(article)
      }

      setStatus('completed')
    } catch (err) {
      setError(err instanceof Error ? err.message : '生成失败')
      setStatus('error')
    }
  }

  const generateDraft = async () => {
    setStatus('generating')
    setError(null)

    try {
      const res = await fetch('/api/writing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'generate_draft',
          articleId: currentArticle?.id,
          topic: selectedTopic,
          outline,
          styleId: selectedStyleId,
        }),
      })

      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || '生成失败')
      }

      const data = await res.json()
      setDraft(data.content)
      setEditedDraft(data.content)
      setStep('draft')
      setStatus('completed')
    } catch (err) {
      setError(err instanceof Error ? err.message : '生成失败')
      setStatus('error')
    }
  }

  const saveArticle = async () => {
    if (!currentArticle) return

    try {
      await fetch(`/api/articles/${currentArticle.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: editedDraft,
          stage: 'final',
          styleRating: 0,
        }),
      })

      await fetchArticles()
      alert('已保存！')
    } catch (error) {
      console.error('Failed to save:', error)
    }
  }

  const regenerateDraft = async () => {
    await generateDraft()
  }

  // 爆款优化
  const handleOptimize = async () => {
    if (!editedDraft.trim()) {
      alert('请先有文章内容再优化')
      return
    }

    setOptimizing(true)
    setError(null)

    try {
      const res = await fetch('/api/optimize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ article: editedDraft }),
      })

      if (!res.ok) {
        throw new Error('优化失败')
      }

      const data = await res.json()
      setOptimizeResult(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : '优化失败')
    } finally {
      setOptimizing(false)
    }
  }

  // 二次优化
  const handleReOptimize = async () => {
    if (!editedDraft.trim() || !optimizeResult) return

    setOptimizing(true)
    setError(null)

    try {
      const res = await fetch('/api/optimize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          article: editedDraft,
          previousResult: optimizeResult,
          action: 'reoptimize',
        }),
      })

      if (!res.ok) {
        throw new Error('优化失败')
      }

      const data = await res.json()
      setOptimizeResult(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : '优化失败')
    } finally {
      setOptimizing(false)
    }
  }

  // 应用优化结果
  const applyOptimized = () => {
    if (optimizeResult?.optimizedContent) {
      setEditedDraft(optimizeResult.optimizedContent)
      setOptimizeResult(null)
      setShowCompare(false)
    }
  }

  return (
    <div className="max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">写作工作台</h1>
          <p className="text-gray-500">选题 → 大纲 → 初稿 → 定稿</p>
        </div>
        <button
          onClick={startNewArticle}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          + 新建文章
        </button>
      </div>

      {/* 步骤指示器 */}
      <div className="flex items-center gap-4 mb-8">
        {['topic', 'outline', 'draft', 'edit'].map((s, i) => (
          <div key={s} className="flex items-center">
            <div
              className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                step === s
                  ? 'bg-blue-600 text-white'
                  : ['topic', 'outline', 'draft', 'edit'].indexOf(step) > i
                  ? 'bg-green-500 text-white'
                  : 'bg-gray-200 text-gray-500'
              }`}
            >
              {i + 1}
            </div>
            <span className={`ml-2 text-sm ${step === s ? 'text-blue-600' : 'text-gray-500'}`}>
              {{ topic: '选题', outline: '大纲', draft: '初稿', edit: '定稿' }[s]}
            </span>
            {i < 3 && <div className="w-8 h-0.5 bg-gray-200 ml-4" />}
          </div>
        ))}
      </div>

      {/* 风格选择 */}
      {styles.length > 0 && (
        <div className="mb-6 p-4 bg-white rounded-xl border border-gray-100">
          <label className="block text-sm font-medium text-gray-700 mb-2">使用风格</label>
          <div className="flex flex-wrap gap-2">
            {styles.map((style) => (
              <button
                key={style.id}
                onClick={() => setSelectedStyleId(style.id)}
                className={`px-3 py-1.5 rounded-full text-sm ${
                  selectedStyleId === style.id
                    ? 'bg-blue-100 text-blue-700 border border-blue-300'
                    : 'bg-gray-100 text-gray-600 border border-transparent'
                }`}
              >
                {style.name}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 内容区域 */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
        {/* Step 1: 选题 */}
        {step === 'topic' && (
          <div>
            <h2 className="font-semibold text-gray-800 mb-4">📝 输入主题，开始创作</h2>
            <div className="space-y-4">
              <textarea
                value={topicInput}
                onChange={(e) => setTopicInput(e.target.value)}
                rows={3}
                className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="输入你想写的主题，如：AI副业、创业故事、科技趋势..."
              />
              <div className="flex gap-3">
                <button
                  onClick={generateTopics}
                  disabled={!topicInput.trim() || status === 'generating'}
                  className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
                >
                  {status === 'generating' ? '生成中...' : '生成选题'}
                </button>
              </div>
            </div>

            {/* 生成的选题 */}
            {generatedTopics.length > 0 && (
              <div className="mt-6">
                <h3 className="font-medium text-gray-700 mb-3">请选择或调整一个选题：</h3>
                <div className="space-y-2">
                  {generatedTopics.map((topic, i) => (
                    <button
                      key={i}
                      onClick={() => selectTopic(topic)}
                      className="w-full text-left p-4 rounded-lg border border-gray-200 hover:border-blue-300 hover:bg-blue-50 transition-colors"
                    >
                      {topic}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Step 2: 大纲 */}
        {step === 'outline' && (
          <div>
            <h2 className="font-semibold text-gray-800 mb-4">📋 文章大纲</h2>
            {selectedTopic && (
              <div className="mb-4 p-3 bg-blue-50 rounded-lg text-blue-700">
                <strong>选题：</strong> {selectedTopic}
              </div>
            )}

            {status === 'generating' ? (
              <div className="flex items-center justify-center py-12">
                <div className="text-gray-500">
                  <div className="flex gap-1 mb-2">
                    <div className="w-3 h-3 bg-gray-400 rounded-full animate-bounce" />
                    <div className="w-3 h-3 bg-gray-400 rounded-full animate-bounce delay-75" />
                    <div className="w-3 h-3 bg-gray-400 rounded-full animate-bounce delay-150" />
                  </div>
                  <p>正在生成大纲...</p>
                </div>
              </div>
            ) : outline ? (
              <div className="space-y-4">
                {outline.title && (
                  <div className="text-lg font-medium text-gray-800">{outline.title}</div>
                )}
                {outline.outline && (
                  <div className="space-y-3">
                    {outline.outline.map((item: any, i: number) => (
                      <div key={i} className="p-4 bg-gray-50 rounded-lg">
                        <div className="font-medium text-gray-800">{item.main}</div>
                        {item.sub && (
                          <ul className="mt-2 ml-4 space-y-1 text-gray-600">
                            {item.sub.map((subItem: string, j: number) => (
                              <li key={j} className="list-disc">
                                {subItem}
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    ))}
                  </div>
                )}
                <div className="flex gap-3 pt-4">
                  <button
                    onClick={generateDraft}
                    className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                  >
                    生成初稿
                  </button>
                  <button
                    onClick={() => setStep('topic')}
                    className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg"
                  >
                    重新选题
                  </button>
                </div>
              </div>
            ) : null}
          </div>
        )}

        {/* Step 3: 初稿 */}
        {step === 'draft' && (
          <div>
            <h2 className="font-semibold text-gray-800 mb-4">📄 初稿</h2>

            {status === 'generating' ? (
              <div className="flex items-center justify-center py-12">
                <div className="text-gray-500">
                  <div className="flex gap-1 mb-2">
                    <div className="w-3 h-3 bg-gray-400 rounded-full animate-bounce" />
                    <div className="w-3 h-3 bg-gray-400 rounded-full animate-bounce delay-75" />
                    <div className="w-3 h-3 bg-gray-400 rounded-full animate-bounce delay-150" />
                  </div>
                  <p>正在生成初稿...</p>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <textarea
                  value={editedDraft}
                  onChange={(e) => setEditedDraft(e.target.value)}
                  rows={20}
                  className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 font-serif text-gray-800 leading-relaxed"
                  placeholder="生成的初稿会显示在这里，你可以编辑修改..."
                />
                <div className="flex gap-3 flex-wrap">
                  <button
                    onClick={saveArticle}
                    className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
                  >
                    保存定稿
                  </button>
                  <button
                    onClick={regenerateDraft}
                    className="px-4 py-2 text-blue-600 border border-blue-600 rounded-lg hover:bg-blue-50"
                  >
                    重新生成（更像你）
                  </button>
                  <button
                    onClick={handleOptimize}
                    disabled={optimizing || !editedDraft.trim()}
                    className="px-4 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600 disabled:opacity-50"
                  >
                    {optimizing ? '优化中...' : '👉 一键爆款优化'}
                  </button>
                  <button
                    onClick={() => setStep('outline')}
                    className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg"
                  >
                    修改大纲
                  </button>
                </div>

                {/* 优化结果展示 */}
                {optimizeResult && (
                  <div className="mt-6 space-y-4">
                    {/* 评分卡片 - 强化成瘾机制 */}
                    <div className="p-4 bg-gradient-to-r from-orange-50 via-yellow-50 to-orange-50 border border-orange-200 rounded-lg">
                      {/* 顶部：分数 + 进度 + 风险提示 */}
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-6">
                          {/* 分数展示 */}
                          <div className="text-center">
                            {optimizeResult.previousScore > 0 && (
                              <div className="text-xs text-gray-500 mb-1">
                                {optimizeResult.previousScore} → <span className="text-green-600 font-bold">+{optimizeResult.improvement}</span>
                              </div>
                            )}
                            <div className="flex items-baseline gap-1">
                              <span className="text-5xl font-bold text-orange-600">{optimizeResult.score}</span>
                              <span className="text-lg text-orange-400">/100</span>
                            </div>
                            <div className={`mt-1 px-2 py-0.5 rounded text-xs font-bold ${
                              optimizeResult.level?.includes('推荐') ? 'bg-purple-500 text-white' :
                              optimizeResult.level?.includes('爆款') ? 'bg-orange-500 text-white' :
                              'bg-gray-500 text-white'
                            }`}>
                              {optimizeResult.level || '普通'}
                            </div>
                          </div>

                          <div className="h-14 w-px bg-orange-300" />

                          {/* 百分位 + 优化次数 */}
                          <div className="text-sm">
                            <div className="text-gray-700 font-medium">{optimizeResult.percentile}</div>
                            <div className="text-xs text-gray-500 mt-1">
                              已优化 <span className="text-orange-600 font-bold">{optimizeResult.optimizeCount || 1}</span> 次
                            </div>
                          </div>
                        </div>

                        {/* 风险提示 + 目标 */}
                        <div className="text-right">
                          {optimizeResult.riskWarning && (
                            <div className="text-sm text-red-600 font-medium mb-1">
                              ⚠️ {optimizeResult.riskWarning}
                            </div>
                          )}
                          <div className="text-xs text-gray-500">
                            🎯 目标：<span className="text-purple-600 font-bold">{optimizeResult.nextTarget}分</span>
                            <span className="text-orange-500 ml-2">({optimizeResult.upgradeHint})</span>
                          </div>
                        </div>
                      </div>

                      {/* 改动详情 - before/after/effect */}
                      {optimizeResult.summary?.changes && (
                        <div className="mb-4 p-3 bg-white rounded-lg border border-gray-100">
                          <div className="text-sm font-medium text-gray-700 mb-2">📝 本次改动：</div>
                          <div className="space-y-2">
                            {optimizeResult.summary.changes.map((change: any, i: number) => (
                              <div key={i} className="text-xs flex items-start gap-2">
                                <span className="text-green-500 font-bold shrink-0">{i + 1}.</span>
                                <div className="flex-1">
                                  <span className="text-red-400 line-through mr-1">{change.before}</span>
                                  <span className="text-gray-400 mx-1">→</span>
                                  <span className="text-green-600 font-medium">{change.after}</span>
                                  <div className="text-gray-500 mt-0.5">→ {change.effect}</div>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* 操作按钮 */}
                      <div className="flex items-center justify-between">
                        <div className="text-xs text-gray-500">
                          再优化一次预计提升 <span className="text-green-600 font-bold">5-10 分</span>
                        </div>
                        <div className="flex gap-2">
                          <button
                            onClick={handleReOptimize}
                            disabled={optimizing}
                            className="px-4 py-2 bg-gradient-to-r from-purple-500 to-pink-500 text-white font-bold rounded-lg hover:from-purple-600 hover:to-pink-600 disabled:opacity-50 flex items-center gap-1 shadow-md"
                          >
                            {optimizing ? '🔥 优化中...' : `🔥 再优化一轮（冲${optimizeResult.nextTarget}+）`}
                          </button>
                          <button
                            onClick={() => setShowCompare(!showCompare)}
                            className="px-3 py-2 bg-white text-gray-700 text-sm border border-gray-200 rounded-lg hover:bg-gray-50"
                          >
                            {showCompare ? '收起' : '对比'}
                          </button>
                          <button
                            onClick={applyOptimized}
                            className="px-3 py-2 bg-orange-500 text-white text-sm rounded-lg hover:bg-orange-600"
                          >
                            应用
                          </button>
                          <button
                            onClick={() => setOptimizeResult(null)}
                            className="px-3 py-2 bg-gray-200 text-gray-600 text-sm rounded-lg hover:bg-gray-300"
                          >
                            ×
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* 对比视图 */}
                    {showCompare && (
                      <div className="grid grid-cols-2 gap-4">
                        <div className="p-4 bg-gray-50 border border-gray-200 rounded-lg">
                          <h4 className="font-medium text-gray-500 mb-2">📝 原文</h4>
                          <pre className="whitespace-pre-wrap text-sm text-gray-600 max-h-96 overflow-y-auto">{editedDraft}</pre>
                        </div>
                        <div className="p-4 bg-orange-50 border border-orange-200 rounded-lg">
                          <h4 className="font-medium text-orange-600 mb-2">✨ 优化后</h4>
                          <pre className="whitespace-pre-wrap text-sm text-gray-800 max-h-96 overflow-y-auto">{optimizeResult.optimizedContent}</pre>
                        </div>
                      </div>
                    )}

                    {/* 优化标题 */}
                    {optimizeResult.titles?.length > 0 && (
                      <div className="p-4 bg-white border border-gray-200 rounded-lg">
                        <h4 className="font-medium text-gray-700 mb-2">📌 推荐标题</h4>
                        <div className="space-y-1">
                          {optimizeResult.titles.map((title: string, i: number) => (
                            <div key={i} className="text-sm text-gray-600">
                              {i + 1}. {title}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* 错误提示 */}
        {error && (
          <div className="mt-4 p-4 bg-red-50 text-red-600 rounded-lg">{error}</div>
        )}
      </div>

      {/* 历史文章 */}
      {!currentArticle && articles.length > 0 && (
        <div className="mt-8">
          <h2 className="font-semibold text-gray-800 mb-4">📚 历史文章</h2>
          <div className="space-y-2">
            {articles.slice(0, 5).map((article) => (
              <div
                key={article.id}
                className="p-4 bg-white rounded-lg border border-gray-100 hover:border-gray-200 cursor-pointer"
                onClick={() => {
                  setCurrentArticle(article)
                  if (article.content) {
                    setDraft(article.content)
                    setEditedDraft(article.content)
                    setStep('draft')
                  } else if (article.outline) {
                    setOutline(JSON.parse(article.outline))
                    setStep('outline')
                  }
                }}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-medium text-gray-800">
                      {article.title || article.topic || '无标题'}
                    </h3>
                    <p className="text-sm text-gray-500 mt-1">
                      {article.style?.name && `风格: ${article.style.name} · `}
                      {new Date(article.updatedAt).toLocaleDateString()}
                    </p>
                  </div>
                  <span
                    className={`px-2 py-1 text-xs rounded ${
                      article.stage === 'final'
                        ? 'bg-green-100 text-green-700'
                        : article.stage === 'draft'
                        ? 'bg-blue-100 text-blue-700'
                        : 'bg-gray-100 text-gray-600'
                    }`}
                  >
                    {{ topic: '选题', outline: '大纲', draft: '初稿', final: '定稿' }[article.stage] ||
                      article.stage}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
