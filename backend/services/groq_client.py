from groq import Groq
import logging
from backend.config import GROQ_API_KEY

logger = logging.getLogger(__name__)

# Initialize the Groq client gracefully. It won't crash if the key is missing, 
# but API calls will fail later.
client = None
if GROQ_API_KEY and GROQ_API_KEY != 'your_api_key_here':
    try:
        client = Groq(api_key=GROQ_API_KEY)
    except Exception as e:
        logger.error(f"Failed to initialize Groq client: {e}")

def generate(prompt: str, temperature: float = 0.7) -> str:
    """
    Generate a response from the Groq LLM.
    Returns None if the client is not initialized or the request fails.
    """
    if not client:
        logger.warning("Groq client not initialized (missing or invalid GROQ_API_KEY).")
        return None
        
    try:
        response = client.chat.completions.create(
            model="llama3-8b-8192",
            messages=[{"role": "user", "content": prompt}],
            temperature=temperature,
            max_tokens=150
        )
        return response.choices[0].message.content.strip()
    except Exception as e:
        logger.error(f"Groq API error: {e}")
        return None
