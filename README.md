# Vendel Bakes — AI Assistant

An AI-powered assistant for **Vendel Bakes**, an artisanal confectionery brand — built in [Google AI Studio](https://ai.studio) as my first project for the [Girls Who Yap Fellowship](https://doradao.xyz/).

🔗 **Live app:** [vendel-bakes-assistant.ai.studio](https://vendel-bakes-assistant.ai.studio/)

## About

Vendel Bakes is a concept bakery brand, and this assistant is designed to represent it online — helping visitors explore the menu, answer questions about the bakes, and get a feel for the brand's voice and personality through conversation.

This project was built to practice turning a prompt into a real, deployable product: defining a brand persona, shaping how the assistant talks to customers, and iterating quickly rather than over-planning the first draft.

## Features

- Conversational AI assistant themed around the Vendel Bakes brand, handling real-time order conversations
- Structured order extraction — the assistant parses chat conversations into structured order data
- Order tickets, receipt modals, and an admin portal for managing incoming orders
- Automatic pickup scheduling via Google Calendar
- Emailed order receipts via Gmail
- Auto-generated kitchen prep lists via Google Tasks
- Order export to a master spreadsheet via Google Sheets
- Google sign-in for admin access

## Tech Stack

Built as a modern full-stack TypeScript application.

**Languages**
- **TypeScript** — 100% of the codebase, both frontend components and backend server routes
- **HTML5 & CSS3** — document structure, styled with Tailwind CSS
- **JSON** — metadata, Firebase blueprint declarations (`firebase-blueprint.json`), and structured AI order-extraction payloads

**Frontend**
- **React 18** — component-based UI powering the chat, order tickets, modals, and admin portal
- **Vite** — frontend build tool and dev server
- **Tailwind CSS (v4)** — utility-first styling, custom typography, warm neutral editorial theme
- **Lucide React** — icon set used across navigation, receipt modal actions, and status badges

**Backend & Cloud**
- **Node.js + Express** (`server.ts`) — backend server running on Cloud Run, proxying AI and OAuth API calls securely
- **Firebase Web SDK** — Firestore for persistent cloud order storage, Firebase Authentication for admin Google sign-in
- **Google Gemini API** (`@google/genai`, Gemini 3.6 Flash) — real-time conversational order processing and structured JSON order extraction
- **Google Workspace REST APIs**:
  - Google Calendar API — automatic pickup scheduling & reminders
  - Gmail API — formatted order receipt emails
  - Google Tasks API — automated kitchen baking prep lists
  - Google Sheets API — exporting orders to master spreadsheets

## Getting Started

```bash
# clone the repo
git clone https://github.com/<your-username>/vendel-bakes-assistant.git
cd vendel-bakes-assistant

# install dependencies
npm install

# run locally
npm run dev
```

> Add any required environment variables (Gemini API key, Firebase config, Google Workspace OAuth credentials) to a `.env` file before running.

## About the Fellowship

This project was built during the first session of the **Girls Who Yap Fellowship** (GWY x DoraDAO) — a women-first, community-led program pairing hands-on AI building with public storytelling.

## License

![LICENSE](https://github.com/70174381-web/Bakery-Ordering-Chatbot-Assisstant-/blob/main/LICENSE)
