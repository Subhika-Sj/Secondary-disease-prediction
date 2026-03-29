from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from io import BytesIO
import json

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak
from reportlab.lib.enums import TA_CENTER, TA_RIGHT

from app.services.auth_dependency import get_current_user
from app.db.postgres import (
    get_user_profile,
    list_custom_fields,
    list_documents,
)

router = APIRouter(prefix="/api/passport", tags=["Medical Passport"])

def build_passport(user, profile, custom_fields, docs):
    buf = BytesIO()
    doc = SimpleDocTemplate(buf, pagesize=A4, rightMargin=50, leftMargin=50, topMargin=50, bottomMargin=50)
    styles = getSampleStyleSheet()
    
    # Custom Styles
    title_style = ParagraphStyle(
        'MainTitle',
        parent=styles['Title'],
        fontSize=24,
        textColor=colors.HexColor("#1e40af"), # blue-800
        spaceAfter=20,
        fontName='Helvetica-Bold'
    )
    
    header_style = ParagraphStyle(
        'SectionHeader',
        parent=styles['Heading2'],
        fontSize=14,
        textColor=colors.HexColor("#1e293b"), # slate-800
        spaceBefore=15,
        spaceAfter=10,
        borderPadding=5,
        fontName='Helvetica-Bold',
        borderWidth=0,
        borderStyle=None
    )
    
    label_style = ParagraphStyle(
        'Label',
        parent=styles['Normal'],
        fontSize=10,
        textColor=colors.HexColor("#64748b"), # slate-500
        fontName='Helvetica-Bold'
    )
    
    value_style = ParagraphStyle(
        'Value',
        parent=styles['Normal'],
        fontSize=11,
        textColor=colors.black,
        fontName='Helvetica'
    )

    story = []

    # --- Header Bar ---
    header_table_data = [
        [Paragraph("TRICHY HEALTH", ParagraphStyle('Brand', parent=title_style, fontSize=18, textColor=colors.white)), 
         Paragraph("OFFICIAL MEDICAL PASSPORT", ParagraphStyle('Sub', parent=title_style, fontSize=10, textColor=colors.white, alignment=TA_RIGHT))]
    ]
    header_table = Table(header_table_data, colWidths=[3.5*inch, 3.5*inch])
    header_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, -1), colors.HexColor("#2563eb")), # blue-600
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ('LEFTPADDING', (0, 0), (-1, -1), 20),
        ('RIGHTPADDING', (0, 0), (-1, -1), 20),
        ('TOPPADDING', (0, 0), (-1, -1), 15),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 15),
    ]))
    story.append(header_table)
    story.append(Spacer(1, 40))

    # --- SECTION 1: IDENTITY ---
    story.append(Paragraph("Patient Identity", header_style))
    id_data = [
        [Paragraph("Full Name", label_style), Paragraph("Patient ID", label_style), Paragraph("Email Address", label_style)],
        [Paragraph(user['full_name'], value_style), Paragraph(f"#{user['id']}", value_style), Paragraph(user['email'], value_style)]
    ]
    id_table = Table(id_data, colWidths=[2.3*inch, 2.3*inch, 2.3*inch])
    id_table.setStyle(TableStyle([
        ('BOTTOMPADDING', (0, 0), (-1, 0), 2),
        ('TOPPADDING', (0, 1), (-1, 1), 2),
    ]))
    story.append(id_table)
    story.append(Spacer(1, 20))

    # --- SECTION 2: BIOMETRICS ---
    story.append(Paragraph("Clinical Biometrics", header_style))
    bio_data = [
        [Paragraph("Age", label_style), Paragraph("Gender", label_style), Paragraph("Blood Group", label_style)],
        [Paragraph(f"{profile['age']} Years" if profile['age'] else "N/A", value_style), 
         Paragraph(profile['gender'] or "N/A", value_style), 
         Paragraph(profile['blood_group'] or "Unknown", value_style)],
        [Spacer(1, 10), Spacer(1, 10), Spacer(1, 10)],
        [Paragraph("Height", label_style), Paragraph("Weight", label_style), Paragraph("City", label_style)],
        [Paragraph(f"{profile['height_cm']} cm" if profile['height_cm'] else "N/A", value_style), 
         Paragraph(f"{profile['weight_kg']} kg" if profile['weight_kg'] else "N/A", value_style), 
         Paragraph(profile['city'] or "N/A", value_style)]
    ]
    bio_table = Table(bio_data, colWidths=[2.3*inch, 2.3*inch, 2.3*inch])
    story.append(bio_table)
    story.append(Spacer(1, 30))

    # --- SECTION 3: MEDICAL HISTORY ---
    if custom_fields:
        story.append(Paragraph("Chronic Conditions & History", header_style))
        hist_data = [[Paragraph("Health Metric / Condition", ParagraphStyle('TableH', parent=label_style, textColor=colors.white)), 
                      Paragraph("Clinical Observation / Value", ParagraphStyle('TableH', parent=label_style, textColor=colors.white))]]
        
        for f in custom_fields:
            hist_data.append([Paragraph(f["field_label"], value_style), Paragraph(f["field_value"], value_style)])
        
        hist_table = Table(hist_data, colWidths=[3.4*inch, 3.6*inch])
        hist_table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor("#1e293b")), # slate-800
            ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor("#e2e8f0")), # slate-200
            ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
            ('LEFTPADDING', (0, 0), (-1, -1), 10),
            ('RIGHTPADDING', (0, 0), (-1, -1), 10),
            ('TOPPADDING', (0, 0), (-1, -1), 8),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 8),
        ]))
        story.append(hist_table)
        story.append(Spacer(1, 30))

    # --- SECTION 4: DOCUMENTS ---
    if docs:
        story.append(Paragraph("Verified Medical Vault Index", header_style))
        doc_data = [[Paragraph("Category", ParagraphStyle('TableH', parent=label_style, textColor=colors.white)), 
                     Paragraph("Filename", ParagraphStyle('TableH', parent=label_style, textColor=colors.white))]]
        
        for d in docs:
            doc_data.append([Paragraph(d['category'], value_style), Paragraph(d['file_name'], value_style)])
        
        doc_table = Table(doc_data, colWidths=[2.5*inch, 4.5*inch])
        doc_table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor("#475569")), # slate-600
            ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor("#e2e8f0")),
            ('TOPPADDING', (0, 0), (-1, -1), 6),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 6),
        ]))
        story.append(doc_table)

    # --- FOOTER ---
    story.append(Spacer(1, 100))
    footer_text = "CONFIDENTIAL MEDICAL RECORD: This document contains sensitive healthcare information protected by patient-physician privilege. Unauthorized disclosure is strictly prohibited."
    story.append(Paragraph(footer_text, ParagraphStyle('Footer', parent=styles['Normal'], fontSize=8, textColor=colors.gray, alignment=TA_CENTER)))

    doc.build(story)
    buf.seek(0)
    return buf


@router.get("/export")
def export_passport(user=Depends(get_current_user)):
    profile = get_user_profile(user["id"])
    if not profile:
        raise HTTPException(404, "Profile missing")

    custom_fields = list_custom_fields(user["id"])
    docs = list_documents(user["id"])

    pdf = build_passport(user, profile, custom_fields, docs)

    return StreamingResponse(
        pdf,
        media_type="application/pdf",
        headers={"Content-Disposition": "attachment; filename=medical_passport.pdf"},
    )