# AI News Finder Agent

A full-stack web app to quickly research and curate news stories by topic—no more sorting through clutter or missing what’s important. Powered by the Gemini API and tailored for efficiency, this project lets you find precisely the news you need.

## Features

- **Rapid, focused news search**: Instantly filter news by topic and timeframe.
- **Multi-format results**: Choose from JSON, Twitter thread style, tech journalism, bullet digest, minimalist headlines, or custom templates.
- **Bilingual**: Supports both English and Hindi news.
- **Clean, distraction-free interface**: No irrelevant stories, just what’s relevant to you.
- **Resilient error handling**: Friendly, actionable error and validation messages.
- **API key security**: Local validation, no server-side key storage.
- **Custom output**: Build your own result templates.
- **Prompt safety**: Prevents prompt injection/jailbreak attempts.

## Use Case

Built for fast news research so you can easily zero in on stories by topic, date, language, or source—without wading through irrelevant or overwhelming news feeds. Ideal for students, journalists, researchers, or anyone needing targeted news digests.

## Getting Started

1. **Clone the repo**
    ```bash
    git clone https://github.com/Dasoam/AI-News-Finder-Agent.git
    ```
2. **Backend setup** (`/backend`)
    ```bash
    cd backend
    pip install -r requirements.txt
    cd .. 
    uvicorn backend.main:app --reload
    ```
3. **Frontend setup** (`/frontend`)
    - Open `index.html` in your browser, or use a static file server.

## Roadmap

- **Planned**:  
  - Automated cron jobs: Receive news digests by email or notification for your subscribed topics.
  - User accounts and saved preferences.
  - Improved mobile experience.
  - More language options.

_Feature development depends on project usage and feedback—if you use and like this project, star or contribute!_

## Feedback & Contributing

- Open issues for bugs, enhancements, or suggestions.


## License

MIT License — see LICENSE for details.

***

**Enjoy fast, focused news research with AI News Finder. Your feedback shapes the next version!**