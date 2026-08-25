const fs = require('fs');
const path = require('path');

const coursesData = JSON.parse(fs.readFileSync(path.join(__dirname, 'data/courses.json'), 'utf8'));
const locationsData = JSON.parse(fs.readFileSync(path.join(__dirname, 'data/locations.json'), 'utf8'));
const templateContent = fs.readFileSync(path.join(__dirname, 'templates/course_location_template.html'), 'utf8');

const outputDir = path.join(__dirname, '../courses');
const sitemapFile = path.join(__dirname, '../sitemap-local-seo.xml');
const sitemapIndexFile = path.join(__dirname, '../sitemap_index.xml');

console.log(`Starting generation for ${coursesData.length} courses x ${locationsData.length} locations...`);

const generatedUrls = [];
let count = 0;
const today = new Date().toISOString().split('T')[0];

coursesData.forEach(course => {
  locationsData.forEach(location => {
    const fileName = `${course.rawSlug}-course-in-${location.slug}.html`;
    const filePath = path.join(outputDir, fileName);
    const canonicalUrl = `https://sssamacademy.com/courses/${fileName}`;

    // Get 8-12 nearby locations for internal linking
    let nearby = locationsData.filter(l => l.slug !== location.slug && l.city === location.city);
    if (nearby.length < 8) {
      // Add other NCR / North India locations if same city has fewer
      const others = locationsData.filter(l => l.slug !== location.slug && l.city !== location.city);
      nearby = nearby.concat(others.slice(0, 10 - nearby.length));
    } else {
      nearby = nearby.slice(0, 10);
    }

    const nearbyLinksHtml = nearby.map(nLoc => {
      return `<a href="/courses/${course.rawSlug}-course-in-${nLoc.slug}.html" class="nearby-link-pill"><i class="fas fa-map-marker-alt" style="color:#e0a730; margin-right:6px;"></i>${course.name} in ${nLoc.name}</a>`;
    }).join('\n          ');

    // Build modules HTML
    const modulesHtml = (course.modules || []).map((m, idx) => {
      return `
        <div class="accordion-item" style="border: 1px solid rgba(0,0,0,0.1); border-radius: 8px; margin-bottom: 12px; overflow: hidden; background: var(--card-bg, #fff);">
          <button class="accordion-header" type="button" style="width: 100%; text-align: left; padding: 16px 20px; font-weight: 600; font-size: 1.05rem; background: transparent; border: none; cursor: pointer; display: flex; justify-content: space-between; align-items: center; color: var(--text-color, #2d3748);">
            <span>${m.title}</span>
            <i class="fas fa-chevron-down" style="font-size: 0.85rem; color: #e0a730;"></i>
          </button>
          <div class="accordion-content" style="max-height: 0; overflow: hidden; transition: max-height 0.3s ease; padding: 0 20px;">
            <p style="padding-bottom: 16px; margin: 0; color: #718096; line-height: 1.6; font-size: 0.95rem;">${m.content}</p>
          </div>
        </div>`;
    }).join('\n');

    const metaTitle = `Best ${course.name} in ${location.name}, ${location.city} | SSSAM Academy`;
    const metaDescription = `Join ${course.name} in ${location.name}, ${location.city} at SSSAM Academy. Hands-on practical projects, ISO certification & 100% job placement assistance.`;
    const metaKeywords = `${course.name} in ${location.name}, ${course.name} ${location.city}, computer institute in ${location.name}, coding institute near ${location.name}, ${course.name} training ${location.city}, ${course.name} fees in ${location.name}, best IT institute ${location.city}`;
    const heroSubtitle = `Start your professional journey with the ${course.name} at SSSAM Academy, catering to students and working professionals from ${location.name}, ${location.city}. Get comprehensive hands-on training, industry live projects, and 100% job placement support.`;

    let html = templateContent
      .replace(/\{\{META_TITLE\}\}/g, metaTitle)
      .replace(/\{\{META_DESCRIPTION\}\}/g, metaDescription)
      .replace(/\{\{META_KEYWORDS\}\}/g, metaKeywords)
      .replace(/\{\{CANONICAL_URL\}\}/g, canonicalUrl)
      .replace(/\{\{PAGE_FILENAME\}\}/g, fileName)
      .replace(/\{\{REGION_CODE\}\}/g, location.regionCode)
      .replace(/\{\{LOCATION_NAME\}\}/g, location.name)
      .replace(/\{\{CITY_NAME\}\}/g, location.city)
      .replace(/\{\{STATE_NAME\}\}/g, location.state)
      .replace(/\{\{PINCODE\}\}/g, location.pincode)
      .replace(/\{\{GEO_COORDS\}\}/g, location.geo)
      .replace(/\{\{COURSE_NAME\}\}/g, course.name)
      .replace(/\{\{COURSE_DURATION\}\}/g, course.duration)
      .replace(/\{\{COURSE_IMAGE\}\}/g, course.image)
      .replace(/\{\{HERO_SUBTITLE\}\}/g, heroSubtitle)
      .replace(/\{\{SYLLABUS_MODULES\}\}/g, modulesHtml)
      .replace(/\{\{NEARBY_LOCATION_LINKS\}\}/g, nearbyLinksHtml);

    fs.writeFileSync(filePath, html, 'utf8');
    generatedUrls.push(canonicalUrl);
    count++;
  });
});

console.log(`Generated ${count} localized course landing pages.`);

// Write Sitemap XML (Chunked for SEO efficiency)
console.log("Generating sitemap-local-seo.xml...");
let sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n`;
generatedUrls.forEach(url => {
  sitemapXml += `  <url>\n    <loc>${url}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>0.8</priority>\n  </url>\n`;
});
sitemapXml += `</urlset>\n`;
fs.writeFileSync(sitemapFile, sitemapXml, 'utf8');
console.log(`Saved sitemap with ${generatedUrls.length} URLs to ${sitemapFile}`);

// Generate sitemap_index.xml for Google Search Console
const sitemapIndexXml = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <sitemap>
    <loc>https://sssamacademy.com/sitemap.xml</loc>
    <lastmod>${today}</lastmod>
  </sitemap>
  <sitemap>
    <loc>https://sssamacademy.com/sitemap-local-seo.xml</loc>
    <lastmod>${today}</lastmod>
  </sitemap>
</sitemapindex>
`;
fs.writeFileSync(sitemapIndexFile, sitemapIndexXml, 'utf8');
console.log(`Saved sitemap_index.xml to ${sitemapIndexFile}`);
