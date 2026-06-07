import React from "react";

function getSummary(entry) {
  if (!entry) return "";
  if (entry.type === "image") return "🖼️ 图片";
  const text = entry.content || "";
  return text.substring(0, 50).replace(/\n/g, " ").trim();
}

export default function FavoritesPanel({ favorites, selectedId, onSelect, onRemove, onPaste }) {
  return (
    <div className="favorites-panel">
      <div className="favorites-header">
        <h3>⭐ 收藏夹</h3>
        <span className="favorites-count">{favorites.length} 项</span>
      </div>
      <div className="favorites-list">
        {favorites.length === 0 ? (
          <div className="empty-state-small">
            <p>暂无收藏</p>
            <span>在详情页点击 ☆ 即可收藏</span>
          </div>
        ) : (
          favorites.map((entry) => (
            <div
              key={entry.id}
              className={`favorite-item ${selectedId === entry.id ? "selected" : ""}`}
              onClick={() => onSelect(entry.id)}
            >
              <div className="favorite-item-icon">
                {entry.type === "image" ? "🖼️" : "📝"}
              </div>
              <div className="favorite-item-summary">
                {getSummary(entry) || "空内容"}
              </div>
              <div className="favorite-item-actions">
                <button
                  className="item-action-btn paste"
                  title="粘贴"
                  onClick={(e) => { e.stopPropagation(); onPaste(entry.id); }}
                >
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="9" y="9" width="13" height="13" rx="2" />
                    <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" />
                  </svg>
                </button>
                <button
                  className="item-action-btn delete"
                  title="取消收藏"
                  onClick={(e) => { e.stopPropagation(); onRemove(entry); }}
                >
                  ×
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
