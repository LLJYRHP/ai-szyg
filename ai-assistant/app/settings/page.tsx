'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'

type User = {
  id: string
  name: string
  jobTitle?: string
  industry?: string
  interests?: string
  bio?: string
  goals?: string
}

type Model = {
  id: string
  name: string
  provider: string
  apiKey: string
  baseUrl?: string
  isDefault: boolean
}

export default function SettingsPage() {
  const [user, setUser] = useState<User | null>(null)
  const [models, setModels] = useState<Model[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [activeTab, setActiveTab] = useState<'profile' | 'models' | 'memory'>('profile')

  // Model form
  const [showModelForm, setShowModelForm] = useState(false)
  const [editingModel, setEditingModel] = useState<Model | null>(null)
  const [modelForm, setModelForm] = useState({
    name: '',
    provider: 'OpenAI',
    apiKey: '',
    baseUrl: '',
    isDefault: false,
  })

  useEffect(() => {
    fetch('/api/user')
      .then((res) => res.json())
      .then((data) => {
        setUser(data)
        setLoading(false)
      })

    fetchModels()
  }, [])

  const fetchModels = async () => {
    try {
      const res = await fetch('/api/models')
      if (!res.ok) throw new Error('Failed to fetch')
      const data = await res.json()
      setModels(Array.isArray(data) ? data : [])
    } catch (error) {
      console.error('Failed to fetch models:', error)
      setModels([])
    }
  }

  const handleSaveUser = async () => {
    if (!user) return
    setSaving(true)
    setSaved(false)

    try {
      const res = await fetch('/api/user', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(user),
      })
      if (res.ok) {
        setSaved(true)
        setTimeout(() => setSaved(false), 2000)
      }
    } catch (error) {
      console.error('Failed to save:', error)
    } finally {
      setSaving(false)
    }
  }

  const handleSaveModel = async () => {
    try {
      if (editingModel) {
        await fetch(`/api/models/${editingModel.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(modelForm),
        })
      } else {
        await fetch('/api/models', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(modelForm),
        })
      }
      await fetchModels()
      setShowModelForm(false)
      setEditingModel(null)
      setModelForm({ name: '', provider: 'OpenAI', apiKey: '', baseUrl: '', isDefault: false })
    } catch (error) {
      console.error('Failed to save model:', error)
    }
  }

  const handleDeleteModel = async (id: string) => {
    if (!confirm('确定要删除这个模型配置吗？')) return
    try {
      await fetch(`/api/models/${id}`, { method: 'DELETE' })
      await fetchModels()
    } catch (error) {
      console.error('Failed to delete model:', error)
    }
  }

  const editModel = (model: Model) => {
    setEditingModel(model)
    setModelForm({
      name: model.name,
      provider: model.provider,
      apiKey: model.apiKey,
      baseUrl: model.baseUrl || '',
      isDefault: model.isDefault,
    })
    setShowModelForm(true)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">加载中...</div>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-800">设置</h1>
        <p className="text-gray-500">管理你的账号和配置</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-6 border-b border-gray-200">
        <button
          onClick={() => setActiveTab('profile')}
          className={`px-4 py-2 font-medium border-b-2 -mb-px ${
            activeTab === 'profile'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          用户档案
        </button>
        <button
          onClick={() => setActiveTab('models')}
          className={`px-4 py-2 font-medium border-b-2 -mb-px ${
            activeTab === 'models'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          模型配置
        </button>
        <button
          onClick={() => setActiveTab('memory')}
          className={`px-4 py-2 font-medium border-b-2 -mb-px ${
            activeTab === 'memory'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          记忆管理
        </button>
      </div>

      {/* Profile Tab */}
      {activeTab === 'profile' && user && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 space-y-6">
          <div>
            <h2 className="font-semibold text-gray-800 mb-4">基本信息</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">名字</label>
                <input
                  type="text"
                  value={user.name}
                  onChange={(e) => setUser({ ...user, name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">职业头衔</label>
                <input
                  type="text"
                  value={user.jobTitle || ''}
                  onChange={(e) => setUser({ ...user, jobTitle: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="如：科技博主、内容创作者"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">行业领域</label>
                <input
                  type="text"
                  value={user.industry || ''}
                  onChange={(e) => setUser({ ...user, industry: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="如：AI、科技、创业、副业"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">创作兴趣</label>
                <input
                  type="text"
                  value={user.interests || ''}
                  onChange={(e) => setUser({ ...user, interests: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="用逗号分隔，如：AI副业、科技趋势"
                />
              </div>
            </div>
          </div>

          <div>
            <h2 className="font-semibold text-gray-800 mb-4">个人简介</h2>
            <textarea
              value={user.bio || ''}
              onChange={(e) => setUser({ ...user, bio: e.target.value })}
              rows={3}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="简单介绍一下你自己..."
            />
          </div>

          <div>
            <h2 className="font-semibold text-gray-800 mb-4">创作目标</h2>
            <textarea
              value={user.goals || ''}
              onChange={(e) => setUser({ ...user, goals: e.target.value })}
              rows={2}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="你想通过创作实现什么？"
            />
          </div>

          <div className="flex items-center gap-4 pt-4 border-t border-gray-100">
            <button
              onClick={handleSaveUser}
              disabled={saving}
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
            >
              {saving ? '保存中...' : '保存'}
            </button>
            {saved && <span className="text-green-600 text-sm">✓ 已保存</span>}
          </div>
        </div>
      )}

      {/* Models Tab */}
      {activeTab === 'models' && (
        <div>
          <div className="flex justify-between items-center mb-4">
            <p className="text-gray-500 text-sm">
              配置你的 AI 模型 API，以便使用写作和聊天功能
            </p>
            <button
              onClick={() => {
                setEditingModel(null)
                setModelForm({ name: '', provider: 'OpenAI', apiKey: '', baseUrl: '', isDefault: false })
                setShowModelForm(true)
              }}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              + 添加模型
            </button>
          </div>

          {/* 模型列表 */}
          <div className="space-y-3">
            {models.length === 0 ? (
              <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-8 text-center text-gray-500">
                还没有配置任何模型，请添加一个
              </div>
            ) : (
              models.map((model) => (
                <div
                  key={model.id}
                  className={`bg-white rounded-xl shadow-sm border p-4 ${
                    model.isDefault ? 'border-blue-300 ring-2 ring-blue-100' : 'border-gray-100'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-medium text-gray-800">{model.name}</h3>
                        {model.isDefault && (
                          <span className="px-2 py-0.5 bg-blue-100 text-blue-600 text-xs rounded-full">
                            默认
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-gray-500 mt-1">
                        {model.provider} {model.baseUrl && `· ${model.baseUrl}`}
                      </p>
                      <p className="text-xs text-gray-400 mt-1">API Key: ••••••••{model.apiKey.slice(-4)}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => editModel(model)}
                        className="px-3 py-1 text-sm text-gray-600 hover:bg-gray-100 rounded"
                      >
                        编辑
                      </button>
                      <button
                        onClick={() => handleDeleteModel(model.id)}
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

          {/* 模型表单弹窗 */}
          {showModelForm && (
            <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
              <div className="bg-white rounded-xl shadow-xl max-w-md w-full">
                <div className="p-6 border-b border-gray-100">
                  <h2 className="text-xl font-semibold">
                    {editingModel ? '编辑模型' : '添加模型'}
                  </h2>
                </div>
                <div className="p-6 space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">模型名称</label>
                    <input
                      type="text"
                      value={modelForm.name}
                      onChange={(e) => setModelForm({ ...modelForm, name: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="如：GPT-4、Claude-3"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">提供商</label>
                    <select
                      value={modelForm.provider}
                      onChange={(e) => setModelForm({ ...modelForm, provider: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
>
                      <option value="OpenAI">OpenAI</option>
                      <option value="Anthropic">Anthropic</option>
                      <option value="DeepSeek">DeepSeek</option>
                      <option value="MiniMax">MiniMax</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">API Key</label>
                    <input
                      type="password"
                      value={modelForm.apiKey}
                      onChange={(e) => setModelForm({ ...modelForm, apiKey: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="sk-..."
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      API 地址（可选）
                    </label>
                    <input
                      type="text"
                      value={modelForm.baseUrl}
                      onChange={(e) => setModelForm({ ...modelForm, baseUrl: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="如使用代理或第三方接口"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="isDefault"
                      checked={modelForm.isDefault}
                      onChange={(e) => setModelForm({ ...modelForm, isDefault: e.target.checked })}
                      className="rounded border-gray-300"
                    />
                    <label htmlFor="isDefault" className="text-sm text-gray-700">
                      设为默认模型
                    </label>
                  </div>
                </div>
                <div className="p-6 border-t border-gray-100 flex justify-end gap-3">
                  <button
                    onClick={() => {
                      setShowModelForm(false)
                      setEditingModel(null)
                    }}
                    className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg"
                  >
                    取消
                  </button>
                  <button
                    onClick={handleSaveModel}
                    disabled={!modelForm.name || !modelForm.apiKey}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
                  >
                    保存
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Memory Tab */}
      {activeTab === 'memory' && (
        <div>
          <div className="flex justify-between items-center mb-4">
            <p className="text-gray-500 text-sm">
              AI 会自动记住重要的偏好信息，你也可以手动添加
            </p>
            <Link
              href="/memory"
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              管理记忆
            </Link>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
            <h2 className="font-semibold text-gray-800 mb-4">💡 记忆说明</h2>
            <ul className="space-y-2 text-gray-600">
              <li>• AI 会在对话中自动学习你的偏好</li>
              <li>• 包含"我喜欢"、"我倾向"的句子会被自动记住</li>
              <li>• 记忆会帮助 AI 生成更符合你风格的内容</li>
              <li>• 你可以随时在记忆管理中编辑或删除</li>
            </ul>
          </div>
        </div>
      )}
    </div>
  )
}
