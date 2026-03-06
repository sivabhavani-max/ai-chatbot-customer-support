# AI Customer Support Chatbot

An AI-powered customer support chatbot built with Next.js. Supports both **OpenAI** and **Google Gemini** as AI providers. Features document upload with RAG-based Q&A, real-time web search (Gemini), and streaming responses.

![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-5-blue?logo=typescript)
![OpenAI](https://img.shields.io/badge/OpenAI-GPT--4o--mini-412991?logo=openai)
![Gemini](https://img.shields.io/badge/Gemini_2.0-Flash-4285F4?logo=google)
![License](https://img.shields.io/badge/License-MIT-green)

## Screenshots

### Welcome Screen
| Light Mode | Dark Mode |
|:---:|:---:|
| ![Welcome Light](public/screenshots/welcome-light.png) | ![Welcome Dark](public/screenshots/welcome-dark.png) |

### Chat Conversation
| Light Mode | Dark Mode |
|:---:|:---:|
| ![Chat Light](public/screenshots/chat-light.png) | ![Chat Dark](public/screenshots/chat-dark.png) |

### Mobile View
<p align="center">
  <img src="public/screenshots/mobile-dark.png" alt="Mobile Dark" width="300" />
</p>

## Features

- **Dual AI Provider** - Choose between OpenAI (GPT-4o-mini) or Google Gemini (2.0 Flash). Auto-detects based on environment variables
- **AI Chat** - Conversational customer support with streaming responses
- **Document Upload & Q&A** - Upload PDF, DOCX, CSV, TXT, and images. Ask questions about your documents using RAG (Retrieval Augmented Generation)
- **Web Search** - Toggle real-time web search powered by Google Search grounding (Gemini only)
- **Image Analysis** - Upload images and ask questions about them using multimodal vision
- **Dark Mode** - Toggle between light and dark themes
- **Responsive Design** - Works on desktop and mobile with a collapsible sidebar
- **Markdown Rendering** - AI responses rendered with full markdown support (code blocks, tables, lists)

## Tech Stack

| Technology | Purpose |
|---|---|
| [Next.js 16](https://nextjs.org/) | Full-stack React framework (App Router) |
| [TypeScript](https://www.typescriptlang.org/) | Type safety |
| [Tailwind CSS v4](https://tailwindcss.com/) | Utility-first styling |
| [shadcn/ui](https://ui.shadcn.com/) | UI component library |
| [Google Gemini](https://ai.google.dev/) | AI chat, embeddings, and vision |
| [Lucide React](https://lucide.dev/) | Icons |

## Architecture

```
User Query --> RAG Pipeline --> Gemini API --> Streaming Response
                  |
    Document Upload --> Parse --> Chunk --> Embed --> Vector Store
                                                        |
                            Query Embed --> Cosine Similarity --> Top-K Context
```

**RAG Pipeline**: Documents are parsed (pdf-parse, mammoth, papaparse), split into overlapping chunks (1000 chars, 200 overlap), embedded using `text-embedding-004`, and stored in an in-memory vector store. At query time, relevant chunks are retrieved via cosine similarity and injected into the Gemini prompt.

**Web Search**: Uses Gemini's built-in Google Search grounding. When enabled, the model can autonomously search the web and cite sources.

**Streaming**: Server-Sent Events (SSE) deliver tokens in real-time from the Gemini API to the browser.

## Getting Started

### Prerequisites

- Node.js 18+
- **One** of the following API keys:
  - OpenAI API key ([get one here](https://platform.openai.com/api-keys)) — uses GPT-4o-mini + text-embedding-3-small
  - Google Gemini API key ([get one free](https://aistudio.google.com/apikey)) — uses Gemini 2.0 Flash + text-embedding-004

### Installation

```bash
# Clone the repository
git clone https://github.com/sivabhavani-max/ai-chatbot-customer-support.git
cd ai-chatbot-customer-support

# Install dependencies
npm install

# Set up environment variables
cp .env.example .env.local
# Edit .env.local and add your OPENAI_API_KEY or GEMINI_API_KEY (or both)

# Start development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Build for Production

```bash
npm run build
npm start
```

## API Reference

### `POST /api/chat`

Streaming chat endpoint.

**Request Body:**
```json
{
  "messages": [
    { "role": "user", "content": "How can I return a product?" }
  ],
  "enableWebSearch": false
}
```

**Response:** Server-Sent Events stream
```
data: {"text":"You can return..."}
data: {"sources":[{"uri":"https://...","title":"..."}]}
data: [DONE]
```

### `POST /api/upload`

Document upload endpoint.

**Request:** `multipart/form-data` with `file` field

**Supported types:** PDF, DOCX, CSV, TXT, PNG, JPG, WebP, GIF (max 10MB)

**Response:**
```json
{
  "success": true,
  "document": {
    "id": "uuid",
    "name": "document.pdf",
    "type": "pdf",
    "size": 12345,
    "chunkCount": 8
  }
}
```

### `DELETE /api/documents`

Remove a document from the vector store.

**Request Body:**
```json
{ "documentId": "uuid" }
```

## Project Structure

```
src/
├── app/
│   ├── api/
│   │   ├── chat/route.ts        # Streaming SSE chat endpoint
│   │   ├── upload/route.ts      # Document upload + processing
│   │   ├── documents/route.ts   # Document deletion
│   │   └── provider/route.ts    # AI provider detection
│   ├── layout.tsx               # Root layout
│   ├── page.tsx                 # Main page
│   └── globals.css              # Tailwind + custom styles
├── components/
│   ├── chat/                    # Chat UI components
│   ├── sidebar/                 # Sidebar + document list
│   ├── upload/                  # File upload zone
│   └── ui/                      # shadcn/ui primitives
├── hooks/
│   ├── use-chat.ts              # Chat state + SSE streaming
│   └── use-documents.ts         # Document upload state
├── lib/
│   ├── ai-provider.ts           # Unified AI provider (OpenAI / Gemini)
│   ├── document-processor.ts    # Parse PDF/DOCX/CSV/TXT
│   ├── vector-store.ts          # In-memory embeddings + search
│   ├── image-store.ts           # Image storage for multimodal
│   └── utils.ts                 # Utilities
└── types/
    └── index.ts                 # TypeScript interfaces
```

## Deployment

### Vercel (Recommended)

1. Push to GitHub
2. Import project on [Vercel](https://vercel.com)
3. Add `OPENAI_API_KEY` or `GEMINI_API_KEY` (or both) to environment variables
4. Deploy

## Limitations

- The vector store is in-memory and resets on server restart. For production, use a persistent vector database (Pinecone, pgvector, etc.)
- Large documents with many chunks may hit Gemini API rate limits

## License

MIT
