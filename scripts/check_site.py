from html.parser import HTMLParser
import json
from pathlib import Path
import re
import sys
import subprocess
import tempfile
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
        if 'id="ia"' not in source or 'src="./ai.js"' not in source or 'src="./images.js"' not in source:
            fail("painel.html: AI Studio section or AI modules are missing")
            return False
        if "window.kairvexiaAIContext" not in source:
            fail("painel.html: AI product context bridge is missing")
            return False
        if "authenticated: !!currentUser?.id" not in source:
            fail("painel.html: AI must be available to every authenticated account")
            return False
        if "window.kairvexiaBulkInsertProducts" not in source or "user_id:operationUserId" not in source:
            fail("painel.html: bulk import must bind rows to the authenticated UID")
            return False
        if "resetProductForm();" not in source or "async function handleSession(session)" not in source:
            fail("painel.html: the product editor must reset when the active account changes")
            return False
        if "await handleSession(null);" not in source:
            fail("painel.html: logout must run the shared account cleanup path")
            return False
        if "catch(queryError)" not in source or "Falha de conexão ao carregar produtos:" not in source:
            fail("painel.html: unexpected catalog query failures must be handled without leaving stale UI")
            return False
        if "productsLoadedForUserId!==operationUserId" not in source or "existingKeys.has(duplicateKey)" not in source:
            fail("painel.html: bulk imports must recheck catalog readiness and duplicates at commit time")
            return False
        if "const operationUserId=currentUser.id" not in source or '.eq("user_id",operationUserId)' not in source:
            fail("painel.html: product writes must remain bound to the account that started the operation")
            return False
        if "products: currentUser?.id ? products.map" not in source:
            fail("painel.html: AI must receive only the active account's loaded products")
            return False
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


def check_inline_scripts(path):
    source = path.read_text(encoding="utf-8")
    pattern = re.compile(r"<script\b([^>]*)>([\s\S]*?)</script\s*>", re.IGNORECASE)
    for index, match in enumerate(pattern.finditer(source), start=1):
        attributes, script = match.group(1), match.group(2)
        if re.search(r"\bsrc\s*=", attributes, re.IGNORECASE):
            continue
        if re.search(r"application/ld\+json", attributes, re.IGNORECASE) or not script.strip():
            continue
        temp_path = None
        try:
            with tempfile.NamedTemporaryFile(mode="w", suffix=".js", encoding="utf-8", delete=False) as handle:
                handle.write(script)
                temp_path = handle.name
            result = subprocess.run(["node", "--check", temp_path], capture_output=True, text=True)
            if result.returncode:
                return fail(f"{path.name}: inline script {index} has a syntax error: {result.stderr.strip()}")
        finally:
            if temp_path:
                Path(temp_path).unlink(missing_ok=True)
    print(f"PASS: inline JavaScript in {path.name}")
    return True



def check_external_scripts():
    scripts = (
        "ai.js", "images.js", "campaigns.js", "reports.js",
        "catalog-tools.js", "qr.js", "sales.js", "pwa.js", "sw.js"
    )
    for script_name in scripts:
        script_path = ROOT / script_name
        if not script_path.is_file():
            return fail(f"Missing required JavaScript file: {script_name}")
        result = subprocess.run(
            ["node", "--check", "--input-type=module"],
            input=script_path.read_text(encoding="utf-8"),
            capture_output=True,
            text=True,
        )
        if result.returncode:
            return fail(f"{script_name}: JavaScript syntax error: {result.stderr.strip()}")
    print("PASS: external JavaScript syntax checks")
    return True


def check_node_project():
    package_path = ROOT / "package.json"
    lock_path = ROOT / "package-lock.json"
    if not package_path.is_file() or not lock_path.is_file():
        return fail("package.json and package-lock.json are required")
    try:
        package = json.loads(package_path.read_text(encoding="utf-8"))
        lock = json.loads(lock_path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as error:
        return fail(f"Invalid npm project metadata: {error}")
    root_package = lock.get("packages", {}).get("")
    if lock.get("lockfileVersion") != 3 or not isinstance(root_package, dict):
        return fail("package-lock.json must be a valid npm lockfile v3")
    for section in ("dependencies", "devDependencies"):
        if package.get(section, {}) != root_package.get(section, {}):
            return fail(f"package-lock.json root {section} do not match package.json")
    if package.get("engines", {}) != root_package.get("engines", {}):
        return fail("package-lock.json root engines do not match package.json")
    if package.get("packageManager") != "npm@11.21.3":
        return fail("package.json must pin npm@11.21.3")
    scripts = package.get("scripts", {})
    if not all(name in scripts for name in ("prepare:native", "check:js", "test", "verify")):
        return fail("package.json is missing required developer verification scripts")
    for workflow_name in (".github/workflows/android-lite.yml", ".github/workflows/site-check.yml"):
        workflow = ROOT / workflow_name
        if not workflow.is_file() or "npm ci" not in workflow.read_text(encoding="utf-8"):
            return fail(f"{workflow_name}: CI must install from package-lock.json with npm ci")
    print("PASS: npm lockfile, scripts and CI installation")
    return True


def main():
    if not check_node_project():
        return 1
    all_source = "\\n".join(path.read_text(encoding="utf-8") for path in HTML_FILES if path.exists())
    if re.search(r"service_role|sb_secret_", all_source, re.IGNORECASE):
        fail("A Supabase secret/service-role key pattern was found in public HTML.")
        return 1

    ai_script = ROOT / "ai.js"
    if not ai_script.is_file():
        fail("Missing required file: ai.js")
        return 1
    ai_source = ai_script.read_text(encoding="utf-8")
    if "onnx-community/Qwen2.5-0.5B-Instruct" not in ai_source or "dtype: \"q4\"" not in ai_source:
        fail("ai.js: expected pinned local model configuration is missing")
        return 1
    if 'window.addEventListener("kairvexia:account-changed"' not in ai_source or "generationToken++" not in ai_source or "requestToken !== generationToken" not in ai_source:
        fail("ai.js: account changes must clear prior output and discard stale generation results")
        return 1
    image_script = ROOT / "images.js"
    if not image_script.is_file():
        fail("Missing required file: images.js")
        return 1
    image_source = image_script.read_text(encoding="utf-8")
    if 'window.addEventListener("kairvexia:account-changed"' not in image_source or "generationToken++" not in image_source or "requestToken !== generationToken" not in image_source:
        fail("images.js: account changes must clear prior images and discard stale generation results")
        return 1
    for required in ("@huggingface/diffusers@0.0.1-preview.2", "prism-ml/bonsai-image-ternary-4B-mlx-2bit", "checkAvailability", "pipeline.dispose()", "No Android, teste primeiro a compatibilidade WebGPU.", "checkImageCompatibility", "enable_model_cpu_offload"):
        if required not in image_source:
            fail(f"images.js: missing required image-generation configuration: {required}")
            return 1
    if re.search(r"service_role|sb_secret_|sk-[A-Za-z0-9]{20,}", image_source, re.IGNORECASE):
        fail("A provider or Supabase secret key pattern was found in images.js.")
        return 1
    if re.search(r"service_role|sb_secret_|sk-[A-Za-z0-9]{20,}", ai_source, re.IGNORECASE):
        fail("A provider or Supabase secret key pattern was found in ai.js.")
        return 1
    reports_script = ROOT / "reports.js"
    if not reports_script.is_file():
        fail("Missing required JavaScript file: reports.js")
        return 1
    reports_source = reports_script.read_text(encoding="utf-8")
    for required in ("kairvexiaReportScenarios:", "commissionPerSale", "salesForTarget", "exportReportScenarios"):
        if required not in reports_source:
            fail(f"reports.js: missing commission simulator feature: {required}")
            return 1
    catalog_script = ROOT / "catalog-tools.js"
    if not catalog_script.is_file():
        fail("Missing required JavaScript file: catalog-tools.js")
        return 1
    catalog_source = catalog_script.read_text(encoding="utf-8")
    for required in ("parseCatalogFile", "exportCatalog", "importCatalog", "catalogCsvFile"):
        if required not in catalog_source:
            fail(f"catalog-tools.js: missing CSV catalog feature: {required}")
            return 1
    if '"kairvexiaCampaigns:"+ctx.userId' not in (ROOT / "campaigns.js").read_text(encoding="utf-8"):
        fail("campaigns.js: campaign storage must be scoped to the authenticated UID")
        return 1
    campaigns_source = (ROOT / "campaigns.js").read_text(encoding="utf-8")
    if "generationToken=++state.generationToken" not in campaigns_source or "if(state.generationToken===generationToken)" not in campaigns_source:
        fail("campaigns.js: AI generation must be invalidated safely when the account changes")
        return 1
    if not all(f'$c("{field}").value=""' in campaigns_source for field in ("contentProduct", "contentExtra", "contentCampaignDate")):
        fail("campaigns.js: account changes must clear the previous account's campaign form")
        return 1
    if '"kairvexiaReportScenarios:"+ctx.userId' not in reports_source:
        fail("reports.js: report scenarios must be scoped to the authenticated UID")
        return 1
    if not all(f'$r("{field}").value=""' in reports_source for field in ("reportProduct", "reportProductName", "reportPrice", "reportRate", "reportSales", "reportTarget")):
        fail("reports.js: report inputs must be cleared when the account changes")
        return 1

    if "generation: 0" not in catalog_source or "const generation=catalogCsvState.generation" not in catalog_source:
        fail("catalog-tools.js: CSV generation token must start at zero and guard imports")
        return 1
    if r"if(/^\s*[=+\-@]/.test(text))" not in reports_source:
        fail("reports.js: CSV exports must neutralize spreadsheet formulas")
        return 1
    panel_source = (ROOT / "painel.html").read_text(encoding="utf-8")
    if "function appearanceStorageKey()" not in panel_source or '"kairvexiaStudioAppearance:"+context.userId' not in panel_source:
        fail("painel.html: local appearance settings must be scoped to the authenticated account")
        return False
    if "function appearanceMediaKey()" not in panel_source or '"background:"+context.userId' not in panel_source:
        fail("painel.html: custom background media must be scoped to the authenticated account")
        return False
    if "const requestedUserId=currentUser.id" not in panel_source or "if(currentUser?.id!==requestedUserId)return;" not in panel_source:
        fail("painel.html: cloud appearance loads must be discarded after account switches")
        return False
    if "let productSaveToken = 0;" not in panel_source or "productSaveToken===saveToken" not in panel_source:
        fail("painel.html: stale product saves must not unlock a newer account form")
        return 1
    if "generation!==catalogCsvState.generation" not in catalog_source or "catalogCsvState.generation++" not in catalog_source:
        fail("catalog-tools.js: asynchronous CSV reads must be discarded after an account change")
        return 1
    if 'window.addEventListener("kairvexia:account-changed"' not in catalog_source:
        fail("catalog-tools.js: pending CSV imports must be cleared when the account changes")
        return 1
    qr_script = ROOT / "qr.js"
    qr_source = qr_script.read_text(encoding="utf-8")
    if 'window.addEventListener("kairvexia:account-changed", closeModal)' not in qr_source or "if (activeUrl !== target) return;" not in qr_source:
        fail("qr.js: QR previews must close and discard stale work when the account changes")
        return 1

    sales_script = ROOT / "sales.js"
    if not sales_script.is_file():
        fail("Missing required JavaScript file: sales.js")
        return 1
    sales_source = sales_script.read_text(encoding="utf-8")
    for required in ("kairvexiaSalesLedger:", "Aguardando aprovação", "Liberado para saque", "Recebido", "exportSales", "kairvexia:account-changed"):
        if required not in sales_source:
            fail(f"sales.js: missing sales ledger feature or account isolation guard: {required}")
            return 1
    if 'data-section="vendas"' not in panel_source or 'id="salesEntryForm"' not in panel_source or 'id="overviewSalesCommission"' not in panel_source:
        fail("painel.html: sales balance area or overview summary is missing")
        return 1
    if 'src="./sales.js"' not in panel_source:
        fail("painel.html: sales ledger module is not loaded")
        return 1

    for script_name in ("ai.js", "images.js", "campaigns.js", "reports.js", "catalog-tools.js", "qr.js", "sales.js", "pwa.js", "sw.js"):
        script_path = ROOT / script_name
        if not script_path.is_file():
            fail(f"Missing required JavaScript file: {script_name}")
            return 1

    service_worker = ROOT / "sw.js"
    service_worker_source = service_worker.read_text(encoding="utf-8")
    for script_name in ("campaigns.js", "reports.js", "catalog-tools.js", "qr.js", "sales.js"):
        if f'"./{script_name}"' not in service_worker_source or f'endsWith("/{script_name}")' not in service_worker_source:
            fail(f"sw.js: offline cache is missing a panel module: {script_name}")
            return 1

    native_prepare = ROOT / "scripts" / "prepare-native.mjs"
    if not native_prepare.is_file():
        fail("Missing Android asset preparation script: scripts/prepare-native.mjs")
        return 1
    native_source = native_prepare.read_text(encoding="utf-8")
    for script_name in ("campaigns.js", "reports.js", "catalog-tools.js", "qr.js", "sales.js"):
        if f'"{script_name}"' not in native_source:
            fail(f"Android web bundle is missing a panel module: {script_name}")
            return 1

    results = [check_html(path) for path in HTML_FILES]
    inline_results = [check_inline_scripts(path) for path in HTML_FILES]
    external_scripts_ok = check_external_scripts()
    if all(results) and all(inline_results) and external_scripts_ok:
        print("PASS: static site checks completed.")
        return 0
    return 1


if __name__ == "__main__":
    sys.exit(main())
