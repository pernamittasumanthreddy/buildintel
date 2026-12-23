import csv
import io
import re
from datetime import datetime
from django.http import HttpResponse
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill
from reportlab.lib import colors
from reportlab.lib.pagesizes import landscape, letter
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

_FORMULA_PREFIXES = ("=", "+", "-", "@", "\t", "\r")


def sanitize_cell(value):
    """Neutralize CSV/Excel formula injection while preserving numeric types."""
    if isinstance(value, (int, float)):
        return value
    text = "" if value is None else str(value)
    if text.startswith(_FORMULA_PREFIXES):
        return f"'{text}"
    return text


def _safe_filename(title: str, ext: str) -> str:
    slug = re.sub(r"[^a-z0-9_-]+", "_", title.lower()).strip("_") or "report"
    return f"buildintel_{slug}_{datetime.now().strftime('%Y%m%d')}.{ext}"


def export_csv(title: str, headers: list[str], rows: list[list]):
    response = HttpResponse(content_type="text/csv; charset=utf-8")
    response["Content-Disposition"] = f'attachment; filename="{_safe_filename(title, "csv")}"'
    writer = csv.writer(response)
    writer.writerow([sanitize_cell(h) for h in headers])
    for row in rows:
        writer.writerow([sanitize_cell(cell) for cell in row])
    return response


def export_excel(title: str, headers: list[str], rows: list[list]):
    wb = Workbook()
    ws = wb.active
    ws.title = re.sub(r"[\[\]:*?/\\]", "", title)[:31] or "Report"

    ws.append([sanitize_cell(f"BuildIntel — {title}")])
    ws.append([f"Generated: {datetime.now().strftime('%Y-%m-%d %H:%M UTC')}"])
    ws.append([])

    header_fill = PatternFill(start_color="202522", end_color="202522", fill_type="solid")
    header_font = Font(color="F5F3ED", bold=True)
    ws["A1"].font = Font(size=14, bold=True, color="202522")

    ws.append([sanitize_cell(h) for h in headers])
    for col_idx in range(1, len(headers) + 1):
        cell = ws.cell(row=4, column=col_idx)
        cell.fill = header_fill
        cell.font = header_font

    for row in rows:
        ws.append([sanitize_cell(v) for v in row])

    for col in ws.columns:
        max_len = max(len(str(c.value or "")) for c in col)
        ws.column_dimensions[col[0].column_letter].width = min(max(max_len + 3, 12), 40)

    buf = io.BytesIO()
    wb.save(buf)
    buf.seek(0)
    response = HttpResponse(
        buf.getvalue(),
        content_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    )
    response["Content-Disposition"] = f'attachment; filename="{_safe_filename(title, "xlsx")}"'
    return response


def export_pdf(title: str, headers: list[str], rows: list[list]):
    buf = io.BytesIO()
    doc = SimpleDocTemplate(buf, pagesize=landscape(letter), topMargin=32, bottomMargin=32)
    styles = getSampleStyleSheet()
    elements = [
        Paragraph(f"<b>BuildIntel</b> — {title}", styles["Title"]),
        Paragraph(
            f"Generated on {datetime.now().strftime('%Y-%m-%d %H:%M UTC')} | AI-Based Construction Project Intelligence Platform",
            styles["Normal"],
        ),
        Spacer(1, 16),
    ]

    data = [headers] + [[str(c) for c in r] for r in rows]
    table = Table(data, repeatRows=1)
    table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#202522")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.HexColor("#F5F3ED")),
                ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                ("FONTSIZE", (0, 0), (-1, 0), 9),
                ("FONTSIZE", (0, 1), (-1, -1), 8),
                ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#F5F3ED")]),
                ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#C3CAC5")),
                ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                ("PADDING", (0, 0), (-1, -1), 6),
            ]
        )
    )
    elements.append(table)
    doc.build(elements)
    buf.seek(0)
    filename = f"buildintel_{title.lower().replace(' ', '_')}_{datetime.now().strftime('%Y%m%d')}.pdf"
    response = HttpResponse(buf.getvalue(), content_type="application/pdf")
    response["Content-Disposition"] = f'attachment; filename="{filename}"'
    return response
