"""앱 설정 (환경변수). 키 없이도 개발 로그인으로 전체 플로우가 동작한다."""
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    # JWT
    secret_key: str = "dev-secret-change-me-in-production-0123456789"
    jwt_alg: str = "HS256"
    jwt_expire_minutes: int = 60 * 24 * 7  # 7일

    # DB
    database_url: str = "sqlite:///./omi.db"

    # 인증: 개발 로그인 허용 여부 / 실제 Google OAuth 클라이언트 ID(옵션)
    allow_dev_login: bool = True
    google_client_id: str = ""

    # CORS — 콤마 구분 문자열. 프로덕션에선 Vercel 도메인을 지정한다.
    # 예) CORS_ORIGINS="https://omi.vercel.app,https://www.omi.app"
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"
    # Vercel 프리뷰 도메인처럼 동적인 경우 정규식으로 허용. 예) https://.*\.vercel\.app
    cors_origin_regex: str = ""

    @property
    def cors_origins_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]


settings = Settings()
