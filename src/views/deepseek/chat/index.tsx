import { useSearchParams } from 'react-router-dom'
import AiChatPanel from '@/components/ai-chat'

const DeepSeekChatPage = () => {
  const [params] = useSearchParams()
  const model = params.get('model') || ''

  return (
    <div className="page-shell">
      <AiChatPanel model={model} assistantName="DeepSeek" endpoint="/deepseek/completions" />
    </div>
  )
}

export default DeepSeekChatPage
