/* ==============================================
   AI News Finder - Configuration
   ============================================== */

const CONFIG = {
    backendUrl: "localhost",

    maxTopicsAllowed: 6, // Maximum topics user can select

    topics: [
        "Trending", "World", "India", "USA", "Europe", "Asia",
        "Middle East", "Africa", "Business", "Finance", "Economy",
        "Stock Market", "Crypto", "Technology", "AI & ML", "Startups",
        "Gaming", "Web3", "Sports", "Cricket", "Football", "Basketball",
        "Science", "Space", "Environment", "Health", "Medicine",
        "Politics", "Climate", "Education", "Cybersecurity", "Automotive",
        "Electric Vehicles", "Entertainment", "Movies", "Music", "Celebrity",
        "Food & Dining", "Travel", "Lifestyle", "Fashion", "Real Estate"
    ],

    languages: [
        { code: "en", name: "English" },
        { code: "hi", name: "Hindi" }
    ],

    funnyLines: [
        "Waking up lazy servers…",
        "Shaking the wires…",
        "Feeding electrons…",
        "Convincing the backend to get out of bed…",
        "Bribing the cloud hamsters…",
        "Flipping the bits…",
        "Pinging the matrix…",
        "Trying more caffeine…",
        "Charging the quantum flux capacitors…",
        "Polishing the server circuits…",
        "Synchronizing neural processors…",
        "Calibrating AI intuition…",
        "Herding digital cats…",
        "Updating virtual hamster wheels…"
    ],

    formatPreviews: {
        "default_json": `{
  "title": "Article Title",
  "datetime": "2025-11-17T12:00:00",
  "summary": "Key points...",
  "link": "https://...",
  "hashtags": ["news", "tech"]
}`,
        "twitter_thread": `🧵 THREAD: Topic Name

1/ Article Title
📰 Summary in tweet format
🔗 Link
#hashtag1 #hashtag2`,
        "minimal_headlines": `• Article Title - Source (Date)
  Link: https://...`,
        "tech_journalist": `## Article Title
**Source** | *Date*

Professional summary with analysis...

Read more: Link`,
        "bullet_digest": `📌 **Category**

✓ **Title** (Source, Date)
  → Key point 1
  → Key point 2
  🔗 Link`
    },

    videoTutorials: [
        {
            title: "How to Get Gemini API Key (Eng)",
            url: "https://www.youtube.com/embed/6BRyynZkvf0?si=7kenMYXU8BYBjCAU"
        },
        {
            title: "Quick Start Guide (Hin)",
            url: "https://www.youtube.com/embed/9-Pbgl4B9Uw?si=HDCVP5Ybe17PERiQ"
        }
    ],

    defaultSettings: {
        limit: 6,
        sortBy: "Freshness",
        timeRange: "Anytime",
        outputFormat: "default_json",
        language: "en"
    }
};
