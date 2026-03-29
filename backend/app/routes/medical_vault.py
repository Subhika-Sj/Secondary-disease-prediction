from fastapi import APIRouter, UploadFile, File, Depends, Response
from fastapi.responses import FileResponse

from app.services.auth_dependency import get_current_user
from app.storage.file_storage import save_file, read_file
from app.db.postgres import (
    insert_document,
    list_documents,
    add_custom_field,
    list_custom_fields,
    get_document_by_id_clinical,
)

router = APIRouter(prefix="/api/vault", tags=["Medical Vault"])


@router.post("/upload")
async def upload_file(
    category: str,
    file: UploadFile = File(...),
    user=Depends(get_current_user),
):
    path = save_file(
        user["id"],
        category,
        file.filename,
        file.file,
    )

    doc_id = insert_document(
        user["id"],
        category,
        file.filename,
        path,
        file.content_type,
    )

    return {"document_id": doc_id}


@router.get("/documents")
def get_documents(user=Depends(get_current_user)):
    return list_documents(user["id"])


@router.get("/documents/{doc_id}")
def download_document(doc_id: int, user=Depends(get_current_user)):
    if user.get("role") in ["admin", "doctor"]:
        doc = get_document_by_id_clinical(doc_id)
    else:
        docs = list_documents(user["id"])
        doc = next((d for d in docs if d["id"] == doc_id), None)

    if not doc:
        return {"error": "Not found"}

    # Read and decrypt file
    file_bytes = read_file(doc["file_path"])
    
    return Response(
        content=file_bytes,
        media_type=doc.get("mime_type", "application/octet-stream"),
        headers={"Content-Disposition": f'attachment; filename="{doc["file_name"]}"'}
    )





@router.post("/custom-field")
def create_custom_field(payload: dict, user=Depends(get_current_user)):
    fid = add_custom_field(
        user["id"],
        payload["key"],
        payload["label"],
        payload.get("value", ""),
        payload.get("type", "text"),
    )
    return {"field_id": fid}




@router.get("/custom-fields")
def get_custom_fields(user=Depends(get_current_user)):
    return list_custom_fields(user["id"])






















