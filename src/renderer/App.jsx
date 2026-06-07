import React, { useState, useEffect, useCallback, useRef } from "react";
import SearchBar from "./components/SearchBar";
import HistoryList from "./components/HistoryList";
import DetailPanel from "./components/DetailPanel";
import FavoritesPanel from "./components/FavoritesPanel";
import "./styles/global.css";

export default function App() {
  const [history, setHistory] = useState([]);
  const [favorites, setFavorites] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState("all");

  useEffect(() => {
    window.clipboardAPI.getHistory().then(setHistory);
    window.clipboardAPI.getFavorites().then(setFavorites);

    const unsubUpdate = window.clipboardAPI.onClipboardUpdate((entry) => {
      setHistory(prev => [entry, ...prev]);
    });
    const unsubClear = window.clipboardAPI.onHistoryCleared(() => {
      setHistory([]);
      setFavorites([]);
    });

    return () => { unsubUpdate(); unsubClear(); };
  }, []);

  const displayedHistory = useCallback(() => {
    if (activeTab === "favorites") return history.filter(h => h.favorited);
    return history;
  }, [history, activeTab]);

  const selectedEntry = history.find(h => h.id === selectedId)
    || favorites.find(f => f.id === selectedId);

  const handleSelect = (id) => setSelectedId(id);

  const handleDelete = async (id) => {
    const updated = await window.clipboardAPI.deleteEntry(id);
    setHistory(updated);
    if (selectedId === id) setSelectedId(null);
    setFavorites(prev => prev.filter(f => f.id !== id));
  };

  const handleToggleFavorite = async (entry) => {
    if (entry.favorited) {
      const updated = await window.clipboardAPI.removeFavorite(entry.id);
      setFavorites(updated);
    } else {
      const updated = await window.clipboardAPI.addFavorite(entry);
      setFavorites(updated);
    }
    setHistory(prev => prev.map(h =>
      h.id === entry.id ? { ...h, favorited: !entry.favorited } : h
    ));
  };

  const handlePaste = async (id) => {
    await window.clipboardAPI.pasteEntry(id);
  };

  const handleSearch = async (query) => {
    setSearchQuery(query);
    if (query.trim()) {
      const results = await window.clipboardAPI.searchHistory(query);
      setHistory(results);
    } else {
      window.clipboardAPI.getHistory().then(setHistory);
    }
  };

  const handleClearAll = async () => {
    await window.clipboardAPI.clearHistory();
    setHistory([]);
    setFavorites([]);
    setSelectedId(null);
  };

  return (
    <div className="app-container">
      <div className="app-sidebar">
        <SearchBar value={searchQuery} onChange={handleSearch} />
        <div className="tab-buttons">
          <button
            className={`tab-btn ${activeTab === "all" ? "active" : ""}`}
            onClick={() => { setActiveTab("all"); window.clipboardAPI.getHistory().then(setHistory); }}
          >
            全部
          </button>
          <button
            className={`tab-btn ${activeTab === "favorites" ? "active" : ""}`}
            onClick={() => setActiveTab("favorites")}
          >
            ⭐ 收藏
          </button>
        </div>
        <HistoryList
          entries={displayedHistory()}
          selectedId={selectedId}
          onSelect={handleSelect}
          onDelete={handleDelete}
          onPaste={handlePaste}
        />
      </div>
      <div className="app-main">
        <DetailPanel
          entry={selectedEntry}
          onToggleFavorite={handleToggleFavorite}
          onPaste={handlePaste}
          onDelete={handleDelete}
        />
      </div>
      <div className="app-favorites">
        <FavoritesPanel
          favorites={favorites}
          selectedId={selectedId}
          onSelect={handleSelect}
          onRemove={handleToggleFavorite}
          onPaste={handlePaste}
        />
      </div>
    </div>
  );
}
