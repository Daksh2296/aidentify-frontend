import requests
import json
import os
from dotenv import load_dotenv


load_dotenv()

GROQ_API_KEY = os.getenv("GROQ_API_KEY")
print("KEY LOADED:", GROQ_API_KEY)  # add after load_dotenv()
URL = "https://api.groq.com/openai/v1/chat/completions"

headers = {
    "Authorization": f"Bearer {GROQ_API_KEY}",
    "Content-Type": "application/json"
}

def detect_ai_text(text):
    prompt = f"""
You are an AI detection system.
Analyze the following text carefully.
Determine whether the text is:
- AI generated
OR
- Human written

Return ONLY valid JSON.
Format:
{{
    "prediction": "AI" or "Human",
    "confidence": number between 0 and 100,
    "reason": "short explanation"
}}

TEXT:
{text}
"""
    payload = {
        "model": "llama-3.3-70b-versatile",
        "messages": [
            {
                "role": "user",
                "content": prompt
            }
        ],
        "temperature": 0
    }

    try:
        response = requests.post(
            URL,
            headers=headers,
            json=payload
        )
        data = response.json()

        if "choices" not in data:
            return {
                "prediction": "Unknown",
                "confidence": 0,
                "reason": f"API Error: {data}"
            }

        content = data["choices"][0]["message"]["content"]
        return json.loads(content)

    except Exception as e:
        return {
            "prediction": "Unknown",
            "confidence": 0,
            "reason": str(e)
        }