from html.parser import HTMLParser
from pathlib import Path
import re
import sys
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
HTML_FILES = (ROOT / "index.html", ROOT / "painel.html")


class SiteParser(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.ids = []
        self.nav_targets = []
        self.section_ids = set()
        self.local_refs = []

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if attrs.get("id"):
            self.ids.append(attrs["id"])
            if tag == "section":
                self.section_ids.add(attrs["id"])
        if attrs.get("data-section"):
            self.nav_targets.append(attrs["data-section"])
        for key in ("href", "src"):
            value = attrs.get(key, "")
            if value:
                self.local_refs.append(value)


def fail(message):
    print(f"FAIL: {message}")
    return False


def check_html(path):
    if not path.is_file():
        return fail(f"Missing required file: {path.relative_to(ROOT)}")
    source = path.read_text(encoding="utf-8")
    parser = SiteParser()
    parser.feed(source)
    parser.close()

    duplicates = sorted({item for item in parser.ids if parser.ids.count(item) > 1})
    if duplicates:
        fail(f"{path.name}: duplicate IDs: {', '.join(duplicates)}")
        return False

    if path.name == "painel.html":
        missing_sections = sorted(set(parser.nav_targets) - parser.section_ids)
        if missing_sections:
            fail(f"painel.html: navigation targets without sections: {', '.join(missing_sections)}")
            return False
        if source.count("db.auth.onAuthStateChange(") != 1:
            fail("painel.html: expected exactly one Supabase auth state listener")
            return False
        if re.search(r"\.from\(['\"]Products['\"]\)\.select\(['\"]\*['\"]\)", source):
            fail("painel.html: avoid SELECT * for the Products table")
            return False
        if re.search(r"\binnerHTML\b", source):
            fail("painel.html: innerHTML is not allowed for dynamic content")
            return False

    for ref in parser.local_refs:
        parsed = urlsplit(ref)
        if parsed.scheme or parsed.netloc or not parsed.path:
            continue
        target = (path.parent / parsed.path).resolve()
        if not target.exists():
            fail(f"{path.name}: local resource does not exist: {ref}")
            return False
    print(f"PASS: {path.relative_to(ROOT)}")
    return True


def main():
    all_source = "\n".join(path.read_text(encoding="utf-8") for path in HTML_FILES if path.exists())
    if re.search(r"service_role|sb_secret_", all_source, re.IGNORECASE):
        fail("A Supabase secret/service-role key pattern was found in public HTML.")
        return 1

    results = [check_html(path) for path in HTML_FILES]
    if all(results):
        print("PASS: static site checks completed.")
        return 0
    return 1


if __name__ == "__main__":
    sys.exit(main())
