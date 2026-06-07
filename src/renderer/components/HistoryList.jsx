import React from "react";

function getSummary(entry) {
  if (!entry) return "";
  if (entry.type === "image") return "🖼️ 图片";
  const text = entry.content || "";
  return text.substring(0, 80).replace(/\n/g, " ").trim() || "空内容";
}

function formatTime(isoString) {
  if (!isoString) return "";
  const d = new Date(isoString);
  const now = new Date();
  const diff = now - d;
  if (diff < 60000) return "刚刚";
  if (diff < 3600000) return `${Math.floor(diff / 60000)} 分钟前`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)} 小时前`;
  return d.toLocaleDateString("zh-CN", {
    month: "short", day: "numeric",
    hour: "2-digit", minute: "2-digit"
  });
}

export default function HistoryList({ entries, selectedId, onSelect, onDelete, onPaste }) {
  return (
    <div className="history-list">
      {entries.length === 0 ? (
        <div className="empty-state">
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" opacity="0.3">
            <rect x="9" y="9" width="13" height="13" rx="2" />
            <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" />
          </svg>
          <p>暂无记录</p>
          <span>复制任何内容即可自动保存</span>
        </div>
      ) : (
        entries.map((entry) => (
          <div
            key={entry.id}
            className={`history-item ${selectedId === entry.id ? "selected" : ""}`}
            onClick={() => onSelect(entry.id)}
          >
            <div className="history-item-icon">
              {entry.type === "image" ? "🖼️" : "📝"}
            </div>
            <div className="history-item-content">
              <div className="history-item-summary">
                {getSummary(entry)}
              </div>
              <div className="history-item-time">
                {formatTime(entry.createdAt)}
                {entry.favorited && " · ⭐"}
              </div>
            </div>
            <div className="history-item-actions">
              <button
                className="item-action-btn paste"
                title="粘贴"
                onClick={(e) => { e.stopPropagation(); onPaste(entry.id); }}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="9" y="9" width="13" height="13" rx="2" />
                  <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" />
                </svg>
              </button>
              <button
                className="item-action-btn delete"
                title="删除"
                onClick={(e) => { e.stopPropagation(); onDelete(entry.id); }}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polyline points="3 6 5 6 21 6" />
                  <path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6" />
                  <path d="M10 11v6" /><path d="M14 11v6" />
                  <path d="M9 6V4a1 1 0 011-1h4a1 1 0 011 1v2" />
                </svg>
              </button>
            </div>
          </div>
        ))
      )}
    </div>
  );
}
