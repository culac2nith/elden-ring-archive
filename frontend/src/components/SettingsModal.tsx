import { useEffect, useState } from 'react';
import { CheckCircle2, FolderCog, RotateCcw, Terminal, X } from 'lucide-react';
import type { LocalConfigData } from '@shared/contract';
import { fetchLocalConfig, updateLocalConfig } from '../api';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  onSaved: (cfg: LocalConfigData) => void;
}

export function SettingsModal({ open, onClose, onSaved }: SettingsModalProps) {
  const [savePath, setSavePath] = useState('');
  const [codexPath, setCodexPath] = useState('');
  const [status, setStatus] = useState<LocalConfigData | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    fetchLocalConfig().then((res) => {
      if (res.ok) {
        setStatus(res.data);
        setSavePath(res.data.savePath ?? '');
        setCodexPath(res.data.codexPath ?? '');
      } else {
        setError(res.error.message);
      }
    });
  }, [open]);

  if (!open) return null;

  const submit = async (nextSave: string | null, nextCodex: string | null) => {
    setSaving(true);
    setError(null);
    const res = await updateLocalConfig({ savePath: nextSave, codexPath: nextCodex });
    setSaving(false);
    if (res.ok) {
      setStatus(res.data);
      setSavePath(res.data.savePath ?? '');
      setCodexPath(res.data.codexPath ?? '');
      onSaved(res.data);
      onClose();
    } else {
      setError(res.error.message);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label="本地路径配置">
      <div className="glass-card settings-modal" onClick={(e) => e.stopPropagation()}>
        <div className="settings-head">
          <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
            <FolderCog size={16} style={{ color: 'var(--accent-primary)' }} />
            <span style={{ fontFamily: 'var(--font-serif)', fontSize: 16, letterSpacing: '0.06em' }}>
              本地路径配置
            </span>
          </div>
          <button type="button" className="zoom-btn" onClick={onClose} aria-label="关闭">
            <X size={15} />
          </button>
        </div>

        <div className="settings-body">
          <label className="settings-field">
            <div className="settings-label-row">
              <span>法环存档路径（.co2 / .sl2）</span>
              <span className="settings-hint">留空自动扫描本机</span>
            </div>
            <input
              type="text"
              value={savePath}
              onChange={(e) => setSavePath(e.target.value)}
              placeholder="例如：C:\Users\你的用户名\AppData\Roaming\EldenRing\...\ER0000.co2"
            />
            {status?.resolvedSavePath && (
              <div className="settings-resolved">当前生效：{status.resolvedSavePath}</div>
            )}
          </label>

          <label className="settings-field">
            <div className="settings-label-row">
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <Terminal size={13} />
                Codex CLI 路径（codex.exe）
              </span>
              <span
                className="settings-hint"
                style={{ color: status?.codexAvailable ? 'var(--jade-text)' : 'var(--text-muted)' }}
              >
                {status?.codexAvailable ? (
                  <>
                    <CheckCircle2 size={12} style={{ verticalAlign: '-2px', marginRight: 4 }} />
                    {status.codexVersion || '已连接'}
                  </>
                ) : (
                  '留空自动读取 ~/.codex/config.toml 或 PATH'
                )}
              </span>
            </div>
            <input
              type="text"
              value={codexPath}
              onChange={(e) => setCodexPath(e.target.value)}
              placeholder="例如：C:\...\codex.exe（留空自动探测）"
            />
          </label>

          {error && <div className="settings-error">{error}</div>}
        </div>

        <div className="settings-foot">
          <button
            type="button"
            className="ctrl-btn"
            disabled={saving}
            onClick={() => submit(null, null)}
          >
            <RotateCcw size={13} />
            <span>恢复自动探测</span>
          </button>

          <button
            type="button"
            className="locate-btn"
            style={{ padding: '8px 16px' }}
            disabled={saving}
            onClick={() => submit(savePath.trim() || null, codexPath.trim() || null)}
          >
            <span>{saving ? '保存中...' : '保存并应用'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
