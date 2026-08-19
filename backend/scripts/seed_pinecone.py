import os
import sys
from pathlib import Path

# Add project root to sys.path to allow importing backend module
sys.path.append(str(Path(__file__).resolve().parents[2]))

try:
    from pinecone import Pinecone
    from sentence_transformers import SentenceTransformer
except ImportError:
    print("Dependencies not found! Please run: pip install pinecone-client sentence-transformers")
    sys.exit(1)

from backend.config import *
from backend.agent.pinecone_store import PINECONE_KNOWLEDGE_BASE

def seed_database():
    api_key = os.environ.get("PINECONE_API_KEY")
    if not api_key:
        print("ERROR: PINECONE_API_KEY environment variable is not set.")
        print("Please set it in your .env file or terminal and run this script again.")
        sys.exit(1)
        
    print("Initializing embedding model (this may download the model on first run)...")
    model = SentenceTransformer('all-MiniLM-L6-v2')
    
    print("Connecting to Pinecone...")
    pc = Pinecone(api_key=api_key)
    index_name = os.environ.get("PINECONE_INDEX_NAME", "invenza-kb")
    
    if index_name not in pc.list_indexes().names():
        print(f"Creating index '{index_name}'...")
        from pinecone import ServerlessSpec
        import time
        pc.create_index(
            name=index_name,
            dimension=384,
            metric='cosine',
            spec=ServerlessSpec(cloud='aws', region='us-east-1')
        )
        # Wait for index to be ready
        while not pc.describe_index(index_name).status['ready']:
            time.sleep(1)
            
    index = pc.Index(index_name)
    vectors_to_upsert = []
    
    print(f"Embedding {len(PINECONE_KNOWLEDGE_BASE)} documents...")
    for doc in PINECONE_KNOWLEDGE_BASE:
        text_to_embed = f"{doc['title']} {doc['content']}"
        embedding = model.encode(text_to_embed).tolist()
        
        vectors_to_upsert.append({
            "id": doc["id"],
            "values": embedding,
            "metadata": {
                "title": doc["title"],
                "content": doc["content"],
                "category": doc["category"],
                **doc["metadata"]
            }
        })
        
    print("Upserting to Pinecone...")
    index.upsert(vectors=vectors_to_upsert)
    print("Successfully loaded data into Pinecone!")

if __name__ == "__main__":
    seed_database()
