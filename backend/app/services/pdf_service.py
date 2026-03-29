from reportlab.platypus import (
    SimpleDocTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
    Image,
)
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.pagesizes import A4
from reportlab.lib import colors
from io import BytesIO
import json
import base64
from datetime import datetime


def generate_report(record: dict):

    buffer = BytesIO()

    doc = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        rightMargin=50,
        leftMargin=50,
        topMargin=50,
        bottomMargin=50
    )

    styles = getSampleStyleSheet()

    title_style = styles["Title"]
    normal = styles["Normal"]
    heading2 = styles["Heading2"]

    header_style = ParagraphStyle(
        "Header",
        parent=heading2,
        fontSize=14,
        textColor=colors.HexColor("#1e293b"),
        spaceAfter=12,
    )

    sub_header_style = ParagraphStyle(
        "SubHeader",
        parent=normal,
        fontSize=11,
        fontName="Helvetica-Bold",
        textColor=colors.HexColor("#475569"),
        spaceBefore=10,
        spaceAfter=5,
    )

    label_style = ParagraphStyle(
        "Label",
        parent=normal,
        fontSize=8,
        fontName="Helvetica-Bold",
        textColor=colors.HexColor("#64748b"),
        leading=10,
    )

    story = []

    # -------------------------------------------------
    # HEADER
    # -------------------------------------------------

    story.append(Paragraph("Clinical Risk Assessment Report", title_style))
    story.append(Spacer(1, 10))

    story.append(
        Paragraph(
            f"<b>Generated:</b> {datetime.utcnow().strftime('%Y-%m-%d %H:%M UTC')}",
            normal
        )
    )

    story.append(
        Paragraph(f"<b>Record ID:</b> #{record.get('id')}", normal)
    )

    story.append(
        Paragraph(
            f"<b>Module Type:</b> {record.get('disease_type', 'Unified').capitalize()}",
            normal
        )
    )

    story.append(Spacer(1, 20))

    # -------------------------------------------------
    # DATA PARSING
    # -------------------------------------------------

    response = record.get("response_json") or {}

    if isinstance(response, str):
        try:
            response = json.loads(response)
        except Exception:
            response = {}

    disease_type = (record.get("disease_type") or "unified").lower()

    modules_to_check = [
        "diabetes",
        "heart",
        "stroke",
        "parkinson"
    ]

    # Normalize if single module
    if disease_type in modules_to_check and not response.get(disease_type):

        if "level" in response or "score" in response or "ml_result" in response:
            response = {disease_type: response}

    # -------------------------------------------------
    # PRIMARY FINDINGS
    # -------------------------------------------------

    story.append(Paragraph("1. Primary Clinical Findings", header_style))

    has_primary = False

    for disease in modules_to_check:

        data = response.get(disease)

        if not data:
            continue

        has_primary = True

        level = data.get("level", "N/A").upper()
        score = data.get("score", 0)

        # Get ML result safely
        ml_result = data.get("ml_result")

        secondary_decision = None
        if ml_result:
            secondary_decision = ml_result.get("secondary_decision")

        story.append(
            Paragraph(
                f"<b>{disease.upper()} RISK ASSESSMENT</b>",
                sub_header_style
            )
        )

        # Risk Color
        level_color = colors.green
        if level == "HIGH":
            level_color = colors.red
        elif level == "MEDIUM":
            level_color = colors.orange

        findings_data = [
            ["Risk Level", level],
            ["Confidence Score", f"{round(score * 100)}%"]
        ]

        if secondary_decision:
            findings_data.append(
                ["Secondary Clinical Finding", secondary_decision]
            )

        t = Table(findings_data, colWidths=[160, 260])

        t.setStyle(
            TableStyle([
                ("GRID", (0, 0), (-1, -1), 0.5, colors.grey),
                ("BACKGROUND", (0, 0), (0, -1), colors.whitesmoke),
                ("TEXTCOLOR", (1, 0), (1, 0), level_color),
                ("FONTNAME", (0, 0), (0, -1), "Helvetica-Bold"),
                ("PADDING", (0, 0), (-1, -1), 6),
            ])
        )

        story.append(t)
        story.append(Spacer(1, 10))

        # -------------------------------------------------
        # SHAP FEATURE TABLE
        # -------------------------------------------------

        if ml_result and ml_result.get("shap_top_features"):

            story.append(
                Paragraph(
                    "Key Impact Factors (SHAP Analysis)",
                    label_style
                )
            )

            shap_data = [["Feature", "Impact Weight"]]

            for feat in ml_result["shap_top_features"]:

                impact = feat.get("impact", 0)

                if impact > 0:
                    impact_str = f"+{round(impact, 4)}"
                else:
                    impact_str = str(round(impact, 4))

                shap_data.append([
                    feat.get("feature", "N/A"),
                    impact_str
                ])

            st = Table(shap_data, colWidths=[210, 210])

            st.setStyle(
                TableStyle([
                    ("GRID", (0, 0), (-1, -1), 0.2, colors.lightgrey),
                    ("BACKGROUND", (0, 0), (-1, 0), colors.whitesmoke),
                    ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                    ("SIZE", (0, 0), (-1, -1), 9),
                    ("ALIGN", (1, 1), (-1, -1), "RIGHT"),
                ])
            )

            story.append(st)
            story.append(Spacer(1, 10))

        # -------------------------------------------------
        # SHAP IMAGE
        # -------------------------------------------------

        if ml_result and ml_result.get("shap_plot_base64_png"):

            try:

                img_data = base64.b64decode(
                    ml_result["shap_plot_base64_png"]
                )

                img = Image(BytesIO(img_data), width=420, height=200)

                story.append(img)
                story.append(Spacer(1, 15))

            except Exception as e:
                print("SHAP image error:", e)

    if not has_primary:

        story.append(
            Paragraph(
                "No primary diagnostic findings available for this record.",
                normal
            )
        )

    story.append(Spacer(1, 20))

    # -------------------------------------------------
    # AI GUIDANCE
    # -------------------------------------------------

    story.append(
        Paragraph(
            "2. Advanced AI Guidance & Recommendations",
            header_style
        )
    )

    def render_recursive(data):

        if not data:
            return

        if isinstance(data, list):

            for item in data:

                if isinstance(item, (dict, list)):
                    render_recursive(item)
                else:
                    story.append(Paragraph(f"• {item}", normal))

        elif isinstance(data, dict):

            for key, val in data.items():

                label = key.replace("_", " ").title()

                story.append(
                    Paragraph(f"<b>{label}</b>", sub_header_style)
                )

                if isinstance(val, (dict, list)):
                    render_recursive(val)
                else:
                    story.append(Paragraph(str(val), normal))
                    story.append(Spacer(1, 4))

    has_guidance = False

    for disease in modules_to_check:

        data = response.get(disease, {}).get("ai_guidance")

        if data:

            has_guidance = True

            story.append(
                Paragraph(
                    f"Guidance Module: {disease.capitalize()}",
                    sub_header_style
                )
            )

            render_recursive(data)
            story.append(Spacer(1, 15))

    story.append(Spacer(1, 25))

    # -------------------------------------------------
    # CONSULTATION INFO
    # -------------------------------------------------

    hospital_name = record.get("hospital_name")

    if hospital_name:

        story.append(
            Paragraph(
                "3. Clinical Consultation Info",
                header_style
            )
        )

        verified = record.get("hospital_verified")

        status = "Verified Healthcare Partner" if verified else "Referenced Facility"

        story.append(
            Paragraph(f"<b>Facility:</b> {hospital_name}", normal)
        )

        story.append(
            Paragraph(f"<b>Verification Status:</b> {status}", normal)
        )

        story.append(Spacer(1, 20))

    # -------------------------------------------------
    # DISCLAIMER
    # -------------------------------------------------

    story.append(Spacer(1, 30))

    story.append(Paragraph("Clinical Disclaimer", styles["Heading4"]))

    story.append(
        Paragraph(
            "This report is generated by AI predictive models for clinical decision support. "
            "It is NOT a final medical diagnosis. All findings should be reviewed and verified "
            "by a licensed medical practitioner.",
            ParagraphStyle(
                "Disclaimer",
                parent=normal,
                fontSize=8,
                textColor=colors.grey
            )
        )
    )

    # -------------------------------------------------
    # BUILD PDF
    # -------------------------------------------------

    doc.build(story)

    buffer.seek(0)

    return buffer