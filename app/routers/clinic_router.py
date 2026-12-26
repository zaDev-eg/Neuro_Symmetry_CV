import math
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field, field_validator
from sqlmodel import delete, select

from ..database.db_connection import get_session
from ..models.clinic_model import PatientModel, SessionModel
from ..utils.authorization import get_current_user

clinic_router = APIRouter()


class NewPatient(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    age: int | None = Field(default=None, ge=0, le=130)
    phone: str | None = Field(default=None, max_length=20)


class UpdatePatient(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=100)
    age: int | None = Field(default=None, ge=0, le=130)
    phone: str | None = Field(default=None, max_length=20)


class NewSession(BaseModel):
    patient_id: UUID
    kind: str = Field(max_length=50)
    total: float = Field(ge=0, allow_inf_nan=False)
    verdict: str | None = Field(default=None, max_length=30)
    regions: dict[str, float]

    @field_validator("regions")
    @classmethod
    def validate_regions(cls, value: dict[str, float]) -> dict[str, float]:
        for key, val in value.items():
            if not math.isfinite(val) or val < 0:
                raise ValueError(f"Invalid region score for '{key}': must be a finite number >= 0")
        return value


async def _mine(model, user, db):
    query = select(model).where(model.doctor_id == user.user_id).order_by(model.created_at.desc())
    return (await db.execute(query)).scalars().all()


@clinic_router.get("/patients")
async def list_patients(user=Depends(get_current_user), db=Depends(get_session)):
    return await _mine(PatientModel, user, db)


@clinic_router.post("/patients", status_code=201)
async def add_patient(data: NewPatient, user=Depends(get_current_user), db=Depends(get_session)):
    patient = PatientModel(**data.model_dump(), doctor_id=user.user_id)
    db.add(patient)
    await db.commit()
    await db.refresh(patient)
    return patient


@clinic_router.get("/sessions")
async def list_sessions(user=Depends(get_current_user), db=Depends(get_session)):
    return await _mine(SessionModel, user, db)


@clinic_router.post("/sessions", status_code=201)
async def add_session(data: NewSession, user=Depends(get_current_user), db=Depends(get_session)):
    patient = await db.get(PatientModel, data.patient_id)
    if patient is None or patient.doctor_id != user.user_id:
        raise HTTPException(404, "Patient not found")
    record = SessionModel(**data.model_dump(), doctor_id=user.user_id)
    db.add(record)
    await db.commit()
    await db.refresh(record)
    return record


async def _owned(model, key, user, db):
    record = await db.get(model, key)
    if record is None or record.doctor_id != user.user_id:
        raise HTTPException(404, "Not found")
    return record


@clinic_router.get("/me")
async def me(user=Depends(get_current_user)):
    return {"username": user.username}


@clinic_router.patch("/patients/{patient_id}")
async def edit_patient(patient_id: UUID, data: UpdatePatient, user=Depends(get_current_user), db=Depends(get_session)):
    patient = await _owned(PatientModel, patient_id, user, db)
    updates = data.model_dump(exclude_unset=True)
    if "name" in updates and updates["name"] is None:
        raise HTTPException(422, "Patient name cannot be null")
    for field, value in updates.items():
        setattr(patient, field, value)
    await db.commit()
    await db.refresh(patient)
    return patient


@clinic_router.delete("/patients/{patient_id}", status_code=204)
async def delete_patient(patient_id: UUID, user=Depends(get_current_user), db=Depends(get_session)):
    patient = await _owned(PatientModel, patient_id, user, db)
    await db.execute(delete(SessionModel).where(SessionModel.patient_id == patient_id))
    await db.delete(patient)
    await db.commit()


@clinic_router.delete("/sessions/{session_id}", status_code=204)
async def delete_session(session_id: UUID, user=Depends(get_current_user), db=Depends(get_session)):
    await db.delete(await _owned(SessionModel, session_id, user, db))
    await db.commit()
