'use client'

import { useState, useEffect } from 'react'

type SampleArticle = {
  title: string
  content: string
}

type WritingStyle = {
  id: string
  name: string
  tone: string
  structure: string
  expression: string
  tabooWords: string[]
  forbiddenTopics: string[]
  sampleArticles: SampleArticle[]
  writingPatterns: {
    openers: string[]
    transitions: string[]
    emphasis: string[]
    closers: string[]
  } | null
  isDefault: boolean
}

const toneOptions = [
  { value: 'formal', label: '正式' },
  { value: 'casual', label: '轻松' },
  { value: 'humorous', label: '幽默' },
]

const structureOptions = [
  { value: 'list', label: '清单式' },
  { value: 'narrative', label: '叙事式' },
  { value: 'debate', label: '对比式' },
]

const expressionOptions = [
  { value: 'simple', label: '简洁' },
  { value: 'rich', label: '丰富' },
  { value: 'academic', label: '学术' },
]

export default function StylePage() {
  const [styles, setStyles] = useState<WritingStyle[]>([])
  const [loading, setLoading] = useState(true)
  const [editingStyle, setEditingStyle] = useState<WritingStyle | null>(null)
  const [isCreating, setIsCreating] = useState(false)

  // 新建风格表单
  const [newStyle, setNewStyle] = useState<Partial<WritingStyle>>({
    name: '',
    tone: 'casual',
    structure: 'narrative',
    expression: 'simple',
    tabooWords: [],
    forbiddenTopics: [],
    sampleArticles: [],
    writingPatterns: {
      openers: [],
      transitions: [],
      emphasis: [],
      closers: [],
    },
  })

  // 示例文章输入状态
  const [newArticleTitle, setNewArticleTitle] = useState('')
  const [newArticleContent, setNewArticleContent] = useState('')

  useEffect(() => {
    fetchStyles()
  }, [])

  // 兼容旧数据解析（可能是逗号分隔字符串或 JSON 数组）
function parseJsonField<T>(value: any, defaultValue: T): T {
  if (!value) return defaultValue
  if (Array.isArray(value)) return value as T
  try {
    return JSON.parse(value)
  } catch {
    // 兼容旧数据：逗号分隔的字符串转数组
    if (typeof value === 'string' && value.includes(',')) {
      return value.split(',').filter((s: string) => s.trim()) as unknown as T
    }
    return defaultValue
  }
}

const fetchStyles = async () => {
    try {
      const res = await fetch('/api/styles')
      const data = await res.json()
      // 解析 JSON 字段（兼容旧数据：可能是逗号分隔字符串或 JSON 数组）
      const parsed = data.map((s: any) => ({
        ...s,
        tabooWords: parseJsonField(s.tabooWords, []),
        forbiddenTopics: parseJsonField(s.forbiddenTopics, []),
        sampleArticles: parseJsonField(s.sampleArticles, []),
        writingPatterns: parseJsonField(s.writingPatterns, null),
      }))
      setStyles(parsed)
    } catch (error) {
      console.error('Failed to fetch styles:', error)
    } finally {
      setLoading(false)
    }
  }

  // 添加示例文章
  const addSampleArticle = () => {
    if (!newArticleTitle.trim() || !newArticleContent.trim()) {
      alert('请填写标题和内容')
      return
    }
    const article: SampleArticle = {
      title: newArticleTitle.trim(),
      // 保存时截断到1000字
      content: newArticleContent.slice(0, 1000),
    }

    if (isCreating) {
      const current = newStyle.sampleArticles || []
      if (current.length >= 3) {
        alert('最多添加3篇示例文章')
        return
      }
      setNewStyle({ ...newStyle, sampleArticles: [...current, article] })
    } else if (editingStyle) {
      const current = editingStyle.sampleArticles || []
      if (current.length >= 3) {
        alert('最多添加3篇示例文章')
        return
      }
      setEditingStyle({ ...editingStyle, sampleArticles: [...current, article] })
    }

    setNewArticleTitle('')
    setNewArticleContent('')
  }

  // 删除示例文章
  const removeSampleArticle = (index: number) => {
    if (isCreating) {
      const current = [...(newStyle.sampleArticles || [])]
      current.splice(index, 1)
      setNewStyle({ ...newStyle, sampleArticles: current })
    } else if (editingStyle) {
      const current = [...(editingStyle.sampleArticles || [])]
      current.splice(index, 1)
      setEditingStyle({ ...editingStyle, sampleArticles: current })
    }
  }

  const handleCreate = async () => {
    try {
      const res = await fetch('/api/styles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newStyle),
      })
      if (res.ok) {
        await fetchStyles()
        setIsCreating(false)
        setNewStyle({
          name: '',
          tone: 'casual',
          structure: 'narrative',
          expression: 'simple',
          tabooWords: [],
          forbiddenTopics: [],
          sampleArticles: [],
          writingPatterns: { openers: [], transitions: [], emphasis: [], closers: [] },
        })
      }
    } catch (error) {
      console.error('Failed to create style:', error)
    }
  }

  const handleUpdate = async () => {
    if (!editingStyle) return
    try {
      const res = await fetch(`/api/styles/${editingStyle.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editingStyle),
      })
      if (res.ok) {
        await fetchStyles()
        setEditingStyle(null)
      }
    } catch (error) {
      console.error('Failed to update style:', error)
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('确定要删除这个风格吗？')) return
    try {
      const res = await fetch(`/api/styles/${id}`, { method: 'DELETE' })
      if (res.ok) {
        await fetchStyles()
      }
    } catch (error) {
      console.error('Failed to delete style:', error)
    }
  }

  const handleSetDefault = async (id: string) => {
    try {
      const res = await fetch(`/api/styles/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isDefault: true }),
      })
      if (res.ok) {
        await fetchStyles()
      }
    } catch (error) {
      console.error('Failed to set default:', error)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">加载中...</div>
      </div>
    )
  }

  // 获取当前正在编辑的风格的文章列表
  const getCurrentArticles = (): SampleArticle[] => {
    if (isCreating) return newStyle.sampleArticles || []
    if (editingStyle) return editingStyle.sampleArticles || []
    return []
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">我的风格</h1>
          <p className="text-gray-500">管理你的写作风格偏好</p>
        </div>
        <button
          onClick={() => setIsCreating(true)}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          + 新建风格
        </button>
      </div>

      {/* 风格列表 */}
      <div className="space-y-4">
        {styles.length === 0 ? (
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-8 text-center text-gray-500">
            还没有创建任何风格，点击「新建风格」开始
          </div>
        ) : (
          styles.map((style) => (
            <div
              key={style.id}
              className={`bg-white rounded-xl shadow-sm border p-6 ${
                style.isDefault ? 'border-blue-300 ring-2 ring-blue-100' : 'border-gray-100'
              }`}
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <h3 className="font-semibold text-gray-800">{style.name}</h3>
                    {style.isDefault && (
                      <span className="px-2 py-0.5 bg-blue-100 text-blue-600 text-xs rounded-full">
                        默认
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-4 text-sm text-gray-500">
                    <span>语气：{toneOptions.find((t) => t.value === style.tone)?.label}</span>
                    <span>结构：{structureOptions.find((s) => s.value === style.structure)?.label}</span>
                    <span>表达：{expressionOptions.find((e) => e.value === style.expression)?.label}</span>
                  </div>
                  {style.tabooWords && style.tabooWords.length > 0 && (
                    <div className="mt-2 text-sm text-gray-400">
                      禁忌词：{style.tabooWords.join('、')}
                    </div>
                  )}
                  {style.sampleArticles && style.sampleArticles.length > 0 && (
                    <div className="mt-2 text-sm text-gray-400">
                      示例文章：{style.sampleArticles.length}篇
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {!style.isDefault && (
                    <button
                      onClick={() => handleSetDefault(style.id)}
                      className="px-3 py-1 text-sm text-blue-600 hover:bg-blue-50 rounded"
                    >
                      设为默认
                    </button>
                  )}
                  <button
                    onClick={() => setEditingStyle(style)}
                    className="px-3 py-1 text-sm text-gray-600 hover:bg-gray-100 rounded"
                  >
                    编辑
                  </button>
                  <button
                    onClick={() => handleDelete(style.id)}
                    className="px-3 py-1 text-sm text-red-600 hover:bg-red-50 rounded"
                  >
                    删除
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* 新建/编辑弹窗 */}
      {(isCreating || editingStyle) && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-100">
              <h2 className="text-xl font-semibold">
                {isCreating ? '新建风格' : '编辑风格'}
              </h2>
            </div>

            <div className="p-6 space-y-6">
              {/* 风格名称 */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  风格名称
                </label>
                <input
                  type="text"
                  value={isCreating ? newStyle.name : editingStyle?.name || ''}
                  onChange={(e) =>
                    isCreating
                      ? setNewStyle({ ...newStyle, name: e.target.value })
                      : setEditingStyle({ ...editingStyle!, name: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="如：科技博主风格"
                />
              </div>

              {/* 语气 */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">语气</label>
                <div className="flex gap-2">
                  {toneOptions.map((opt) => (
                    <button
                      key={opt.value}
                      onClick={() =>
                        isCreating
                          ? setNewStyle({ ...newStyle, tone: opt.value })
                          : setEditingStyle({ ...editingStyle!, tone: opt.value })
                      }
                      className={`px-4 py-2 rounded-lg border ${
                        (isCreating ? newStyle.tone : editingStyle?.tone) === opt.value
                          ? 'border-blue-500 bg-blue-50 text-blue-600'
                          : 'border-gray-200 text-gray-600'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* 结构 */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">结构</label>
                <div className="flex gap-2">
                  {structureOptions.map((opt) => (
                    <button
                      key={opt.value}
                      onClick={() =>
                        isCreating
                          ? setNewStyle({ ...newStyle, structure: opt.value })
                          : setEditingStyle({ ...editingStyle!, structure: opt.value })
                      }
                      className={`px-4 py-2 rounded-lg border ${
                        (isCreating ? newStyle.structure : editingStyle?.structure) === opt.value
                          ? 'border-blue-500 bg-blue-50 text-blue-600'
                          : 'border-gray-200 text-gray-600'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* 表达 */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">表达</label>
                <div className="flex gap-2">
                  {expressionOptions.map((opt) => (
                    <button
                      key={opt.value}
                      onClick={() =>
                        isCreating
                          ? setNewStyle({ ...newStyle, expression: opt.value })
                          : setEditingStyle({ ...editingStyle!, expression: opt.value })
                      }
                      className={`px-4 py-2 rounded-lg border ${
                        (isCreating ? newStyle.expression : editingStyle?.expression) === opt.value
                          ? 'border-blue-500 bg-blue-50 text-blue-600'
                          : 'border-gray-200 text-gray-600'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* 禁忌词 */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  禁忌词（用回车分隔）
                </label>
                <textarea
                  value={
                    isCreating
                      ? newStyle.tabooWords?.join('\n') || ''
                      : editingStyle?.tabooWords?.join('\n') || ''
                  }
                  onChange={(e) => {
                    const words = e.target.value.split('\n').filter((w) => w.trim())
                    isCreating
                      ? setNewStyle({ ...newStyle, tabooWords: words })
                      : setEditingStyle({ ...editingStyle!, tabooWords: words })
                  }}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="如：作为一个AI&#10;首先&#10;其次"
                />
              </div>

              {/* 写作习惯 */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  写作习惯（选填）
                </label>
                <div className="space-y-3">
                  <div>
                    <span className="text-xs text-gray-500">开头语（用回车分隔）</span>
                    <textarea
                      value={
                        isCreating
                          ? newStyle.writingPatterns?.openers.join('\n') || ''
                          : editingStyle?.writingPatterns?.openers.join('\n') || ''
                      }
                      onChange={(e) => {
                        const arr = e.target.value.split('\n').filter((w) => w.trim())
                        const patterns = isCreating
                          ? newStyle.writingPatterns || { openers: [], transitions: [], emphasis: [], closers: [] }
                          : editingStyle?.writingPatterns || { openers: [], transitions: [], emphasis: [], closers: [] }
                        isCreating
                          ? setNewStyle({ ...newStyle, writingPatterns: { ...patterns, openers: arr } })
                          : setEditingStyle({ ...editingStyle!, writingPatterns: { ...patterns, openers: arr } })
                      }}
                      rows={2}
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                      placeholder="如：我先说一个结论&#10;很多人有个误区"
                    />
                  </div>
                  <div>
                    <span className="text-xs text-gray-500">转折语（用回车分隔）</span>
                    <textarea
                      value={
                        isCreating
                          ? newStyle.writingPatterns?.transitions.join('\n') || ''
                          : editingStyle?.writingPatterns?.transitions.join('\n') || ''
                      }
                      onChange={(e) => {
                        const arr = e.target.value.split('\n').filter((w) => w.trim())
                        const patterns = isCreating
                          ? newStyle.writingPatterns || { openers: [], transitions: [], emphasis: [], closers: [] }
                          : editingStyle?.writingPatterns || { openers: [], transitions: [], emphasis: [], closers: [] }
                        isCreating
                          ? setNewStyle({ ...newStyle, writingPatterns: { ...patterns, transitions: arr } })
                          : setEditingStyle({ ...editingStyle!, writingPatterns: { ...patterns, transitions: arr } })
                      }}
                      rows={2}
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                      placeholder="如：但问题是&#10;换句话说"
                    />
                  </div>
                  <div>
                    <span className="text-xs text-gray-500">强调语（用回车分隔）</span>
                    <textarea
                      value={
                        isCreating
                          ? newStyle.writingPatterns?.emphasis.join('\n') || ''
                          : editingStyle?.writingPatterns?.emphasis.join('\n') || ''
                      }
                      onChange={(e) => {
                        const arr = e.target.value.split('\n').filter((w) => w.trim())
                        const patterns = isCreating
                          ? newStyle.writingPatterns || { openers: [], transitions: [], emphasis: [], closers: [] }
                          : editingStyle?.writingPatterns || { openers: [], transitions: [], emphasis: [], closers: [] }
                        isCreating
                          ? setNewStyle({ ...newStyle, writingPatterns: { ...patterns, emphasis: arr } })
                          : setEditingStyle({ ...editingStyle!, writingPatterns: { ...patterns, emphasis: arr } })
                      }}
                      rows={2}
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                      placeholder="如：一定要记住&#10;这点很关键"
                    />
                  </div>
                </div>
              </div>

              {/* 示例文章 */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  示例文章（最多3篇，用于风格学习）
                </label>
                {/* 添加新文章表单 */}
                <div className="flex gap-2 mb-2">
                  <input
                    type="text"
                    value={newArticleTitle}
                    onChange={(e) => setNewArticleTitle(e.target.value)}
                    placeholder="文章标题"
                    className="flex-1 px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <button
                    onClick={addSampleArticle}
                    className="px-3 py-2 bg-blue-100 text-blue-600 rounded-lg text-sm hover:bg-blue-200"
                  >
                    + 添加
                  </button>
                </div>
                <textarea
                  value={newArticleContent}
                  onChange={(e) => setNewArticleContent(e.target.value)}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 mb-2"
                  placeholder="粘贴文章内容（会自动截取前1000字保存）..."
                />
                {/* 已添加文章列表 */}
                <div className="space-y-2">
                  {getCurrentArticles().map((article, idx) => (
                    <div key={idx} className="flex items-start gap-2 bg-gray-50 p-2 rounded">
                      <div className="flex-1">
                        <div className="text-sm font-medium">{article.title}</div>
                        <div className="text-xs text-gray-500 truncate">
                          {article.content.slice(0, 100)}...
                        </div>
                      </div>
                      <button
                        onClick={() => removeSampleArticle(idx)}
                        className="text-red-500 text-sm hover:text-red-700"
                      >
                        删除
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="p-6 border-t border-gray-100 flex justify-end gap-3">
              <button
                onClick={() => {
                  setIsCreating(false)
                  setEditingStyle(null)
                  setNewArticleTitle('')
                  setNewArticleContent('')
                }}
                className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg"
              >
                取消
              </button>
              <button
                onClick={isCreating ? handleCreate : handleUpdate}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                {isCreating ? '创建' : '保存'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
