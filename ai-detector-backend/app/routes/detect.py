from fastapi import APIRouter
from pydantic import BaseModel
from app.services.grok_service import detect_ai_text

router = APIRouter(
    prefix="/api/detect",
    tags=["Detection"]
)

class TextRequest(BaseModel):
    text: str

@router.get("/test")
def test_route():
    return {
        "success": True,
        "message": "Detection route working"
    }

@router.post("/text")
def detect_text(request: TextRequest):
    result = detect_ai_text(request.text)
    return {
        "success": True,
        "result": result
    }