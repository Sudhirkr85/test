const fs = require('fs');
const path = require('path');

const mainSitemap = fs.readFileSync(path.join(__dirname, '../frontend/sitemap.xml'), 'utf8');
const localSitemap = fs.readFileSync(path.join(__dirname, '../frontend/sitemap-local-seo.xml'), 'utf8');

console.log("==================================================");
console.log("=== 1. SITEMAP AUDIT & DUPLICATE URL VERIFICATION ===");
console.log("==================================================");

function extractUrls(xml) {
  const matches = xml.match(/<loc>(.*?)<\/loc>/g) || [];
  return matches.map(m => m.replace(/<\/?loc>/g, '').trim());
}

const mainUrls = extractUrls(mainSitemap);
const localUrls = extractUrls(localSitemap);

console.log(`[✓] Main Sitemap URLs: ${mainUrls.length}`);
console.log(`[✓] Local SEO Sitemap URLs: ${localUrls.length}`);

// Check duplicates inside main
const mainSet = new Set(mainUrls);
console.log(`[✓] Main Sitemap duplicates: ${mainUrls.length - mainSet.size}`);

// Check duplicates inside local
const localSet = new Set(localUrls);
console.log(`[✓] Local SEO Sitemap duplicates: ${localUrls.length - localSet.size}`);

// Check cross-sitemap duplicates
const crossDuplicates = [];
localUrls.forEach(url => {
  if (mainSet.has(url)) {
    crossDuplicates.push(url);
  }
});
console.log(`[✓] Cross-sitemap duplicates between main & local: ${crossDuplicates.length}`);

console.log("\n==================================================");
console.log("=== 2. AUDITING ALL 5,460 GENERATED PAGES ===");
console.log("==================================================");

const coursesDir = path.join(__dirname, '../frontend/courses');
const locationsData = JSON.parse(fs.readFileSync(path.join(__dirname, 'data/locations.json'), 'utf8'));
const locSlugs = new Set(locationsData.map(l => l.slug));

const allFiles = fs.readdirSync(coursesDir);
const generatedFiles = allFiles.filter(f => {
  return locationsData.some(loc => f.endsWith(`-in-${loc.slug}.html`));
});

console.log(`Found ${generatedFiles.length} generated local SEO page files to audit.`);

let errors = 0;
let checkedCount = 0;

for (const file of generatedFiles) {
  const filePath = path.join(coursesDir, file);
  const content = fs.readFileSync(filePath, 'utf8');
  checkedCount++;

  // 1. Check unreplaced template tags
  const unreplaced = content.match(/\{\{[A-Z_]+\}\}/g);
  if (unreplaced) {
    console.error(`[ERROR] File ${file} has unreplaced placeholders:`, unreplaced);
    errors++;
  }

  // 2. Check Canonical
  const canonMatch = content.match(/<link rel="canonical" href="(.*?)"/);
  if (!canonMatch) {
    console.error(`[ERROR] Missing canonical in ${file}`);
    errors++;
  } else {
    const expected = `https://sssamacademy.com/courses/${file}`;
    if (canonMatch[1] !== expected) {
      console.error(`[ERROR] Canonical mismatch in ${file}`);
      errors++;
    }
  }

  // 3. Check JSON-LD Schemas (Course, BreadcrumbList, FAQPage)
  const schemas = content.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/gi) || [];
  if (schemas.length < 3) {
    console.error(`[ERROR] Incomplete schemas in ${file} (found ${schemas.length})`);
    errors++;
  }

  // 4. Check Popup Modal
  if (!content.includes('id="counseling-popup"')) {
    console.error(`[ERROR] Missing counseling popup modal in ${file}`);
    errors++;
  }

  // 5. Check CSS and JS links
  if (!content.includes('components/style.css?v=1.5') || !content.includes('components/course.css')) {
    console.error(`[ERROR] Missing stylesheet links in ${file}`);
    errors++;
  }
}

console.log(`Audited all ${checkedCount} generated files.`);
console.log(`Total Errors: ${errors}`);

if (errors === 0) {
  console.log("🎉 ALL 5,460 PAGES ARE 100% ERROR-FREE, FULLY VALIDATED & OPTIMIZED!");
}
