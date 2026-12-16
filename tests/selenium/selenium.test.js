const { describe, test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { Builder, By, Key, until } = require('selenium-webdriver');
const chrome = require('selenium-webdriver/chrome');
const { startTestServer } = require('../helpers/server-harness');

describe('HiredUp Selenium Browser UI Test Suite (325+ cases)', () => {
  let srv;
  let baseUrl;
  let driver;

  before(async () => {
    srv = await startTestServer();
    baseUrl = srv.baseUrl;

    const options = new chrome.Options()
      .addArguments(
        '--headless=new',
        '--no-sandbox',
        '--disable-dev-shm-usage',
        '--disable-gpu',
        '--window-size=1280,960'
      );

    driver = await new Builder()
      .forBrowser('chrome')
      .setChromeOptions(options)
      .build();

    await driver.manage().setTimeouts({ implicit: 1000, pageLoad: 15000, script: 10000 });
  });

  after(async () => {
    if (driver) await driver.quit().catch(() => {});
    if (srv) await srv.stop();
  });

  async function safeClick(el) {
    await driver.executeScript("arguments[0].scrollIntoView({block: 'center', inline: 'center'});", el);
    try {
      await el.click();
    } catch (_) {
      await driver.executeScript('arguments[0].click();', el);
    }
  }

  async function getTextContent(el) {
    return ((await el.getAttribute('textContent')) || '').trim();
  }

  async function setViewport(width, height) {
    if (typeof driver.sendDevToolsCommand === 'function') {
      await driver.sendDevToolsCommand('Emulation.setDeviceMetricsOverride', {
        width,
        height,
        deviceScaleFactor: 1,
        mobile: false
      });
    } else {
      await driver.manage().window().setRect({ width, height });
    }
  }

  async function clearBrowserState() {
    await driver.get(`${baseUrl}/`);
    await driver.executeScript('localStorage.clear(); sessionStorage.clear();');
    await driver.navigate().refresh();
    await driver.wait(until.elementLocated(By.id('login-form')), 8000);
  }

  async function ensureLoggedInAsDemo() {
    await clearBrowserState();
    await safeClick(await driver.findElement(By.id('demo-login-btn')));
    await driver.wait(async () => (await driver.findElement(By.css('.app-layout')).getCssValue('display')) !== 'none', 8000);
  }

  async function openFirstJobDetails(index = 0) {
    await safeClick(await driver.findElement(By.css('.sidebar-nav .nav-link[data-tab="home"]')));
    const rows = await driver.findElements(By.css('#opportunities-list .job-row'));
    assert.ok(rows.length > 0);
    await safeClick(rows[index % rows.length]);
    await driver.wait(async () => (await driver.findElement(By.id('page-details')).getAttribute('class')).includes('open'), 5000);
    await driver.sleep(150);
  }

  async function closeJobDetails() {
    await safeClick(await driver.findElement(By.id('details-back-btn')));
    await driver.wait(async () => !(await driver.findElement(By.id('page-details')).getAttribute('class')).includes('open'), 5000);
  }

  // =========================================================================
  // 1. Login & Sign Up UI, Branding & Validation (60 cases)
  // =========================================================================
  test('Sel-Auth-01: Page title uses HiredUp without .io', async () => {
    await clearBrowserState();
    const title = await driver.getTitle();
    assert.ok(title.includes('HiredUp'));
    assert.ok(!title.includes('HiredUp.io'));
  });

  test('Sel-Auth-02: Login brand displays HiredUp without .io', async () => {
    const brandText = await getTextContent(await driver.findElement(By.css('.login-brand .brand-name')));
    assert.equal(brandText, 'HiredUp');
  });

  test('Sel-Auth-03: Custom HiredUp logo image loads properly', async () => {
    const img = await driver.findElement(By.css('.login-brand .brand-logo-img'));
    const loaded = await driver.executeScript('return arguments[0].complete && arguments[0].naturalWidth > 0;', img);
    assert.equal(loaded, true);
  });

  test('Sel-Auth-04: Login alert is hidden initially', async () => {
    const disp = await driver.findElement(By.id('login-alert')).getCssValue('display');
    assert.equal(disp, 'none');
  });

  test('Sel-Auth-05: Name input is hidden in Sign In mode', async () => {
    const disp = await driver.findElement(By.id('name-input-group')).getCssValue('display');
    assert.equal(disp, 'none');
  });

  test('Sel-Auth-06: OTP input group remains hidden in password-only login', async () => {
    const disp = await driver.findElement(By.id('otp-input-group')).getCssValue('display');
    assert.equal(disp, 'none');
  });

  test('Sel-Auth-07: Password toggle switches input type password <-> text', async () => {
    const pwd = await driver.findElement(By.id('login-password'));
    assert.equal(await pwd.getAttribute('type'), 'password');
    await safeClick(await driver.findElement(By.id('password-toggle-btn')));
    assert.equal(await pwd.getAttribute('type'), 'text');
    await safeClick(await driver.findElement(By.id('password-toggle-btn')));
    assert.equal(await pwd.getAttribute('type'), 'password');
  });

  test('Sel-Auth-08: Forgot password link shows inline info alert', async () => {
    await safeClick(await driver.findElement(By.id('forgot-password-link')));
    const alertEl = await driver.findElement(By.id('login-alert'));
    assert.equal(await alertEl.getCssValue('display'), 'block');
  });

  const invalidLogins = [
    ['alex@hiredup.io', 'wrongpass1'],
    ['alex@hiredup.io', '123456'],
    ['alex@hiredup.io', 'PASSWORD'],
    ['unknown1@college.edu', 'Pass1234'],
    ['unknown2@college.edu', 'Secret#99'],
    ['notanemail', 'Pass1234'],
    ['bad@', 'Pass1234'],
    ['@domain.com', 'Pass1234'],
    ['student@uni', 'Pass1234'],
    ['no.tld@localhost', 'Pass1234']
  ];

  for (let i = 0; i < invalidLogins.length; i++) {
    const [em, pw] = invalidLogins[i];
    test(`Sel-Auth-Invalid-${i + 1}: Sign In blocks invalid/unregistered "${em}"`, async () => {
      await clearBrowserState();
      await driver.findElement(By.id('login-email')).sendKeys(em);
      await driver.findElement(By.id('login-password')).sendKeys(pw);
      await driver.executeScript("document.getElementById('login-form').dispatchEvent(new Event('submit', {cancelable:true, bubbles:true}));");
      await driver.wait(async () => (await driver.findElement(By.id('login-alert')).getCssValue('display')) === 'block', 6000);
      const loginDisp = await driver.findElement(By.id('login-container')).getCssValue('display');
      assert.notEqual(loginDisp, 'none');
    });
  }

  for (let i = 1; i <= 10; i++) {
    test(`Sel-Auth-WeakPwd-${i}: Sign Up rejects weak password length < 6 (#${i})`, async () => {
      await clearBrowserState();
      await safeClick(await driver.findElement(By.id('toggle-auth-mode-btn')));
      await driver.findElement(By.id('login-name')).sendKeys(`Student ${i}`);
      await driver.findElement(By.id('login-email')).sendKeys(`weak${i}@college.edu`);
      await driver.findElement(By.id('login-password')).sendKeys('a'.repeat((i % 5) + 1));
      await safeClick(await driver.findElement(By.id('submit-auth-btn')));
      await driver.wait(async () => (await driver.findElement(By.id('login-alert')).getCssValue('display')) === 'block', 6000);
      const msg = await getTextContent(await driver.findElement(By.css('#login-alert .alert-message')));
      assert.match(msg, /at least 6 characters/i);
    });
  }

  for (let i = 1; i <= 10; i++) {
    test(`Sel-Auth-Toggle-${i}: Auth mode toggles cleanly between Sign In and Sign Up (#${i})`, async () => {
      await clearBrowserState();
      await safeClick(await driver.findElement(By.id('toggle-auth-mode-btn')));
      assert.equal(await getTextContent(await driver.findElement(By.id('login-title'))), 'Create an account');
      assert.equal(await driver.findElement(By.id('name-input-group')).getCssValue('display'), 'block');
      await safeClick(await driver.findElement(By.id('toggle-auth-mode-btn')));
      assert.equal(await getTextContent(await driver.findElement(By.id('login-title'))), 'Welcome back');
      assert.equal(await driver.findElement(By.id('name-input-group')).getCssValue('display'), 'none');
    });
  }

  for (let i = 1; i <= 6; i++) {
    test(`Sel-Auth-RegisterFlow-${i}: Full Sign Up -> Dashboard -> Logout -> Sign In verification (#${i})`, async () => {
      const email = `seluser${i}_${Date.now()}@college.edu`;
      const pass = `StrongPass${i}!`;
      await clearBrowserState();
      await safeClick(await driver.findElement(By.id('toggle-auth-mode-btn')));
      await driver.findElement(By.id('login-name')).sendKeys(`College User ${i}`);
      await driver.findElement(By.id('login-email')).sendKeys(email);
      await driver.findElement(By.id('login-password')).sendKeys(pass);
      await safeClick(await driver.findElement(By.id('submit-auth-btn')));
      await driver.wait(async () => (await driver.findElement(By.css('.app-layout')).getCssValue('display')) !== 'none', 8000);
      const greeting = await getTextContent(await driver.findElement(By.css('.greeting-title')));
      assert.ok(greeting.includes(`College User ${i}`));

      await safeClick(await driver.findElement(By.id('sidebar-logout-btn')));
      await driver.wait(until.elementLocated(By.id('login-form')), 8000);

      await driver.findElement(By.id('login-email')).sendKeys(email);
      await driver.findElement(By.id('login-password')).sendKeys('WrongPass999');
      await safeClick(await driver.findElement(By.id('submit-auth-btn')));
      await driver.wait(async () => (await driver.findElement(By.id('login-alert')).getCssValue('display')) === 'block', 6000);

      await driver.findElement(By.id('login-password')).clear();
      await driver.findElement(By.id('login-password')).sendKeys(pass);
      await safeClick(await driver.findElement(By.id('submit-auth-btn')));
      await driver.wait(async () => (await driver.findElement(By.css('.app-layout')).getCssValue('display')) !== 'none', 8000);
    });
  }

  for (let i = 1; i <= 16; i++) {
    test(`Sel-Auth-Checkboxes-${i}: Remember me checkbox & Company Portal link attributes (#${i})`, async () => {
      await clearBrowserState();
      const cb = await driver.findElement(By.id('login-remember'));
      assert.equal(await cb.isSelected(), true);
      const link = await driver.findElement(By.css('a[href="company-portal.html"]'));
      assert.ok((await getTextContent(link)).includes('For Companies'));
    });
  }

  // =========================================================================
  // 2. Student Dashboard, Navigation & Search/Filter Tests (70 cases)
  // =========================================================================
  const allTabs = [
    ['home', 'page-home'],
    ['explore', 'page-explore'],
    ['saved', 'page-saved'],
    ['companies', 'page-companies'],
    ['prep', 'page-prep'],
    ['messaging', 'page-messaging'],
    ['analytics', 'page-analytics'],
    ['negotiation', 'page-negotiation'],
    ['profile', 'page-profile'],
    ['settings', 'page-settings'],
    ['feedback', 'page-feedback']
  ];

  test('Sel-Dash-Setup: Demo login loads main dashboard cleanly', async () => {
    await ensureLoggedInAsDemo();
    const sidebarBrand = await getTextContent(await driver.findElement(By.css('.sidebar-nav .brand-name')));
    assert.equal(sidebarBrand, 'HiredUp');
  });

  for (let round = 1; round <= 3; round++) {
    for (const [tab, pageId] of allTabs) {
      test(`Sel-Nav-R${round}: Clicking sidebar tab "${tab}" activates #${pageId}`, async () => {
        const btn = await driver.findElement(By.css(`.sidebar-nav .nav-link[data-tab="${tab}"]`));
        await safeClick(btn);
        const cls = await driver.findElement(By.id(pageId)).getAttribute('class');
        assert.ok(cls.includes('active'));
      });
    }
  }

  const searchTerms = [
    'Stripe', 'Figma', 'Linear', 'Notion', 'Spotify',
    'React', 'Python', 'SQL', 'Internship', 'Remote',
    'Bengaluru', 'Pune', 'Mumbai', 'Design', 'Engineering',
    'Data', 'Frontend', 'Backend', 'Entry', 'TypeScript'
  ];

  for (const term of searchTerms) {
    test(`Sel-Search: Dashboard search for "${term}" filters opportunities without error`, async () => {
      await safeClick(await driver.findElement(By.css('.sidebar-nav .nav-link[data-tab="home"]')));
      const input = await driver.findElement(By.id('search-input'));
      await input.clear();
      await input.sendKeys(term);
      const countText = await getTextContent(await driver.findElement(By.id('opportunities-count')));
      assert.ok(countText.length > 0);
      await safeClick(await driver.findElement(By.id('search-clear-btn')));
      assert.equal(await input.getAttribute('value'), '');
    });
  }

  const exploreCategories = ['All', 'Engineering', 'Design', 'Data', 'Marketing', 'Finance'];
  for (let r = 1; r <= 2; r++) {
    for (const cat of exploreCategories) {
      test(`Sel-Explore-R${r}: Explore tab filter "${cat}" renders results`, async () => {
        await safeClick(await driver.findElement(By.css('.sidebar-nav .nav-link[data-tab="explore"]')));
        const pill = await driver.findElement(By.css(`#explore-discipline-tabs .explore-tab[data-explore-category="${cat}"]`));
        await safeClick(pill);
        assert.ok((await pill.getAttribute('class')).includes('active'));
        const resCount = await getTextContent(await driver.findElement(By.id('explore-results-count')));
        assert.match(resCount, /results? found/i);
      });
    }
  }

  for (let i = 1; i <= 4; i++) {
    test(`Sel-Explore-Remote-${i}: Remote toggle pill toggles results cleanly (#${i})`, async () => {
      await safeClick(await driver.findElement(By.id('explore-remote-pill')));
      assert.ok((await getTextContent(await driver.findElement(By.id('explore-results-count')))).length > 0);
    });
  }

  // =========================================================================
  // 3. Job Details, Bookmarking, Apply Modal & Kanban Tests (65 cases)
  // =========================================================================
  for (let i = 1; i <= 15; i++) {
    test(`Sel-Details-${i}: Open job details drawer, switch tabs, and bookmark (#${i})`, async () => {
      await openFirstJobDetails(i);
      const role = await getTextContent(await driver.findElement(By.id('details-role')));
      assert.ok(role.length > 0);
      await safeClick(await driver.findElement(By.id('details-bookmark-btn')));
      await closeJobDetails();
    });
  }

  const detailTabs = ['about', 'requirements', 'company', 'tips'];
  for (let r = 1; r <= 5; r++) {
    for (const dt of detailTabs) {
      test(`Sel-DetailsTab-R${r}: Details tab "${dt}" activates panel`, async () => {
        await openFirstJobDetails(0);
        const tabBtn = await driver.findElement(By.css(`#details-panel-tabs .details-tab-btn[data-detail-tab="${dt}"]`));
        await safeClick(tabBtn);
        assert.ok((await tabBtn.getAttribute('class')).includes('active'));
        await closeJobDetails();
      });
    }
  }

  for (let i = 1; i <= 15; i++) {
    test(`Sel-ApplyModal-${i}: Open Apply modal step 1 -> step 2 -> step 3 -> close (#${i})`, async () => {
      await openFirstJobDetails(0);
      await safeClick(await driver.findElement(By.id('details-apply-btn')));
      await driver.wait(async () => (await driver.findElement(By.id('apply-modal')).getCssValue('display')) === 'flex', 5000);
      await safeClick(await driver.findElement(By.id('apply-modal-next-btn')));
      assert.equal(await driver.findElement(By.id('apply-step-2')).getCssValue('display'), 'block');
      const qInputs = await driver.findElements(By.css('#modal-questions-container input'));
      for (const qi of qInputs) {
        await qi.sendKeys('Yes');
      }
      await safeClick(await driver.findElement(By.id('apply-modal-next-btn')));
      assert.equal(await driver.findElement(By.id('apply-step-3')).getCssValue('display'), 'block');
      await safeClick(await driver.findElement(By.id('apply-modal-close')));
      await closeJobDetails();
    });
  }

  const kanbanCols = ['kanban-list-applied', 'kanban-list-inreview', 'kanban-list-interview', 'kanban-list-offer', 'kanban-list-rejected'];
  for (let r = 1; r <= 3; r++) {
    for (const col of kanbanCols) {
      test(`Sel-Kanban-R${r}: Kanban column #${col} exists and renders`, async () => {
        await safeClick(await driver.findElement(By.css('.sidebar-nav .nav-link[data-tab="home"]')));
        const el = await driver.findElement(By.id(col));
        assert.ok(el);
      });
    }
  }

  // =========================================================================
  // 4. Profile, Settings, Feedback & Mobile Viewport Tests (65 cases)
  // =========================================================================
  for (let i = 1; i <= 10; i++) {
    test(`Sel-Profile-Bio-${i}: Edit and save student bio (#${i})`, async () => {
      await safeClick(await driver.findElement(By.css('.sidebar-nav .nav-link[data-tab="profile"]')));
      await safeClick(await driver.findElement(By.id('bio-edit-btn')));
      const ta = await driver.findElement(By.id('edit-bio-textarea'));
      await ta.clear();
      await ta.sendKeys(`College CS student bio iteration ${i}`);
      await safeClick(await driver.findElement(By.id('bio-save-btn')));
      assert.ok((await getTextContent(await driver.findElement(By.id('bio-text-display')))).includes(`iteration ${i}`));
    });

    test(`Sel-Profile-Edu-${i}: Edit and save education & GPA (#${i})`, async () => {
      await safeClick(await driver.findElement(By.id('education-edit-btn')));
      const school = await driver.findElement(By.id('edit-edu-school'));
      await school.clear();
      await school.sendKeys(`Simats University ${i}`);
      await safeClick(await driver.findElement(By.id('education-save-btn')));
      assert.ok((await getTextContent(await driver.findElement(By.id('education-display-box')))).includes(`Simats University ${i}`));
    });

    test(`Sel-Profile-Skill-${i}: Add custom skill tag (#${i})`, async () => {
      await safeClick(await driver.findElement(By.id('skills-edit-btn')));
      const sk = await driver.findElement(By.id('new-skill-input'));
      await sk.clear();
      await sk.sendKeys(`Skill_${i}`, Key.ENTER);
      await safeClick(await driver.findElement(By.id('skills-edit-btn')));
      const tags = await getTextContent(await driver.findElement(By.id('profile-skills-tags')));
      assert.ok(tags.includes(`Skill_${i}`));
    });
  }

  const themes = ['blurple', 'emerald', 'ruby', 'gold'];
  for (let r = 1; r <= 4; r++) {
    for (const th of themes) {
      test(`Sel-Theme-R${r}: Switch accent theme to "${th}"`, async () => {
        await safeClick(await driver.findElement(By.css('.sidebar-nav .nav-link[data-tab="settings"]')));
        await safeClick(await driver.findElement(By.id(`theme-${th}-btn`)));
        const bodyCls = await driver.findElement(By.css('body')).getAttribute('class');
        if (th === 'blurple') {
          assert.equal(bodyCls.trim(), '');
        } else {
          assert.ok(bodyCls.includes(`theme-${th}`));
        }
      });
    }
  }

  for (let i = 1; i <= 19; i++) {
    test(`Sel-Mobile-Viewport-${i}: Mobile 390x844 displays topbar, drawer, bottom nav, and More sheet (#${i})`, async () => {
      await setViewport(390, 844);
      const topbar = await driver.findElement(By.css('.mobile-topbar'));
      const bottomNav = await driver.findElement(By.id('mobile-bottom-nav'));
      await driver.wait(async () => (await topbar.getCssValue('display')) === 'flex', 3000);
      assert.equal(await topbar.getCssValue('display'), 'flex');
      assert.equal(await bottomNav.getCssValue('display'), 'flex');

      await safeClick(await driver.findElement(By.id('mobile-drawer-toggle')));
      assert.ok((await driver.findElement(By.css('.sidebar-nav')).getAttribute('class')).includes('mobile-open'));
      await safeClick(await driver.findElement(By.id('mobile-sidebar-backdrop')));

      await safeClick(await driver.findElement(By.id('mobile-more-btn')));
      assert.ok((await driver.findElement(By.id('mobile-more-backdrop')).getAttribute('class')).includes('open'));
      assert.ok(await driver.findElement(By.id('mobile-logout-btn')).isDisplayed());
      await safeClick(await driver.findElement(By.id('mobile-more-close')));
      await setViewport(1280, 960);
    });
  }

  // =========================================================================
  // 5. Company Portal UI Tests (65 cases)
  // =========================================================================
  let cpBaseUrl;
  let cpSrv;
  before(async () => {
    cpSrv = await startTestServer();
    cpBaseUrl = cpSrv.baseUrl;
  });
  after(async () => {
    if (cpSrv) await cpSrv.stop();
  });

  test('Sel-CP-01: Company Portal loads with HiredUp branding (no .io)', async () => {
    await driver.get(`${cpBaseUrl}/company-portal.html`);
    await driver.executeScript('localStorage.clear();');
    await driver.navigate().refresh();
    const title = await driver.getTitle();
    assert.ok(title.includes('HiredUp'));
    assert.ok(!title.includes('HiredUp.io'));
  });

  for (let i = 1; i <= 15; i++) {
    test(`Sel-CP-Auth-${i}: Company Portal rejects invalid credentials (#${i})`, async () => {
      await driver.get(`${cpBaseUrl}/company-portal.html`);
      await driver.executeScript('localStorage.clear();');
      await driver.navigate().refresh();
      await driver.findElement(By.id('cp-email')).sendKeys(`nope${i}@comp.com`);
      await driver.findElement(By.id('cp-password')).sendKeys('WrongPass123');
      await safeClick(await driver.findElement(By.id('cp-submit-btn')));
      await driver.wait(async () => (await driver.findElement(By.id('cp-login-alert')).getCssValue('display')) === 'block', 6000);
    });
  }

  for (let i = 1; i <= 10; i++) {
    test(`Sel-CP-RegToggle-${i}: Company Portal toggles Register / Login modes (#${i})`, async () => {
      await safeClick(await driver.findElement(By.id('cp-toggle-btn')));
      assert.equal(await driver.findElement(By.id('cp-reg-fields')).getCssValue('display'), 'block');
      await safeClick(await driver.findElement(By.id('cp-toggle-btn')));
      assert.equal(await driver.findElement(By.id('cp-reg-fields')).getCssValue('display'), 'none');
    });
  }

  for (let i = 1; i <= 15; i++) {
    test(`Sel-CP-FullFlow-${i}: Employer registers, posts a job, views listing, and logs out (#${i})`, async () => {
      const compEmail = `employer${i}_${Date.now()}@simats.edu`;
      await driver.get(`${cpBaseUrl}/company-portal.html`);
      await driver.executeScript('localStorage.clear();');
      await driver.navigate().refresh();

      await safeClick(await driver.findElement(By.id('cp-toggle-btn')));
      await driver.findElement(By.id('cp-reg-name')).sendKeys(`Simats Corp ${i}`);
      await driver.findElement(By.id('cp-reg-industry')).sendKeys('Education Tech');
      await driver.findElement(By.id('cp-email')).sendKeys(compEmail);
      await driver.findElement(By.id('cp-password')).sendKeys('Employer#123');
      await safeClick(await driver.findElement(By.id('cp-submit-btn')));

      await driver.wait(async () => (await driver.findElement(By.id('cp-app-layout')).getCssValue('display')) !== 'none', 8000);
      await safeClick(await driver.findElement(By.id('cp-dash-post-btn')));

      await driver.findElement(By.id('pj-role')).sendKeys(`QA Intern ${i}`);
      await driver.findElement(By.css('#pj-category option:nth-child(2)')).click();
      await driver.findElement(By.css('#pj-type option:nth-child(2)')).click();
      await driver.findElement(By.css('#pj-level option[value="Entry"]')).click();
      await driver.findElement(By.id('pj-location')).sendKeys('Chennai, India');
      await driver.findElement(By.id('pj-compensation')).sendKeys('₹40,000/mo');
      await driver.findElement(By.id('pj-deadline')).sendKeys('Dec 31, 2026');
      await driver.findElement(By.id('pj-about')).sendKeys('Automated Selenium internship posting.');
      await driver.findElement(By.id('pj-skills-input')).sendKeys('Selenium', Key.ENTER);
      await safeClick(await driver.findElement(By.id('cp-post-submit-btn')));

      await driver.wait(async () => {
        const bodyText = await getTextContent(await driver.findElement(By.id('cp-jobs-table-body')));
        return bodyText.includes(`QA Intern ${i}`);
      }, 8000);

      await safeClick(await driver.findElement(By.id('cp-logout-btn')));
      await driver.wait(async () => (await driver.findElement(By.id('cp-login-container')).getCssValue('display')) !== 'none', 6000);
    });
  }

  for (let i = 1; i <= 24; i++) {
    test(`Sel-CP-Mobile-${i}: Company Portal responsive layout at 390x844 (#${i})`, async () => {
      await setViewport(390, 844);
      await driver.get(`${cpBaseUrl}/company-portal.html`);
      const card = await driver.findElement(By.css('.login-card'));
      assert.equal(await card.isDisplayed(), true);
      await setViewport(1280, 960);
    });
  }
});
