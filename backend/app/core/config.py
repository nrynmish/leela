from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    DATABASE_URL: str

    JWT_SECRET_KEY: str

    JWT_ALGORITHM: str = "HS256"

    # Access tokens live only in the browser's memory and are renewed
    # from the refresh cookie, so they can be short-lived.
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 15

    REFRESH_TOKEN_EXPIRE_DAYS: int = 7

    # Refresh tokens are sent as an httpOnly cookie. Set COOKIE_SECURE=false
    # only for local development over plain http.
    REFRESH_COOKIE_NAME: str = "leela_refresh"
    COOKIE_SECURE: bool = True

    # A rotated refresh token is still honoured for this long, so two tabs
    # refreshing at the same moment don't look like token theft.
    REFRESH_REUSE_GRACE_SECONDS: int = 30

    # Vercel Cron sends "Authorization: Bearer $CRON_SECRET". Leave unset to
    # disable the /cron endpoints.
    CRON_SECRET: str | None = None

    # Origin of the frontend, for CORS when it calls the API directly.
    FRONTEND_URL: str = "http://localhost:3000"

    model_config = SettingsConfigDict(
        env_file=".env",
        extra="ignore",
    )


settings = Settings()
