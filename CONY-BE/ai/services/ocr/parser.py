import json
from typing import Any
import requests
import logging
from config import get_settings
from schemas.ocr import OCRFields, OCRIntField, OCRTextField

GMS_API_URL = "https://gms.ssafy.io/gmsapi/generativelanguage.googleapis.com/v1beta/models"
logger = logging.getLogger(__name__)


# PaddleOCR 결과(raw_results)를 라인 기반으로 재구성
def _build_line_items(raw_results: list[Any]) -> list[dict[str, Any]]:
    if not raw_results or not raw_results[0]:
        return []

    # 튜플 구성: (y_center, x_center, height, text, prob)
    tokens: list[tuple[float, float, float, str, float]] = []

    # bbox 예시: [[x1,y1], [x2,y2], [x3,y3], [x4,y4]]
    for bbox, (text, prob) in raw_results[0]:
        if not bbox:
            continue
        xs = [p[0] for p in bbox]
        ys = [p[1] for p in bbox]
        x_min, x_max = min(xs), max(xs)
        y_min, y_max = min(ys), max(ys)
        x_center = (x_min + x_max) / 2.0
        y_center = (y_min + y_max) / 2.0
        height = max(1.0, y_max - y_min)
        tokens.append((y_center, x_center, height, str(text), float(prob)))

    if not tokens:
        return []

    # OCR 결과를 위에서 아래로(t[0]), 왼쪽에서 오른쪽으로(t[1]) 정렬
    tokens.sort(key=lambda t: (t[0], t[1]))

    # 줄 그룹(한 줄을 구성하는 토큰 리스트) 생성
    lines: list[list[tuple[float, float, float, str, float]]] = []
    for token in tokens:
        y_center, x_center, height, text, prob = token
        if not lines:
            lines.append([token])
            continue
        last_line = lines[-1]
        line_y = sum(t[0] for t in last_line) / len(last_line)
        line_h = max(t[2] for t in last_line)
        # 같은 줄로 판단할 오차 허용값(threshold)
        threshold = max(10.0, line_h * 0.6) # 최소 10px, 줄 높이의 60%
        if abs(y_center - line_y) <= threshold:
            last_line.append(token)
        else:
            lines.append([token])

    # 같은 줄 토큰을 최종 문장 문자열로 병합
    line_items: list[dict[str, Any]] = []
    for line in lines:
        line.sort(key=lambda t: t[1])
        text = " ".join(t[3] for t in line if t[3].strip())
        if not text:
            continue
        avg_conf = sum(t[4] for t in line) / len(line)
        line_items.append({"text": text, "confidence": round(float(avg_conf), 3)})

    logger.debug("[ocr-parser] 재구성 성공: sample_tokens=%s", line_items)
    return line_items


# 너무 긴 문자열 로그 방지
def _truncate(value: str, max_len: int = 1000) -> str:
    if len(value) <= max_len:
        return value
    return value[:max_len] + "...(truncated)"


# 코드블록(``` / ```json) 감싼 응답 제거
def _strip_code_fences(value: str) -> str:
    if not value:
        return value
    text = value.strip()
    if not text.startswith("```"):
        return text

    lines = text.splitlines()
    if not lines:
        return text

    # 첫 줄이 ``` 또는 ```json 같은 형태면 제거
    if lines[0].lstrip().startswith("```"):
        lines = lines[1:]

    # 마지막 줄이 ``` 이면 제거
    if lines and lines[-1].rstrip().endswith("```"):
        lines = lines[:-1]

    return "\n".join(lines).strip()


# Gemini generateContent 입력용 프롬프트 구성
def _build_prompt(system_msg: str, developer_msg: str, user_msg: str) -> str:
    return (
        "System:\n"
        f"{system_msg}\n\n"
        "Developer:\n"
        f"{developer_msg.strip()}\n\n"
        "User:\n"
        f"{user_msg}"
    )


# Gemini generateContent 호출
def _call_gemini_generate_content(model: str, api_key: str, prompt: str) -> str:
    url = f"{GMS_API_URL}/{model}:generateContent"
    headers = {
        "x-goog-api-key": api_key,
        "Content-Type": "application/json",
    }
    payload = {
        "contents": [
            {
                "role": "user",
                "parts": [{"text": prompt}],
            }
        ]
    }

    resp = requests.post(url, json=payload, headers=headers, timeout=60)
    logger.debug("[ocr-parser] LLM 응답 status=%s", resp.status_code)
    resp.raise_for_status()

    data = resp.json()
    try:
        return data["candidates"][0]["content"]["parts"][0]["text"]
    except (KeyError, IndexError, TypeError) as exc:
        logger.error("[ocr-parser] LLM 응답 파싱 실패: %s", _truncate(str(data)))
        raise RuntimeError("LLM response parse error") from exc


# 문자열 필드를 OCRFields 형식으로 변환
def _parse_text_field(data: dict[str, Any] | None) -> OCRTextField | None:
    if not data:
        return None
    value = data.get("value")
    confidence = float(data.get("confidence", 0.0))
    if value is None or str(value).strip() == "":
        return OCRTextField(value=None, confidence=confidence)
    return OCRTextField(value=str(value), confidence=confidence)


# 숫자 필드를 OCRFields 형식으로 변환 (숫자만 추출)
def _parse_int_field(data: dict[str, Any] | None) -> OCRIntField | None:
    if not data:
        return None
    value = data.get("value")
    confidence = float(data.get("confidence", 0.0))
    if value is None:
        return OCRIntField(value=None, confidence=confidence)
    digits = "".join(ch for ch in str(value) if ch.isdigit())
    if digits == "":
        return OCRIntField(value=None, confidence=confidence)
    return OCRIntField(value=int(digits), confidence=confidence)


# LLM이 반환한 JSON을 OCRFields로 매핑
def _build_fields(parsed: dict[str, Any]) -> OCRFields:
    return OCRFields(
        brand_name=_parse_text_field(parsed.get("brand_name")),
        product_name=_parse_text_field(parsed.get("product_name")),
        original_price=_parse_int_field(parsed.get("original_price")),
        expiry_date=_parse_text_field(parsed.get("expiry_date")),
        gifticon_type=_parse_text_field(parsed.get("gifticon_type")),
        barcode_number=_parse_text_field(parsed.get("barcode_number")),
    )


# 바코드 디코딩 결과에서 바코드 데이터만 추출
def extract_barcode_value(bar_results: Any | None) -> str | None:
    if not bar_results:
        return None
    for item in bar_results:
        if hasattr(item, "data"):
            value = item.data
        elif isinstance(item, dict):
            value = item.get("parsed") or item.get("raw") or item.get("text")
        else:
            value = item
        
        # bytes -> 문자열로 변환
        if isinstance(value, (bytes, bytearray)):
            value = value.decode("utf-8", errors="ignore")
        if value and str(value).strip():
            return str(value)
    return None


# OCR 결과를 LLM에 전달해 OCRFields로 파싱
def parse_ocr_results(raw_results: list[Any], barcode_value: str | None = None) -> tuple[OCRFields | None, list[str]]:
    logger.debug(
        "[ocr-parser] LLM 파싱 시작: raw_results_count=%s barcode_value=%s",
        len(raw_results[0]) if raw_results or raw_results[0] else 0,
        barcode_value,
    )
    
    line_items = _build_line_items(raw_results)

    # OCR 결과가 유효한 값이 아닌 경우
    if not line_items:
        return None, ["brand_name", "product_name", "original_price", "expiry_date", "gifticon_type", "barcode_number"]

    settings = get_settings()

    # GMS API KEY
    GMS_API_KEY = settings.GMS_API_KEY
    if not GMS_API_KEY:
        logger.error("[ocr-parser] missing GMS_API_KEY")
        raise RuntimeError("GMS_API_KEY 확인이 필요합니다.")

    # GMS Model
    model = settings.GMS_MODEL
    
    # system prompt
    system_msg = (
        "Strict OCR→JSON parser. Output ONLY JSON. No extra text. "
        "Use only OCR tokens; never guess. Unknown => value=null, confidence=0.0. "
        "Output must be raw JSON only, without markdown, code fences, or any extra text."
    )

    # developer prompt
    developer_msg = """
    Parse OCR tokens into the JSON schema below. Use only token evidence.

    Schema:
    {
      "brand_name": {"value": string|null, "confidence": number},
      "product_name": {"value": string|null, "confidence": number},
      "original_price": {"value": integer|null, "confidence": number},
      "expiry_date": {"value": string|null, "confidence": number},
      "gifticon_type": {"value": "PRODUCT"|"PREPAID", "confidence": number}
    }

    Rules:
    - Do not hallucinate. Merge broken fragments when needed.
    - brand_name: remove surrounding brackets if any.
    - product_name: prefer meaningful product phrases over footer text.
    - expiry_date: normalize to YYYY-MM-DD.
    - original_price: only if explicit price evidence exists (currency/commas).
    - gifticon_type: "PRODUCT" for product voucher, "PREPAID" for cash voucher, else null.
    - confidence: use token confidence; if value is null, confidence is 0.0.
    - Do NOT wrap the response in ```json ... ``` or ``` ... ```.
    """


    # user prompt
    user_msg = (
        "OCR tokens:\n"
        + json.dumps(line_items, ensure_ascii=False)
    )

    prompt = _build_prompt(system_msg, developer_msg, user_msg)
    logger.debug("[ocr-parser] LLM 요청 model=%s items=%s", model, len(line_items))

    # LLM 요청 (Gemini generateContent)
    content = _call_gemini_generate_content(model, GMS_API_KEY, prompt)
    logger.info("[ocr-parser] LLM 파싱 내용: content=%s", content)

    # JSON 파싱 후 OCRFields로 변환
    try:
        cleaned = _strip_code_fences(content)
        if cleaned != content:
            logger.debug("[ocr-parser] 코드블록 제거 후 JSON 파싱 시도")
        parsed = json.loads(cleaned)
        if isinstance(parsed, str):
            parsed = json.loads(_strip_code_fences(parsed))
        if not isinstance(parsed, dict):
            logger.error("[ocr-parser] LLM 응답 타입이 dict가 아님: type=%s", type(parsed))
            raise ValueError("LLM response is not a dict")
    except Exception:
        logger.exception("[ocr-parser] LLM 응답 JSON 파싱 실패: %s", _truncate(content))
        raise

    if barcode_value:
        parsed["barcode_number"] = {"value": barcode_value, "confidence": 1.0}
    fields = _build_fields(parsed)

    # confidence에 따라 needs_review 설정
    needs_review: list[str] = []
    for key in (
        "brand_name",
        "product_name",
        "original_price",
        "expiry_date",
        "gifticon_type",
        "barcode_number",
    ):
        item = parsed.get(key, {})
        if not isinstance(item, dict):
            needs_review.append(key)
            continue
        value = item.get("value")
        confidence = float(item.get("confidence", 0.0) or 0.0)
        if value is None or (isinstance(value, str) and value.strip() == "") or confidence < 0.8:
            # confidence < 0.8 이면 확인 필요
            needs_review.append(key)

    return fields, needs_review
