"""Optional UI test. Start a fresh test server with SEAT_DB=:memory: before running."""
import os
from playwright.sync_api import sync_playwright
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.getenv("CHROME_PATH"))
 p=b.new_page(viewport={'width':1440,'height':1080})
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.set_default_timeout(7500)
 p.goto('http://127.0.0.1:4177')
 p.wait_for_selector('.seat')
 assert p.locator('.seat').count()==96
 first=p.locator('[data-id^=A]:enabled').first
 id=first.get_attribute('data-id')
 first.click()
 p.wait_for_selector('#which:text("'+id+'")')
 p.wait_for_timeout(880)
 p.locator('#look').screenshot(path='previews/Front.png')
 p.click('#expand')
 assert p.locator('.big').count()
 p.keyboard.press('Escape')
 p.click('#play')
 back=p.locator('[data-id^=H]:enabled').last
 other=back.get_attribute('data-id')
 back.click()
 p.wait_for_selector('#which:text("'+other+'")')
 p.wait_for_timeout(870)
 p.locator('#look').screenshot(path='previews/Back.png')
 p.click('#switch button:first-child')
 assert p.inner_text('#which')==id
 p.click('#clear')
 p.wait_for_selector('#checkout:disabled')
 print('PASS camera, expansion, pause and seat comparison')
 for wdt in (360,390,768,1024,1440):
  p.set_viewport_size({'width':wdt,'height':850 if wdt<900 else 1080})
  assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),wdt
 print('PASS five responsive widths')
 p.click('#play')
 p.locator('[data-id^=D]:enabled').nth(4).click()
 p.wait_for_timeout(1000)
 p.screenshot(path='previews/Desktop.png',full_page=True)
 p.click('#checkout');p.click('#confirm');p.wait_for_selector('#print')
 assert 'confirmed' in p.inner_text('#title')
 p.pdf(path='previews/Sample-Ticket.pdf')
 p.click('#close');p.reload();p.wait_for_selector('.seat')
 p.click('#tickets');p.click('[data-ticket]');p.click('#cancel');p.click('#yes')
 p.wait_for_selector('.note:text("No tickets")')
 p.click('#close')
 print('PASS checkout, print, reload, cancellation')
 p.set_viewport_size({'width':390,'height':844})
 p.select_option('#date',index=1)
 p.wait_for_timeout(500)
 p.locator('#times button').last.click()
 p.wait_for_timeout(300)
 p.locator('.seat:enabled').first.click()
 p.wait_for_timeout(1100)
 p.screenshot(path='previews/Mobile.png',full_page=True)
 p.select_option('#date',index=2);p.click('#change')
 p.wait_for_selector('#checkout:disabled')
 assert not errors,errors
 print('PASS mobile date change, seat selection and release')
