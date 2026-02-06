import logging
from fastapi import FastAPI
from api.ocr import router as ocr_router
from api.embedding import router as embedding_router
from api.recommend import router as recommend_router


def create_app(testing: bool = False) -> FastAPI:
    if not testing:
        logging.basicConfig(
            level=logging.DEBUG,
            format="%(asctime)s %(levelname)s %(name)s: %(message)s",
            force=True,
        )
    app = FastAPI(        
        title="CONY AI API",
        docs_url="/swagger-ui",
        openapi_url="/openapi.json"
    )
    app.include_router(ocr_router)
    app.include_router(embedding_router)
    app.include_router(recommend_router)

    @app.get("/health")
    def health():
        return {"status": "ok"}

    return app

app = create_app()