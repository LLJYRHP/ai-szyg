'use client'

import { useState, useEffect } from 'react'

type Memory = {
  id: string
  content: string
  category: string | null
  importance: number
  tags: string[]
  source: string
  useCount: number
  createdAt: string
  lastUsedAt: string
}

const categoryLabels: Record<string, string> = {
  personal: '个人',
  work: '工作',
  industry: '行业',
  preference: '偏好',
  goal: '目标',
  style: '风格',
}

const categoryColors: Record<string, string> = {
  personal: 'bg-purple-100 text-purple-700',
  work: 'bg-blue-100 text-blue-700',
  industry: 'bg-green-100 text-green-700',
  preference: 'bg-orange-100 text-orange-700',
  goal: 'bg-red-100 text-red-700',
  style: 'bg-pink-100 text-pink-700',
}

export default function MemoryPage() {
  const [memories, setMemories] = useState<Memory[]>([])
  const [loading, setLoading] = useState(true)
  const [showAddForm, setShowAddForm] = useState(false)
  const [editingMemory, setEditingMemory] = useState<Memory | null>(null)
  const [newMemory, setNewMemory] = useState({
    content: '',
    category: 'personal',
    importance: 3,
  })
  const [filter, setFilter] = useState<string>('all')

  useEffect(() => {
    fetchMemories()
  }, [])

  const fetchMemories = async () => {
    try {
      const res = await fetch('/api/memories')
      const data = await res.json()
      setMemories(data)
    } catch (error) {
      console.error('Failed to fetch memories:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleAdd = async () => {
    if (!newMemory.content.trim()) return

    try {
      await fetch('/api/memories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newMemory),
      })
      await fetchMemories()
      setNewMemory({ content: '', category: 'personal', importance: 3 })
      setShowAddForm(false)
    } catch (error) {
      console.error('Failed to add memory:', error)
    }
  }

  const handleUpdate = async () => {
    if (!editingMemory) return

    try {
      await fetch(`/api/memories/${editingMemory.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: editingMemory.content,
          category: editingMemory.category,
          importance: editingMemory.importance,
        }),
      })
      await fetchMemories()
      setEditingMemory(null)
    } catch (error) {
      console.error('Failed to update memory:', error)
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('确定要删除这条记忆吗？')) return

    try {
      await fetch(`/api/memories/${id}`, { method: 'DELETE' })
      await fetchMemories()
    } catch (error) {
      console.error('Failed to delete memory:', error)
    }
  }

  const filteredMemories = memories.filter((m) => {
    if (filter === 'all') return true
    return m.category === filter
  })

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">加载中...</div>
      </div>
    )
  }

  return (
    <div className="max-w-3xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">记忆库</h1>
          <p className="text-gray-500">AI 记住的重要信息</p>
        </div>
        <button
          onClick={() => setShowAddForm(true)}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          + 添加记忆
        </button>
      </div>

      {/* 筛选 */}
      <div className="flex gap-2 mb-6 flex-wrap">
        <button
          onClick={() => setFilter('all')}
          className={`px-3 py-1.5 rounded-full text-sm ${
            filter === 'all'
              ? 'bg-gray-800 text-white'
              : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
          }`}
        >
          全部
        </button>
        {Object.entries(categoryLabels).map(([key, label]) => (
          <button
            key={key}
            onClick={() => setFilter(key)}
            className={`px-3 py-1.5 rounded-full text-sm ${
              filter === key
                ? 'bg-gray-800 text-white'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* 记忆列表 */}
      <div className="space-y-3">
        {filteredMemories.length === 0 ? (
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-8 text-center text-gray-500">
            {filter === 'all' ? '还没有记忆，AI会在对话中自动学习' : '该分类下暂无记忆'}
          </div>
        ) : (
          filteredMemories.map((memory) => (
            <div
              key={memory.id}
              className="bg-white rounded-xl shadow-sm border border-gray-100 p-4"
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <span
                      className={`px-2 py-0.5 text-xs rounded-full ${
                        categoryColors[memory.category || 'personal'] ||
                        'bg-gray-100 text-gray-700'
                      }`}
                    >
                      {categoryLabels[memory.category || 'personal'] || '未分类'}
                    </span>
                    <span className="text-xs text-gray-400">
                      被使用 {memory.useCount} 次
                    </span>
                    <span className="text-xs text-gray-400">
                      {memory.source === 'auto' ? '自动提取' : '手动添加'}
                    </span>
                  </div>
                  <p className="text-gray-800">{memory.content}</p>
                </div>
                <div className="flex items-center gap-2 ml-4">
                  <button
                    onClick={() => setEditingMemory(memory)}
                    className="p-1 text-gray-400 hover:text-gray-600"
                  >
                    ✏️
                  </button>
                  <button
                    onClick={() => handleDelete(memory.id)}
                    className="p-1 text-gray-400 hover:text-red-500"
                  >
                    🗑️
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* 添加记忆弹窗 */}
      {showAddForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full">
            <div className="p-6 border-b border-gray-100">
              <h2 className="text-xl font-semibold">添加记忆</h2>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">记忆内容</label>
                <textarea
                  value={newMemory.content}
                  onChange={(e) => setNewMemory({ ...newMemory, content: e.target.value })}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="输入要记住的信息..."
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">分类</label>
                <select
                  value={newMemory.category}
                  onChange={(e) => setNewMemory({ ...newMemory, category: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {Object.entries(categoryLabels).map(([key, label]) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  重要程度：{newMemory.importance}
                </label>
                <input
                  type="range"
                  min="1"
                  max="5"
                  value={newMemory.importance}
                  onChange={(e) =>
                    setNewMemory({ ...newMemory, importance: parseInt(e.target.value) })
                  }
                  className="w-full"
                />
              </div>
            </div>
            <div className="p-6 border-t border-gray-100 flex justify-end gap-3">
              <button
                onClick={() => setShowAddForm(false)}
                className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg"
              >
                取消
              </button>
              <button
                onClick={handleAdd}
                disabled={!newMemory.content.trim()}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
              >
                添加
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 编辑记忆弹窗 */}
      {editingMemory && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full">
            <div className="p-6 border-b border-gray-100">
              <h2 className="text-xl font-semibold">编辑记忆</h2>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">记忆内容</label>
                <textarea
                  value={editingMemory.content}
                  onChange={(e) => setEditingMemory({ ...editingMemory, content: e.target.value })}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">分类</label>
                <select
                  value={editingMemory.category || 'personal'}
                  onChange={(e) =>
                    setEditingMemory({ ...editingMemory, category: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {Object.entries(categoryLabels).map(([key, label]) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="p-6 border-t border-gray-100 flex justify-end gap-3">
              <button
                onClick={() => setEditingMemory(null)}
                className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg"
              >
                取消
              </button>
              <button
                onClick={handleUpdate}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                保存
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
