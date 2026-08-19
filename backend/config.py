import os
from pathlib import Path
from dotenv import load_dotenv
BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / '.env')
CSV_PATH = Path(os.getenv('SALES_DATA_PATH', BASE_DIR / 'sales_data.csv'))
DATABASE_URL = os.environ.get("DATABASE_URL", "sqlite:///invenza.db")
PINECONE_API_KEY = os.environ.get("PINECONE_API_KEY", "")
GROQ_API_KEY = os.environ.get("GROQ_API_KEY", "")
if not DATABASE_URL:
    DATABASE_URL = 'sqlite:///' + str(BASE_DIR / 'demand_forecasting.db')
elif DATABASE_URL.startswith('postgresql') and 'connect_timeout' not in DATABASE_URL:
    DATABASE_URL += '&connect_timeout=5' if '?' in DATABASE_URL else '?connect_timeout=5'