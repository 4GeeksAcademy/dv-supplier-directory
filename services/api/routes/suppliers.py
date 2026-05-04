from __future__ import annotations

from fastapi import APIRouter, HTTPException, Query

from database import get_suppliers_table, now_iso
from models import (
    SupplierCategory,
    SupplierCountry,
    SupplierCreate,
    SupplierRateUpdate,
    SupplierResponse,
    SupplierStatusUpdate,
)


router = APIRouter(prefix="/suppliers", tags=["suppliers"])


def _to_supplier_response(document) -> SupplierResponse:
    payload = dict(document)
    payload["id"] = document.doc_id
    return SupplierResponse.model_validate(payload)


@router.post("", response_model=SupplierResponse, status_code=201)
def create_supplier(payload: SupplierCreate) -> SupplierResponse:
    db, suppliers = get_suppliers_table()
    try:
        data = payload.model_dump(mode="json")
        data["rate_updated_at"] = now_iso()
        doc_id = suppliers.insert(data)
        created = suppliers.get(doc_id=doc_id)
        if created is None:
            raise HTTPException(status_code=500, detail="Failed to persist supplier")
        created["id"] = doc_id
        return SupplierResponse.model_validate(created)
    finally:
        db.close()


@router.get("", response_model=list[SupplierResponse])
def list_suppliers(
    country: SupplierCountry | None = Query(default=None),
    category: SupplierCategory | None = Query(default=None),
) -> list[SupplierResponse]:
    db, suppliers = get_suppliers_table()
    try:
        records = suppliers.all()

        if country is not None:
            records = [record for record in records if record.get("country") == country.value]

        if category is not None:
            records = [
                record
                for record in records
                if category.value in record.get("categories", [])
            ]

        return [_to_supplier_response(record) for record in records]
    finally:
        db.close()


@router.get("/{supplier_id}", response_model=SupplierResponse)
def get_supplier(supplier_id: int) -> SupplierResponse:
    db, suppliers = get_suppliers_table()
    try:
        record = suppliers.get(doc_id=supplier_id)
        if record is None:
            raise HTTPException(status_code=404, detail="Supplier not found")
        return _to_supplier_response(record)
    finally:
        db.close()


@router.patch("/{supplier_id}/rate", response_model=SupplierResponse)
def update_supplier_rate(
    supplier_id: int,
    payload: SupplierRateUpdate,
) -> SupplierResponse:
    db, suppliers = get_suppliers_table()
    try:
        record = suppliers.get(doc_id=supplier_id)
        if record is None:
            raise HTTPException(status_code=404, detail="Supplier not found")

        suppliers.update(
            {
                "rate_per_unit": payload.rate_per_unit,
                "rate_updated_at": now_iso(),
            },
            doc_ids=[supplier_id],
        )
        updated = suppliers.get(doc_id=supplier_id)
        if updated is None:
            raise HTTPException(status_code=500, detail="Failed to update supplier")
        return _to_supplier_response(updated)
    finally:
        db.close()


@router.patch("/{supplier_id}/status", response_model=SupplierResponse)
def update_supplier_status(
    supplier_id: int,
    payload: SupplierStatusUpdate,
) -> SupplierResponse:
    db, suppliers = get_suppliers_table()
    try:
        record = suppliers.get(doc_id=supplier_id)
        if record is None:
            raise HTTPException(status_code=404, detail="Supplier not found")

        suppliers.update({"status": payload.status.value}, doc_ids=[supplier_id])
        updated = suppliers.get(doc_id=supplier_id)
        if updated is None:
            raise HTTPException(status_code=500, detail="Failed to update supplier")
        return _to_supplier_response(updated)
    finally:
        db.close()


@router.delete("/{supplier_id}", status_code=204)
def delete_supplier(supplier_id: int) -> None:
    db, suppliers = get_suppliers_table()
    try:
        record = suppliers.get(doc_id=supplier_id)
        if record is None:
            raise HTTPException(status_code=404, detail="Supplier not found")
        suppliers.remove(doc_ids=[supplier_id])
    finally:
        db.close()
