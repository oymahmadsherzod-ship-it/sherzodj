import tempfile
from pathlib import Path

import qrcode
from fpdf import FPDF
from sqlalchemy.orm import Session

from app.config import ROOT, get_settings
from app.models import Certificate, Language

FONT_CANDIDATES = [
    Path("C:/Windows/Fonts/arial.ttf"),
    Path("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"),
    Path("/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf"),
]


def verify_url(number: str) -> str:
    return f"{get_settings().public_base_url.rstrip('/')}/verify/{number}"


def render_pdf(db: Session, certificate: Certificate, language: Language) -> bytes:
    font = next((path for path in FONT_CANDIDATES if path.exists()), None)
    if font is None:
        raise FileNotFoundError("no TTF font for certificate")
    url = verify_url(certificate.number)
    with tempfile.TemporaryDirectory() as folder:
        qr_path = Path(folder) / "qr.png"
        qrcode.make(url).save(qr_path)
        pdf = FPDF(format="A4", unit="mm")
        pdf.add_page()
        pdf.add_font("Body", "", str(font))
        pdf.set_fill_color(29, 78, 216)
        pdf.rect(0, 0, 210, 18, "F")
        pdf.set_text_color(255, 255, 255)
        pdf.set_font("Body", size=14)
        pdf.set_xy(12, 5)
        pdf.cell(0, 8, "MULTI LANGUAGE MASTER PRO")
        pdf.set_text_color(15, 23, 42)
        pdf.set_xy(12, 32)
        pdf.set_font("Body", size=22)
        pdf.cell(0, 12, "Сертификати дохилии платформа")
        pdf.set_font("Body", size=12)
        pdf.set_xy(12, 50)
        pdf.multi_cell(186, 8, "Ин ҳуҷҷат танҳо хатми курсро дар дохили академия тасдиқ мекунад. Сертификати расмии CEFR, IELTS, TOEFL, TORFL, HSK ё Goethe нест.")
        pdf.set_xy(12, 78)
        pdf.set_font("Body", size=13)
        lines = [
            f"Донишҷӯ: {certificate.student_name}",
            f"Забон: {language.name_tg} / {language.name_en}",
            f"Сатҳ: {certificate.level}",
            f"Натиҷаи имтиҳон: {certificate.score}%",
            f"Сана: {certificate.issued_at.strftime('%d.%m.%Y')}",
            f"Рақам: {certificate.number}",
        ]
        for line in lines:
            pdf.cell(130, 10, line, new_x="LMARGIN", new_y="NEXT")
            pdf.set_x(12)
        pdf.image(str(qr_path), x=155, y=78, w=40)
        pdf.set_xy(12, 250)
        pdf.set_font("Body", size=9)
        pdf.set_text_color(90, 100, 120)
        pdf.cell(0, 6, url)
        out = Path(folder) / "certificate.pdf"
        pdf.output(out)
        return out.read_bytes()


def storage_dir() -> Path:
    path = ROOT / "storage"
    path.mkdir(parents=True, exist_ok=True)
    return path
