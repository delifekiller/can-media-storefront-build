'use client'

import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { useChat } from '@ai-sdk/react'
import { DefaultChatTransport } from 'ai'
import { ArrowUp, Bot, MessageCircle, Minus, Sparkles, X } from 'lucide-react'
import { createTelegramLink, createWhatsAppLink } from '@/lib/contact'

const contactUrl = createWhatsAppLink()
const telegramUrl = createTelegramLink()
const suggestions = ['Hangi ürünler var?', 'Shopier ile nasıl ödeme yaparım?', 'Bir ürün hakkında bilgi ver']

export function ChatWidget() {
  const [open, setOpen] = useState(false)
  const [input, setInput] = useState('')
  const bottomRef = useRef<HTMLDivElement>(null)
  const { messages, sendMessage, status, error, stop, regenerate } = useChat({
    transport: new DefaultChatTransport({ api: '/api/chat' }),
  })
  const isBusy = status === 'submitted' || status === 'streaming'

  useEffect(() => {
    if (open) bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages, open, status])

  function send(text = input) {
    const trimmed = text.trim()
    if (!trimmed || isBusy) return
    sendMessage({ text: trimmed })
    setInput('')
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    send()
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key !== 'Enter' || event.shiftKey) return
    if (event.nativeEvent.isComposing || event.keyCode === 229) return
    event.preventDefault()
    send()
  }

  return <>
    {open && <section className="support-chat" role="dialog" aria-label="CAN MEDIA canlı destek sohbeti">
      <header className="support-chat-header">
        <div className="chat-avatar"><img src="/support-bot.png" alt="CAN MEDIA destek botu"/><span className="chat-online-dot"/></div>
        <div className="chat-heading"><strong>CAN MEDIA destek</strong><span><i/> Genellikle hemen yanıtlar</span></div>
        {isBusy && <button className="chat-header-action" onClick={() => stop()} aria-label="Yanıtı durdur"><Minus size={16}/></button>}
        <button className="chat-header-action" onClick={() => setOpen(false)} aria-label="Sohbeti küçült"><X size={17}/></button>
      </header>

      <div className="support-chat-messages" aria-live="polite" aria-relevant="additions text">
        <div className="chat-day-label">CAN MEDIA ASİSTANI</div>
        {messages.length === 0 && <div className="chat-welcome"><div className="chat-welcome-icon"><Sparkles size={17}/></div><strong>Merhaba, hoş geldin.</strong><p>Ürünlerimiz, dijital kodlar veya Shopier ile ödeme hakkında sorularını yanıtlayabilirim.</p><div className="chat-suggestions">{suggestions.map((suggestion) => <button key={suggestion} disabled={isBusy} onClick={() => send(suggestion)}>{suggestion}</button>)}</div></div>}
        {messages.map((message) => <div key={message.id} className={`chat-message ${message.role === 'user' ? 'chat-message-user' : 'chat-message-assistant'}`}>
          {message.role === 'assistant' && <span className="chat-message-avatar"><img src="/support-bot.png" alt=""/></span>}
          <div className="chat-message-bubble">{message.parts.map((part, index) => part.type === 'text' ? <span key={`${message.id}-${index}`}>{part.text}</span> : null)}</div>
        </div>)}
        {isBusy && <div className="chat-typing" aria-label="CAN MEDIA yanıt yazıyor"><i/><i/><i/></div>}
        {error && <div className="chat-error" role="alert"><span>Yanıt alınamadı. Yeniden deneyebilir ya da destek için bize yazabilirsin.</span><div className="chat-error-actions"><button type="button" onClick={() => regenerate()}>Tekrar dene</button><a href={contactUrl} target="_blank" rel="noreferrer">WhatsApp desteği</a><a href={telegramUrl} target="_blank" rel="noreferrer">Telegram desteği</a></div></div>}
        <div ref={bottomRef}/>
      </div>

      <form className="support-chat-form" onSubmit={handleSubmit}>
        <textarea value={input} onChange={(event) => setInput(event.target.value)} onKeyDown={handleKeyDown} maxLength={500} placeholder="Bir şey sor..." aria-label="Mesajını yaz" rows={1} disabled={isBusy} />
        <button type="submit" disabled={!input.trim() || isBusy} aria-label="Mesajı gönder"><ArrowUp size={17}/></button>
        <p>Yapay zekâ desteklidir; önemli satın alma ayrıntılarını teyit et.</p>
      </form>
    </section>}
    <button className={`support-chat-launcher ${open ? 'support-chat-launcher-open' : ''}`} onClick={() => setOpen((current) => !current)} aria-label={open ? 'Sohbeti küçült' : 'CAN MEDIA yapay zekâ destek sohbetini aç'} aria-expanded={open}>
      {open ? <Minus size={21}/> : <><MessageCircle size={20}/><span>CAN MEDIA&apos;ya sor</span></>}
    </button>
  </>
}
