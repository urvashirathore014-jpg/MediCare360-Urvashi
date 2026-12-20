"""
MediCare360 Lab Report OCR & Parser Engine.
- Uses pypdf for digital PDF extraction.
- Uses Pillow + pytesseract for PNG/JPG OCR when Tesseract is available.
- Parses test names, numeric/text values, units, and reference ranges from extracted text.
- Flags values outside the laboratory's stated reference range without claiming diagnosis.
"""

import io
import os
import re
from typing import Any, Dict, List, Optional, Tuple
from config import Config
from reference_data import LAB_TEST_GLOSSARY

try:
    from pypdf import PdfReader
except ImportError:
    PdfReader = None

try:
    from PIL import Image, ImageOps, ImageFilter
except ImportError:
    Image = None
    ImageOps = None
    ImageFilter = None

try:
    import pytesseract
except ImportError:
    pytesseract = None


def _configure_tesseract() -> bool:
    if pytesseract is None:
        return False
    if Config.TESSERACT_CMD and os.path.exists(Config.TESSERACT_CMD):
        pytesseract.pytesseract.tesseract_cmd = Config.TESSERACT_CMD
    common_win_paths = [
        r"C:\Program Files\Tesseract-OCR\tesseract.exe",
        r"C:\Program Files (x86)\Tesseract-OCR\tesseract.exe",
    ]
    if not Config.TESSERACT_CMD:
        for p in common_win_paths:
            if os.path.exists(p):
                pytesseract.pytesseract.tesseract_cmd = p
                break
    try:
        pytesseract.get_tesseract_version()
        return True
    except Exception:
        return False


def ocr_capabilities() -> Dict[str, Any]:
    tesseract_ok = _configure_tesseract()
    return {
        "pdf_extraction": PdfReader is not None,
        "image_ocr": tesseract_ok and Image is not None,
        "pillow_available": Image is not None,
        "pytesseract_installed": pytesseract is not None,
    }


def extract_text_from_file(file_bytes: bytes, filename: str) -> Tuple[str, str, Optional[str]]:
    """
    Returns (extracted_text, ocr_method, warning_message).
    """
    ext = filename.rsplit(".", 1)[-1].lower() if "." in filename else ""

    if ext == "pdf":
        if PdfReader is None:
            return "", "unavailable", "PDF extraction library (pypdf) is not installed on the server."
        try:
            reader = PdfReader(io.BytesIO(file_bytes))
            pages_text = []
            for page in reader.pages:
                t = page.extract_text() or ""
                if t.strip():
                    pages_text.append(t)
            combined = "\n".join(pages_text).strip()
            if combined:
                return combined, "pypdf-text-extraction", None
            return (
                "",
                "pdf-no-text-layer",
                "This PDF appears to be scanned (no embedded text layer). Please upload a clear PNG/JPG image or enter/paste the extracted text below for verification.",
            )
        except Exception as exc:
            return "", "pdf-error", f"Could not read PDF file: {exc}"

    if ext in {"png", "jpg", "jpeg"}:
        if Image is None:
            return "", "unavailable", "Pillow image library is not installed on the server."
        if not _configure_tesseract():
            return (
                "",
                "tesseract-missing",
                "Image uploaded and saved securely, but the Tesseract OCR binary is not installed on this machine. Install Tesseract OCR (or set TESSERACT_CMD in backend/.env) for automatic image OCR, or paste the report text manually below.",
            )
        try:
            img = Image.open(io.BytesIO(file_bytes))
            gray = ImageOps.grayscale(img)
            enhanced = gray.filter(ImageFilter.SHARPEN)
            text = pytesseract.image_to_string(enhanced, config="--psm 6").strip()
            if not text:
                text = pytesseract.image_to_string(gray).strip()
            if not text:
                return (
                    "",
                    "tesseract-empty",
                    "OCR completed, but no clear text was detected. Try a higher-resolution, well-lit image.",
                )
            return text, "tesseract-ocr", None
        except Exception as exc:
            return "", "ocr-error", f"OCR processing failed: {exc}"

    return "", "unsupported", "Unsupported file format. Please upload PDF, PNG, or JPG."


# Pattern: Test Name   value   optional_unit   low - high
LINE_PATTERN_RANGE = re.compile(
    r"^\s*([A-Za-z][A-Za-z0-9\s\(\)\-\/\.%]{1,42}?)\s{1,}(?:[:=]\s*)?"
    r"([<>]?\s*\d+(?:\.\d+)?)\s*"
    r"([A-Za-zµμ%\/\^\d\*\.]{0,16})?\s+"
    r"(?:\(?\s*(\d+(?:\.\d+)?)\s*(?:-|–|to)\s*(\d+(?:\.\d+)?)\s*\)?)",
    re.IGNORECASE,
)

# Alternate compact pattern: Test Name: 13.4 g/dL (12.0-15.5)
LINE_PATTERN_COMPACT = re.compile(
    r"^\s*([A-Za-z][A-Za-z0-9\s\(\)\-\/\.]{1,40}?)\s*[:=\t]\s*"
    r"(\d+(?:\.\d+)?)\s*([A-Za-zµμ%\/\^\d\.]*)\s*"
    r"(?:[\(\[]\s*(\d+(?:\.\d+)?)\s*(?:-|–|to)\s*(\d+(?:\.\d+)?)\s*[\)\]])?",
    re.IGNORECASE,
)

# Upper-bound pattern: Test Name   value   unit   < 200
LINE_PATTERN_LT = re.compile(
    r"^\s*([A-Za-z][A-Za-z0-9\s\(\)\-\/\.]{1,40}?)\s{1,}(?:[:=]\s*)?"
    r"(\d+(?:\.\d+)?)\s*([A-Za-zµμ%\/\^\d\.]*)\s*"
    r"\(?\s*(<|<=|less than)\s*(\d+(?:\.\d+)?)\s*\)?",
    re.IGNORECASE,
)

# Lower-bound pattern: Test Name   value   unit   > 40
LINE_PATTERN_GT = re.compile(
    r"^\s*([A-Za-z][A-Za-z0-9\s\(\)\-\/\.]{1,40}?)\s{1,}(?:[:=]\s*)?"
    r"(\d+(?:\.\d+)?)\s*([A-Za-zµμ%\/\^\d\.]*)\s*"
    r"\(?\s*(>|>=|greater than)\s*(\d+(?:\.\d+)?)\s*\)?",
    re.IGNORECASE,
)

IGNORE_PREFIXES = (
    "patient", "doctor", "dr.", "age", "sex", "gender", "date", "time", "lab ",
    "sample", "collected", "reported", "address", "phone", "mobile", "id ",
    "ref.", "uhid", "bill", "page ", "test name", "investigation", "parameter",
)


def _lookup_explanation(test_name: str) -> str:
    lower = test_name.lower()
    for key, explanation in LAB_TEST_GLOSSARY.items():
        if key in lower:
            return explanation
    return "Ask your healthcare provider how this measurement relates to your overall health and symptoms."


def _parse_numeric(val_str: str) -> Optional[float]:
    cleaned = re.sub(r"[^0-9\.]", "", val_str or "")
    try:
        return float(cleaned) if cleaned else None
    except ValueError:
        return None


def _clean_test_name(raw: str) -> str:
    name = re.sub(r"\s+", " ", raw).strip(" :-•|")
    return name


def parse_lab_text(raw_text: str) -> List[Dict[str, Any]]:
    results: List[Dict[str, Any]] = []
    seen = set()

    for line in raw_text.splitlines():
        stripped = line.strip()
        if len(stripped) < 5 or stripped.lower().startswith(IGNORE_PREFIXES):
            continue

        matched = False

        m = LINE_PATTERN_RANGE.match(stripped)
        if m:
            name = _clean_test_name(m.group(1))
            val_text = m.group(2).replace(" ", "")
            unit = (m.group(3) or "").strip()
            ref_low = float(m.group(4))
            ref_high = float(m.group(5))
            val_num = _parse_numeric(val_text)
            if name and val_num is not None and ref_low <= ref_high:
                key = name.lower()
                if key not in seen:
                    seen.add(key)
                    status = "normal"
                    if val_num < ref_low:
                        status = "low"
                    elif val_num > ref_high:
                        status = "high"
                    results.append({
                        "test_name": name,
                        "value_text": val_text,
                        "value_numeric": val_num,
                        "unit": unit,
                        "reference_range": f"{ref_low:g} - {ref_high:g}",
                        "ref_low": ref_low,
                        "ref_high": ref_high,
                        "status": status,
                        "explanation": _lookup_explanation(name),
                    })
                    matched = True

        if not matched:
            m = LINE_PATTERN_LT.match(stripped)
            if m:
                name = _clean_test_name(m.group(1))
                val_text = m.group(2)
                unit = (m.group(3) or "").strip()
                ref_high = float(m.group(5))
                val_num = _parse_numeric(val_text)
                if name and val_num is not None and name.lower() not in seen:
                    seen.add(name.lower())
                    status = "high" if val_num >= ref_high else "normal"
                    results.append({
                        "test_name": name,
                        "value_text": val_text,
                        "value_numeric": val_num,
                        "unit": unit,
                        "reference_range": f"< {ref_high:g}",
                        "ref_low": None,
                        "ref_high": ref_high,
                        "status": status,
                        "explanation": _lookup_explanation(name),
                    })
                    matched = True

        if not matched:
            m = LINE_PATTERN_GT.match(stripped)
            if m:
                name = _clean_test_name(m.group(1))
                val_text = m.group(2)
                unit = (m.group(3) or "").strip()
                ref_low = float(m.group(5))
                val_num = _parse_numeric(val_text)
                if name and val_num is not None and name.lower() not in seen:
                    seen.add(name.lower())
                    status = "low" if val_num <= ref_low else "normal"
                    results.append({
                        "test_name": name,
                        "value_text": val_text,
                        "value_numeric": val_num,
                        "unit": unit,
                        "reference_range": f"> {ref_low:g}",
                        "ref_low": ref_low,
                        "ref_high": None,
                        "status": status,
                        "explanation": _lookup_explanation(name),
                    })
                    matched = True

        if not matched:
            m = LINE_PATTERN_COMPACT.match(stripped)
            if m:
                name = _clean_test_name(m.group(1))
                val_text = m.group(2)
                unit = (m.group(3) or "").strip()
                ref_low = float(m.group(4)) if m.group(4) else None
                ref_high = float(m.group(5)) if m.group(5) else None
                val_num = _parse_numeric(val_text)
                if name and val_num is not None and name.lower() not in seen and len(name) >= 2:
                    seen.add(name.lower())
                    if ref_low is not None and ref_high is not None and ref_low <= ref_high:
                        status = "low" if val_num < ref_low else ("high" if val_num > ref_high else "normal")
                        ref_str = f"{ref_low:g} - {ref_high:g}"
                    else:
                        status = "unknown"
                        ref_str = "Not detected"
                    results.append({
                        "test_name": name,
                        "value_text": val_text,
                        "value_numeric": val_num,
                        "unit": unit,
                        "reference_range": ref_str,
                        "ref_low": ref_low,
                        "ref_high": ref_high,
                        "status": status,
                        "explanation": _lookup_explanation(name),
                    })

    return results


def generate_summary(results: List[Dict[str, Any]]) -> Tuple[str, int]:
    if not results:
        return (
            "No structured laboratory test rows were automatically detected. "
            "Please review the extracted text or add/verify test values manually, and always consult a qualified healthcare professional.",
            0,
        )

    flagged = [r for r in results if r["status"] in {"low", "high"}]
    normal = [r for r in results if r["status"] == "normal"]
    unknown = [r for r in results if r["status"] == "unknown"]

    parts = [f"Automated scan detected {len(results)} test item(s): {len(normal)} within stated reference range(s)"]
    if flagged:
        flagged_labels = ", ".join(f"{r['test_name']} ({r['status'].upper()})" for r in flagged[:6])
        parts.append(f"{len(flagged)} outside the stated range ({flagged_labels})")
    if unknown:
        parts.append(f"{len(unknown)} without a detected reference range")

    summary = ", ".join(parts) + ". "
    if flagged:
        summary += (
            "Values outside the laboratory's printed range do not confirm a diagnosis on their own — "
            "please discuss these items with your doctor, who can interpret them alongside your medical history. "
        )
    else:
        summary += "All detected values with reference ranges appear within the laboratory's stated bounds. "
    summary += "Automated OCR extraction and interpretation may contain errors and must be verified against the original report."
    return summary, len(flagged)
