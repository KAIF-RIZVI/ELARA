import httpx
import logging
from typing import Optional
from app.core.config import get_settings

logger = logging.getLogger(__name__)
settings = get_settings()

class LLMClient:
    def __init__(self):
        self.api_key = settings.OPENAI_API_KEY
        self.model = settings.LLM_MODEL
        self.timeout = settings.LLM_TIMEOUT
        
    async def generate_answer(self, system_prompt: str, user_prompt: str) -> str:
        """
        Sends the context-aware prompt to the LLM to generate a grounded answer.
        """
        if not self.api_key:
            logger.error("OpenAI API key is missing.")
            return "LLM integration is currently unconfigured. Missing API key."
            
        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json"
        }
        
        payload = {
            "model": self.model,
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt}
            ],
            "temperature": 0.0,  # Deterministic, grounded answers
            "max_tokens": 1024
        }
        
        async with httpx.AsyncClient(timeout=self.timeout) as client:
            try:
                response = await client.post(
                    "https://api.openai.com/v1/chat/completions",
                    headers=headers,
                    json=payload
                )
                
                if response.status_code != 200:
                    logger.error(f"LLM API returned {response.status_code}: {response.text}")
                    return "Sorry, I am currently unable to reach the reasoning engine."
                    
                data = response.json()
                return data["choices"][0]["message"]["content"]
                
            except httpx.TimeoutException:
                logger.error("LLM API request timed out.")
                return "The reasoning engine took too long to respond. Please try a simpler query."
            except Exception as e:
                logger.error(f"LLM API call failed: {e}")
                return "An unexpected error occurred while generating the answer."

    async def generate_completion(self, prompt: str, max_tokens: int = 2000, temperature: float = 0.1) -> str:
        """
        Sends a single prompt to the LLM to generate a completion (used for classification).
        """
        if not self.api_key:
            logger.warning("OpenAI API key is missing. Returning mocked classification result.")
            return """
            {
              "is_sufficient_evidence": true,
              "primary_bug_type": "AUTH",
              "secondary_bug_types": ["UI"],
              "classification_confidence": 0.85,
              "ai_tags": ["mocked", "local-dev"],
              "classification_reasoning": "[MOCKED] The platform AI reasoning engine is currently unconfigured. This is a mocked response.",
              "root_cause_hypothesis": "[MOCKED] Please provide an OpenAI API key in the backend .env to enable true intelligence.",
              "classification_evidence": []
            }
            """
            
        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json"
        }
        
        payload = {
            "model": self.model,
            "messages": [
                {"role": "user", "content": prompt}
            ],
            "temperature": temperature,
            "max_tokens": max_tokens
        }
        
        async with httpx.AsyncClient(timeout=self.timeout) as client:
            try:
                response = await client.post(
                    "https://api.openai.com/v1/chat/completions",
                    headers=headers,
                    json=payload
                )
                
                if response.status_code != 200:
                    logger.error(f"LLM API returned {response.status_code}: {response.text}")
                    raise Exception(f"LLM API returned {response.status_code}")
                    
                data = response.json()
                return data["choices"][0]["message"]["content"]
                
            except httpx.TimeoutException:
                logger.error("LLM API request timed out.")
                raise Exception("LLM timeout")
            except Exception as e:
                logger.error(f"LLM API call failed: {e}")
                raise e

llm_client = LLMClient()

def get_llm_client() -> LLMClient:
    return llm_client
