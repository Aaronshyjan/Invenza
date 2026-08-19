# Invenza

**Invenza** is an advanced AI-powered inventory management and decision support platform. It integrates state-of-the-art predictive analytics, deterministic optimization, and natural language AI agents to streamline retail supply chain operations, forecast demand, and mitigate stockout risks.

## 🚀 Features

- **Demand Forecasting Workbench**: Time-series forecasting using multiple models including LightGBM Ensemble Regressor, Holt-Winters Triple Smoothing, ARIMA, EMA, and Historical Seasonal Naive.
- **Inventory Risk Matrix**: Real-time stockout risk assessment prioritizing products into CRITICAL, HIGH, MEDIUM, and NORMAL risk tiers based on current inventory, lead times, and demand volatility.
- **AI Agent Console (LangGraph)**: A dynamic conversational interface powered by Groq and LangGraph. Ask natural language questions (e.g., "Analyze inventory risk for Toys P0017 at S001") and the agent will dynamically query the database, run forecasts, perform optimization, and provide actionable recommendations.
- **Replenishment Hub**: A Human-in-the-Loop authorization queue. Review agent-recommended purchase orders (generated via OR-Tools optimization engine), adjust quantities, and securely approve or reject them.
- **RAG & Context Retrieval**: Uses Pinecone vector databases for semantic similarity searches on historical retail contexts and metadata.

## 🛠️ Tech Stack

### Frontend
- **React 18** (Vite)
- **TypeScript**
- **Tailwind CSS** (for high-density, modern UI design)
- **Lucide React** (for iconography)

### Backend
- **Python Flask** (RESTful API)
- **LangGraph & LangChain** (AI Orchestration)
- **Groq** (LLM inference for fast, dynamic agent responses)
- **Google OR-Tools** (Constrained optimization for replenishment quantities)
- **Pandas & NumPy** (Data processing and statistical modeling)
- **SQLAlchemy** (PostgreSQL/SQLite database ORM)
- **Pinecone** (Vector database)

## 📦 Getting Started

### Prerequisites
- Node.js (v18+)
- Python (3.10+)
- PostgreSQL (Optional, defaults to SQLite if not configured)
- [Groq API Key](https://console.groq.com/)
- [Pinecone API Key](https://www.pinecone.io/)

### Installation

1. **Clone the repository:**
   ```bash
   git clone https://github.com/Aaronshyjan/Invenza.git
   cd Invenza
   ```

2. **Install Frontend Dependencies:**
   ```bash
   npm install
   ```

3. **Install Backend Dependencies:**
   ```bash
   cd backend
   pip install -r requirements.txt
   cd ..
   ```

4. **Environment Variables:**
   Create a `.env` file in the root directory and add your credentials:
   ```env
   GROQ_API_KEY=your_groq_api_key
   PINECONE_API_KEY=your_pinecone_api_key
   DATABASE_URL=sqlite:///invenza.db
   ```

### Running the Application

**Start the Development Servers:**
You can run both the frontend and backend simultaneously using:
```bash
npm run dev
# OR
npm run dev:backend # to run just the backend
```

- **Frontend:** http://localhost:5173 (or your configured Vite port)
- **Backend:** http://localhost:5000

## 🧠 AI Agent Capabilities
The integrated LangGraph agent is capable of autonomous reasoning. When given a prompt, it:
1. Parses the intent and identifies product/store IDs.
2. Retrieves contextual data using Pinecone RAG.
3. Queries live PostgreSQL databases for current inventory levels.
4. Generates a 14-day demand forecast.
5. Computes the statistical stockout risk.
6. Runs OR-Tools to calculate the mathematically optimal reorder quantity.
7. Stages the recommendation in the Replenishment Hub for human manager sign-off.

---
*Built for the future of intelligent supply chains.*
