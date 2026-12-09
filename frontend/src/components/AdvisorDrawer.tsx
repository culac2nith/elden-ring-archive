import { useEffect, useRef, useState } from 'react';
import { FolderCog, Loader2, Send, Sparkles, X } from 'lucide-react';
import type {
  AdvisorChatMessage,
  AdvisorFocusContext,
  CharacterSlotSummary,
} from '@shared/contract';
import { sendAdvisorChat } from '../api';

interface AdvisorDrawerProps {
  open: boolean;
  onClose: () => void;
  onOpenSettings: () => void;
  currentCharacter: CharacterSlotSummary | null;
  slotIndex: number;
  sessionId: string | null;
  focus: AdvisorFocusContext;
  focusLabel: string;
  codexAvailable: boolean;
  pendingPrompt: string | null;
  onConsumePendingPrompt: () => void;
}

const QUICK_PROMPTS = [
  '我当前进度还能补齐哪些失色锻造石铃珠？',
  '按我现在加点，有没有顺路能拿的毕业武器推荐？',
  '推进烧树之前有哪些必做支线和容易绝版的道具？',
];

export function AdvisorDrawer({
  open,
  onClose,
  onOpenSettings,
  currentCharacter,
  slotIndex,
  sessionId,
  focus,
  focusLabel,
  codexAvailable,
  pendingPrompt,
  onConsumePendingPrompt,
}: AdvisorDrawerProps) {
  const [messages, setMessages] = useState<AdvisorChatMessage[]>([
    {
      role: 'assistant',
      content:
        '本机 Codex 攻略顾问已就绪。勾选下方上下文后，可直接询问锻造石、魔法祷告、支线节点或针对你当前存档的配装路线。',
    },
  ]);
  const [input, setInput] = useState('');
  const [includeContext, setIncludeContext] = useState(true);
  const [sending, setSending] = useState(false);
  const listRef = useRef<HTMLDivElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (open && pendingPrompt) {
      setInput(pendingPrompt);
      onConsumePendingPrompt();
    }
  }, [open, pendingPrompt, onConsumePendingPrompt]);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages, sending]);

  if (!open) return null;

  const submitMessage = async (textOverride?: string) => {
    const text = (textOverride ?? input).trim();
    if (!text || sending) return;

    const history = messages.slice(-10);
    setMessages((prev) => [...prev, { role: 'user', content: text }]);
    if (!textOverride) setInput('');
    setSending(true);

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    const res = await sendAdvisorChat(
      {
        message: text,
        history,
        includeSaveContext: includeContext,
        slotIndex: includeContext ? slotIndex : null,
        sessionId: includeContext ? sessionId : null,
        focus: includeContext ? focus : null,
      },
      controller.signal,
    );

    setSending(false);
    if (res.ok) {
      setMessages((prev) => [...prev, { role: 'assistant', content: res.data.reply }]);
    } else {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: `调用本机 Codex CLI 失败（${res.error.code}）：${res.error.message}`,
        },
      ]);
    }
  };

  return (
    <>
      <div className="advisor-backdrop" onClick={onClose} />
      <aside className="advisor-drawer" aria-label="AI 攻略顾问">
        <div className="advisor-head">
          <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
            <Sparkles size={16} style={{ color: 'var(--accent-primary)' }} />
            <div>
              <div style={{ fontFamily: 'var(--font-serif)', fontSize: 15, letterSpacing: '0.06em' }}>
                圆桌书库 · Codex 顾问
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 1 }}>
                {codexAvailable ? '本机 Codex CLI 已连接' : '本机 Codex CLI 待检测'}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <button
              type="button"
              className="zoom-btn"
              onClick={onOpenSettings}
              aria-label="配置 Codex 路径"
              title="配置 Codex CLI 与存档路径"
            >
              <FolderCog size={14} />
            </button>
            <button type="button" className="zoom-btn" onClick={onClose} aria-label="关闭顾问">
              <X size={15} />
            </button>
          </div>
        </div>

        <div className="advisor-messages" ref={listRef}>
          {messages.map((msg, idx) => (
            <div key={idx} className={`chat-bubble ${msg.role}`}>
              {msg.content}
            </div>
          ))}
          {sending && (
            <div className="chat-bubble assistant" style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              <Loader2 size={14} className="spin-icon" />
              <span>正在查阅交界地典籍并调用本机 Codex...</span>
            </div>
          )}
        </div>

        <div className="advisor-footer">
          <label
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
              fontSize: 11.5,
              color: 'var(--text-secondary)',
              cursor: 'pointer',
            }}
          >
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              附带上下文：
              <strong style={{ color: 'var(--accent-primary)', fontWeight: 500 }}>
                {currentCharacter ? `${currentCharacter.name} Lv.${currentCharacter.level}` : '静态图鉴'}
                {focusLabel ? ` · ${focusLabel}` : ''}
              </strong>
            </span>
            <input
              type="checkbox"
              checked={includeContext}
              onChange={(e) => setIncludeContext(e.target.checked)}
              style={{ accentColor: 'var(--accent-primary)' }}
            />
          </label>

          <div className="quick-chips">
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                className="quick-chip"
                onClick={() => submitMessage(q)}
                disabled={sending}
              >
                {q}
              </button>
            ))}
          </div>

          <div className="chat-input-row">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  submitMessage();
                }
              }}
              placeholder="询问武器、魔法、失色锻造石或支线流程..."
              rows={2}
            />
            <button
              type="button"
              className="send-btn"
              onClick={() => submitMessage()}
              disabled={sending || !input.trim()}
              aria-label="发送"
            >
              <Send size={15} />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
