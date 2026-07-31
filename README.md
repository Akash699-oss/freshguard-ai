🥕 FreshGuard AI
AI-powered web app that scans groceries, detects freshness, predicts spoilage, and generates recipes to reduce household food waste.
Built for [Google Developer Group] under the theme "AI for Everyday Life."

📖 About
Every household throws away food regularly — not because people are careless, but because there's no simple way to track what's in the kitchen and how fast it's spoiling. FreshGuard AI removes that friction: scan groceries with your webcam, and AI takes care of the rest — freshness detection, spoilage prediction, and recipe suggestions to use ingredients before they go bad.


✨ Features
📷 Webcam / photo scan — identify food items instantly, no manual typing

🟢🟡🔴 Freshness detection — computer vision model scores freshness (fresh / near-expiry / spoiled)
⏳ Spoilage prediction — estimates days left based on food type and shelf-life data
🔔 Smart alerts — notified before food goes bad
🍳 AI recipe generator — Claude-powered recipes built from your soon-to-expire ingredients
📊 Impact dashboard — track money saved and waste reduced

🛠️ Tech Stack

Layer
Technology
Frontend
Next.js, TypeScript, Tailwind CSS
Backend
FastAPI (Python)
Database
PostgreSQL
AI/ML
Computer vision (food + freshness classification), Claude API (recipe generation)

Deployment

Vercel (frontend), Render/Railway (backend)
🏗️ Architecture
Code
🚀 Getting Started
Prerequisites
Node.js 18+
Python 3.10+
PostgreSQL
Frontend Setup
Bash
Backend Setup
Bash
Environment Variables
Create a .env file in /backend:
Code
