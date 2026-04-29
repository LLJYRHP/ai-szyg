import Link from 'next/link'

export default function Home() {
  return (
    <div className="max-w-4xl mx-auto">
      {/* 欢迎区域 */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-800 mb-2">欢迎回来 👋</h1>
        <p className="text-gray-500">你的专属AI写作搭档，越用越懂你</p>
      </div>

      {/* 快速操作 */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        <Link
          href="/writing"
          className="p-6 bg-white rounded-xl shadow-sm border border-gray-100 hover:shadow-md transition-shadow group"
        >
          <div className="text-3xl mb-3">📝</div>
          <h2 className="font-semibold text-gray-800 mb-1 group-hover:text-blue-600 transition-colors">
            开始写作
          </h2>
          <p className="text-sm text-gray-500">选题 → 大纲 → 初稿</p>
        </Link>

        <Link
          href="/chat"
          className="p-6 bg-white rounded-xl shadow-sm border border-gray-100 hover:shadow-md transition-shadow group"
        >
          <div className="text-3xl mb-3">💬</div>
          <h2 className="font-semibold text-gray-800 mb-1 group-hover:text-blue-600 transition-colors">
            AI 员工
          </h2>
          <p className="text-sm text-gray-500">日常问答，调用记忆</p>
        </Link>

        <Link
          href="/style"
          className="p-6 bg-white rounded-xl shadow-sm border border-gray-100 hover:shadow-md transition-shadow group"
        >
          <div className="text-3xl mb-3">🎨</div>
          <h2 className="font-semibold text-gray-800 mb-1 group-hover:text-blue-600 transition-colors">
            我的风格
          </h2>
          <p className="text-sm text-gray-500">管理写作风格偏好</p>
        </Link>
      </div>

      {/* 功能说明 */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
        <h2 className="font-semibold text-gray-800 mb-4">💡 使用提示</h2>
        <ul className="space-y-3 text-gray-600">
          <li className="flex items-start gap-2">
            <span className="text-blue-500 mt-0.5">•</span>
            <span>
              <strong>写作工作台</strong>：输入主题，AI会帮你完成从选题到初稿的全流程
            </span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-blue-500 mt-0.5">•</span>
            <span>
              <strong>风格学习</strong>：在「我的风格」中配置你的写作习惯，AI会更像你
            </span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-blue-500 mt-0.5">•</span>
            <span>
              <strong>记忆系统</strong>：AI会自动记住重要的偏好信息，越用越懂你
            </span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-blue-500 mt-0.5">•</span>
            <span>
              <strong>模型配置</strong>：在「设置」中添加你的AI模型API密钥
            </span>
          </li>
        </ul>
      </div>
    </div>
  )
}
