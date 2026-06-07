import React from "react";

function formatTime(isoString) {
  if (!isoString) return "";
  const d = new Date(isoString);
  return d.toLocaleString("zh-CN", {
    year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit"
  });
}

export default function DetailPanel({ entry, onToggleFavorite, onPaste, onDelete }) {
  if (!entry) {
    return (
      <div className="detail-panel">
        <div className="empty-state">
          <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" opacity="0.2">
            <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
            <polyline points="14 2 14 8 20 8" />
            <line x1="16" y1="13" x2="8" y2="13" />
            <line x1="16" y1="17" x2="8" y2="17" />
            <polyline points="10 9 9 9 8 9" />
          </svg>
          <p>选择一条记录查看详情</p>
        </div>
      </div>
    );
  }

  return (
    <div className="detail-panel">
      <div className="detail-header">
        <span className="detail-type-badge">
          {entry.type === "image" ? "🖼️ 图片" : "📝 文本"}
        </span>
        <span className="detail-time">{formatTime(entry.createdAt)}</span>
        <div className="detail-header-actions">
          <button
            className={`detail-action-btn ${entry.favorited ? "favorited" : ""}`}
            onClick={() => onToggleFavorite(entry)}
            title={entry.favorited ? "取消收藏" : "加入收藏"}
          >
            {entry.favorited ? "⭐" : "☆"}
          </button>
          <button className="detail-action-btn" onClick={() => onPaste(entry.id)} title="粘贴">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="9" y="9" width="13" height="13" rx="2" />
              <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" />
            </svg>
          </button>
          <button className="detail-action-btn danger" onClick={() => onDelete(entry.id)} title="删除">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="3 6 5 6 21 6" />
              <path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6" />
              <path d="M10 11v6" /><path d="M14 11v6" />
            </svg>
          </button>
        </div>
      </div>
      <div className="detail-content">
        {entry.type === "image" ? (
          <img
            src={`data:image/png;base64,${entry.content}`}
            alt="剪贴板图片"
            className="detail-image"
          />
        ) : (
          <pre className="detail-text">{entry.content}</pre>
        )}
      </div>
    </div>
  );
}
