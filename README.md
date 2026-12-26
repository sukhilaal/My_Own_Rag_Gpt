# My Own mini LLM

**Explore vector search, compare indexing algorithms, and query your own documents in an interactive workspace.**

[![Live demo](https://img.shields.io/badge/Live_demo-Vercel-000000?style=for-the-badge&logo=vercel)](https://my-own-mini-llm.vercel.app)
![Project status](https://img.shields.io/badge/Status-Deployed-16a34a?style=for-the-badge)
[![LLM evals](https://github.com/sukhilaal/My-Own-mini-LLM/actions/workflows/llm-evals.yml/badge.svg)](https://github.com/sukhilaal/My-Own-mini-LLM/actions/workflows/llm-evals.yml)

<!-- llm-evals:start -->
## LLM evaluation scoreboard

**Provider:** local:hash-v1 · **Cases:** 8 · **Top K:** 3

| Metric | Score |
| --- | ---: |
| Retrieval hit rate @3 | 100.0% |
| Answer keyword coverage | 100.0% |
| Lexical groundedness | 100.0% |

Scores come from the committed 8-question dataset and the app’s default extractive answer provider. Lexical groundedness checks whether answer words occur in retrieved passages. These reproducible baseline metrics are not human ratings or model-agnostic quality scores. Latest run: 2026-12-26T13:50:41.554Z.
<!-- llm-evals:end -->
## Technology stack

![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=000000)
![Node.js](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white)
![C++](https://img.shields.io/badge/C%2B%2B-00599C?style=for-the-badge&logo=cplusplus&logoColor=white)
![Vercel](https://img.shields.io/badge/Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)
![Ollama](https://img.shields.io/badge/Ollama_Optional-555555?style=for-the-badge)

![Three.js](https://img.shields.io/badge/Three.js-222222?style=for-the-badge&logo=threedotjs&logoColor=white)
![Lenis](https://img.shields.io/badge/Lenis-FF812C?style=for-the-badge)

## What you can do

- View an animated vector loading screen with live distance and cosine similarity.
- Explore a black and orange interface with a Three.js vector field and Lenis smooth scrolling.
- Search 20 sample 16-dimensional vectors using HNSW, KD-tree, or brute force.
- Compare cosine, Euclidean, and Manhattan distances and inspect search timings.
- Explore the PCA scatter plot and HNSW layer statistics.
- Insert and remove vectors, add documents, and retrieve relevant chunks.
- Ask questions against your documents and inspect the retrieved passages.
- Save your workspace in your browser and reset it when needed.

## How it works

The deployed application uses a JavaScript implementation of the vector indexes and a Node.js API on Vercel. The browser retains workspace state locally. The API performs document chunking, embedding, retrieval, and answer generation using the supplied workspace.

The default mode uses deterministic 768-dimensional token embeddings and extractive answers. Connect an Ollama service to enable model embeddings and generated answers. The original C++ implementation remains in `main.cpp` for local experimentation.

## Run locally

Install Node.js 20 or newer, then run

```sh
git clone https://github.com/sukhilaal/My-Own-mini-LLM.git
cd My-Own-mini-LLM
npm install
npm test
npm run eval
npm start
```

Open [localhost:3000](http://localhost:3000).

## Connect Ollama

Set the following environment variables in Vercel and redeploy when a reachable Ollama service is available.

| Variable | Purpose |
| --- | --- |
| `OLLAMA_URL` | Base URL of the Ollama service |
| `OLLAMA_EMBED_MODEL` | Embedding model, defaults to `nomic-embed-text` |
| `OLLAMA_GEN_MODEL` | Generation model, defaults to `llama3.2` |

After changing the embedding model, remove and reinsert existing documents. A local Ollama instance can be used by the original C++ server. Vercel functions need a reachable service.

## API and project layout

| Path | Purpose |
| --- | --- |
| `api/index.js` | Vercel function and request handling |
| `lib/engine.js` | Vector indexes, distances, and text chunking |
| `lib/service.js` | Search, document, and status endpoints |
| `lib/ai.js` | Local and Ollama embedding and answer providers |
| `index.html` | Interactive interface |
| `main.cpp` | Original C++ server |
| `tests/` | Automated tests |
| `evals/` | RAG evaluation dataset and latest scores |

Use `POST /api` with a JSON object containing `path`, `method`, `body`, and optionally `state`. Mutations return updated state for subsequent requests. Routes include `/search`, `/benchmark`, `/items`, `/insert`, `/hnsw-info`, `/status`, `/doc/insert`, `/doc/list`, `/doc/search`, and `/doc/ask`. The UI handles state automatically.

## Deployment

```sh
npm run build
vercel deploy --prod
```

The build produces the static interface in `public/`. The API runs as a Vercel function.

## Maintainer

Om Aman Srivastava
