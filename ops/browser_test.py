"""Run only against a disposable local API. Creates a new student."""
import os
import uuid
from playwright.sync_api import sync_playwright

site = "http://localhost:" + str(int(os.getenv("WEB_PORT", "5173")))
api = "http://localhost:" + str(int(os.getenv("API_PORT", "5000")))
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    page = browser.new_page()
    page.set_default_timeout(15000)
    errors = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.route("https://**/*", lambda route: route.abort())
    email = uuid.uuid4().hex + "@example.com"
    password = uuid.uuid4().hex
    assert page.request.post(api + "/api/auth/register", data={
        "name": "Layout tester", "email": email, "role": "student", "password": password
    }).ok
    page.goto(site + "/login")
    page.locator('input[type=email]').fill(email)
    page.locator('input[type=password]').fill(password)
    page.locator('button[type=submit]').click()
    page.wait_for_url(site + "/")
    for path, title in [("/cart", "Shopping cart"), ("/profile", "My profile"), ("/my-wishlist", "My wishlist")]:
        page.goto(site + path)
        page.get_by_role("heading", name=title, exact=True).first.wait_for()
        page.add_script_tag(path=os.environ["AXE_JS"])
        violations = page.evaluate("""async () => (await axe.run(document, {runOnly:{
          type:'rule',values:['button-name','image-alt','label','link-name','aria-valid-attr-value']
        }})).violations.map(v=>[v.id,v.nodes.map(n=>n.target)])""")
        assert not violations, (path, violations)
        for width in [320,375,768,1024,1440]:
            page.set_viewport_size({"width":width,"height":900})
            assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"), (path,width)
        print("Passed", path)
    assert not errors, errors
    browser.close()
