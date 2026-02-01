# ScribeDesk

ローカルで動作する録音・文字起こし・要約アプリ

## 特徴

- 🔒 **完全オフライン** - 全ての処理がローカルで完結
- 🎤 **録音 & ファイルアップロード** - マイク録音またはファイルから文字起こし
- 👥 **話者分離** - pyannote-audioによる高精度な話者識別
- 🧹 **フィラーワード除去** - 「えー」「あのー」等を自動削除
- 🌐 **日英対応** - 日本語と英語の自動認識
- 📝 **AI要約** - Ollama/Qwen2.5による要約・タイトル生成
- 📄 **エクスポート** - PDF/SRT形式で出力

## セットアップ

### 1. 事前準備

```bash
# Homebrew (macOS)
brew install ffmpeg python@3.11

# Ollama
brew install ollama
ollama pull qwen2.5:7b
```

### 2. Hugging Face トークン

Speaker Diarizationに必要です：

1. [pyannote/speaker-diarization-3.1](https://huggingface.co/pyannote/speaker-diarization-3.1) にアクセス
2. 利用規約に同意
3. [Settings > Access Tokens](https://huggingface.co/settings/tokens) でトークン作成
4. 環境変数に設定:

```bash
export HF_TOKEN=your_token_here
```

### 3. インストール

```bash
# npm依存関係
npm install

# Python依存関係
cd python-backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

### 4. 起動

**開発モード:**

```bash
# ターミナル1: Python バックエンド
cd python-backend
source .venv/bin/activate
python main.py

# ターミナル2: Electron アプリ
npm run dev
```

**または一括起動:**

```bash
chmod +x start-dev.sh
./start-dev.sh
```

## 使い方

1. **録音開始** - マイクボタンをクリックして録音
2. **ファイルアップロード** - 音声ファイルをドラッグ&ドロップ
3. **文字起こし編集** - セグメントをダブルクリックして編集
4. **音声シーク** - セグメントをダブルクリックで該当箇所にジャンプ
5. **セグメント削除** - ゴミ箱アイコンで削除（音声もトリムアウト）
6. **エクスポート** - ヘッダーのボタンからPDF/SRTで出力

## 技術スタック

| コンポーネント | 技術 |
|---------------|------|
| フレームワーク | Electron + Next.js (Nextron) |
| UI | Tailwind CSS |
| 状態管理 | Zustand |
| 音声可視化 | WaveSurfer.js |
| 文字起こし | faster-whisper |
| 話者分離 | pyannote-audio |
| 要約 | Ollama + Qwen2.5 |
| PDF生成 | jsPDF |

## ライセンス

MIT
