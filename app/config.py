from pydantic_settings import BaseSettings
from functools import lru_cache


class Settings(BaseSettings):
    # App
    app_env: str = "development"
    debug: bool = True
    secret_key: str = "dev-secret-key"

    # Azure AD (opcionales en desarrollo — se activan cuando lleguen las credenciales)
    azure_client_id: str = ""
    azure_client_secret: str = ""
    azure_tenant_id: str = ""

    # SharePoint
    sharepoint_site_url: str = ""
    sharepoint_drive_name: str = "Documentos"

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"

    @property
    def sharepoint_configurado(self) -> bool:
        """Retorna True solo si las credenciales de Azure están presentes."""
        return all([
            self.azure_client_id,
            self.azure_client_secret,
            self.azure_tenant_id,
            self.sharepoint_site_url,
        ])


@lru_cache()
def get_settings() -> Settings:
    """
    lru_cache garantiza que Settings se crea una sola vez en toda la app.
    Equivalente a un singleton en Python.
    """
    return Settings()
