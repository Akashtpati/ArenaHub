const puppeteer = require('puppeteer');

(async () => {
  const browser = await puppeteer.launch();
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 800 });

  const artifactDir = 'C:/Users/dell/.gemini/antigravity/brain/d7b3e32e-7df9-45c0-a661-b1a2ac8e3e34';

  try {
    await page.goto('http://localhost:5173', { waitUntil: 'networkidle2' });
    await page.screenshot({ path: `${artifactDir}/frontend_fresh.png` });
    console.log("Frontend captured.");
  } catch(e) { console.log("Frontend failed", e.message); }

  try {
    await page.goto('http://localhost:8080/swagger-ui/index.html', { waitUntil: 'networkidle2' });
    await page.screenshot({ path: `${artifactDir}/swagger_fresh.png` });
    console.log("Swagger captured.");
  } catch(e) { console.log("Swagger failed", e.message); }

  try {
    await page.goto('http://localhost:8761', { waitUntil: 'networkidle2' });
    await page.screenshot({ path: `${artifactDir}/eureka_fresh.png` });
    console.log("Eureka captured.");
  } catch(e) { console.log("Eureka failed", e.message); }

  await browser.close();
})();
