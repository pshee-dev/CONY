from paddleocr import PaddleOCR
import requests
import cv2
import numpy as np
from pyzbar.pyzbar import decode as zbar_decode
import logging

from schemas.ocr import OCRResponse, OCRResponseData
from services.ocr.parser import extract_barcode_value, parse_ocr_results

logger = logging.getLogger(__name__)
_ocr_engine = None

# OCR 엔진은 최초 1회만 초기화
def _get_ocr_engine():
    global _ocr_engine
    if _ocr_engine is None:
        _ocr_engine = PaddleOCR(lang="korean")
    return _ocr_engine


# URL 이미지 다운로드 후 OpenCV로 디코딩
def _load_image_from_url(image_url: str):
    resp = requests.get(image_url, timeout=10)
    resp.raise_for_status()
    img_data = np.frombuffer(resp.content, dtype=np.uint8)
    img = cv2.imdecode(img_data, cv2.IMREAD_COLOR)
    if img is None:
        raise ValueError("URL을 통한 이미지 디코딩 실패")
    return img


# 바코드 디코딩 (pyzbar로 변경)
def _decode_barcode_from_image(img: np.ndarray):
    try:
        logger.debug("[barcode] 바코드 디코딩 시작: shape=%s dtype=%s", img.shape, img.dtype)
        gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
        results = zbar_decode(gray)
        logger.debug("[barcode] 바코드 디코딩 완료: count=%s", len(results) if results is not None else 0)
        if results:
            types = [r.type for r in results]
            logger.debug("[barcode] decode types=%s", types)
        return results
    except Exception:
        logger.exception("[barcode] 바코드 디코딩 실패")
        return None


# FastAPI 라우터에서 호출되는 OCR 엔진
def run_ocr(image_url: str) -> OCRResponse:
    try:
        img = _load_image_from_url(image_url)
    except Exception:
        logger.exception("[gifticon] 이미지 로드 실패: url=%s", image_url)
        raise

    # 바코드 디코딩
    bar_results = _decode_barcode_from_image(img)
    barcode_value = extract_barcode_value(bar_results)
    if not barcode_value:
        logger.warning("[barcode] 바코드 디코딩 결과 없음: url=%s", image_url)
    logger.info("[barcode] value=%s", barcode_value)

    if not barcode_value:
        return OCRResponse(
            status="FAIL",
            message="유효한 기프티콘 이미지가 아닙니다.(바코드 미검출)",
            data=OCRResponseData(
                fields=None,
                needs_review=[
                    "brand_name",
                    "product_name",
                    "original_price",
                    "expiry_date",
                    "gifticon_type",
                    "barcode_number",
                ],
            ),
        )

    ocr = _get_ocr_engine()
    results = ocr.ocr(img)
    logger.debug("[ocr] results=%s", results)

    fields, needs_review = parse_ocr_results(results, barcode_value)
    return OCRResponse(
        status="SUCCESS",
        message="OCR 텍스트 추출 성공",
        data=OCRResponseData(fields=fields, needs_review=needs_review),
    )
