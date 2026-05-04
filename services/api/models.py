from __future__ import annotations

from datetime import datetime
from enum import Enum

from pydantic import BaseModel, ConfigDict, Field, PositiveFloat, model_validator


class SupplierCountry(str, Enum):
    COLOMBIA = "Colombia"
    USA = "USA"


class SupplierCurrency(str, Enum):
    COP = "COP"
    USD = "USD"


class SupplierStatus(str, Enum):
    ACTIVE = "active"
    SUSPENDED = "suspended"


class SupplierCategory(str, Enum):
    CARNE = "carne"
    VERDURAS_Y_HORTALIZAS = "verduras_y_hortalizas"
    SALSAS_Y_CONDIMENTOS = "salsas_y_condimentos"
    BEBIDAS = "bebidas"
    PACKAGING = "packaging"
    PRODUCTOS_LIMPIEZA = "productos_limpieza"
    LACTEOS = "lacteos"
    CARBON_Y_COMBUSTIBLE = "carbon_y_combustible"


class SupplierBase(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: str = Field(min_length=1, description="Supplier commercial name")
    country: SupplierCountry
    categories: list[SupplierCategory] = Field(
        min_length=1,
        description="At least one valid product category",
    )
    rate_per_unit: PositiveFloat = Field(
        description="Current rate per unit, must be greater than zero",
    )
    currency: SupplierCurrency
    status: SupplierStatus
    contact_email: str | None = None
    notes: str | None = None

    @model_validator(mode="after")
    def validate_country_currency_consistency(self) -> SupplierBase:
        expected_currency = {
            SupplierCountry.COLOMBIA: SupplierCurrency.COP,
            SupplierCountry.USA: SupplierCurrency.USD,
        }[self.country]

        if self.currency != expected_currency:
            raise ValueError(
                f"currency must be {expected_currency.value} for country {self.country.value}"
            )

        return self


class SupplierCreate(SupplierBase):
    """Payload received from clients when creating suppliers.

    The field rate_updated_at is intentionally excluded because it is generated
    by the system.
    """


class SupplierResponse(SupplierBase):
    """Representation returned by the API, including system-generated fields."""

    id: int | None = Field(default=None, description="TinyDB doc_id")
    rate_updated_at: datetime


class SupplierRateUpdate(BaseModel):
    rate_per_unit: PositiveFloat


class SupplierStatusUpdate(BaseModel):
    status: SupplierStatus
