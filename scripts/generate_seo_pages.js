const fs = require('fs');
const path = require('path');

const coursesData = JSON.parse(fs.readFileSync(path.join(__dirname, 'data/courses.json'), 'utf8'));
const locationsData = JSON.parse(fs.readFileSync(path.join(__dirname, 'data/locations.json'), 'utf8'));
const templateContent = fs.readFileSync(path.join(__dirname, 'templates/course_location_template.html'), 'utf8');

const outputDir = path.join(__dirname, '../frontend/courses');
const sitemapFile = path.join(__dirname, '../frontend/sitemap-local-seo.xml');
const sitemapIndexFile = path.join(__dirname, '../frontend/sitemap_index.xml');

console.log(`Starting generation for ${coursesData.length} courses x ${locationsData.length} locations...`);

const generatedUrls = [];
let count = 0;
const today = new Date().toISOString().split('T')[0];

coursesData.forEach(course => {
  locationsData.forEach((location, locIdx) => {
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

    // TASK 1: Fix "Best Best" title bug
    const cleanCourseName = course.name.trim();
    const metaTitle = /^best\s/i.test(cleanCourseName)
      ? `${cleanCourseName} in ${location.name}, ${location.city} | SSSAM Academy`
      : `Best ${cleanCourseName} in ${location.name}, ${location.city} | SSSAM Academy`;

    const metaDescription = `Join ${course.name} in ${location.name}, ${location.city} at SSSAM Academy. Hands-on practical projects, ISO certification & 100% job placement assistance.`;
    const metaKeywords = `${course.name} in ${location.name}, ${course.name} ${location.city}, computer institute in ${location.name}, coding institute near ${location.name}, ${course.name} training ${location.city}, ${course.name} fees in ${location.name}, best IT institute ${location.city}`;
    const heroSubtitle = `Advance your professional career with the ${course.name} at SSSAM Academy. Specially tailored for students and working professionals from ${location.name} (${location.city}), featuring hands-on live projects, industry-standard toolchains, and 100% placement support.`;

    // TASK 1 & 3: Dynamic Location-Specific Overview & Delivery Mode Notice
    const isGurugram = location.city.toLowerCase() === 'gurugram' || (location.slug && location.slug.includes('gurugram'));
    const isNCR = ['delhi', 'noida', 'greater noida', 'faridabad', 'ghaziabad'].includes(location.city.toLowerCase());
    const landmark = location.nearestLandmark || location.landmark || 'central commercial landmarks';
    const commuteEst = location.commuteEstimate || location.commute || 'convenient transit access';
    const localHub = location.localHubHighlight || location.localContext || 'students and working professionals';

    let courseOverview = '';
    let deliveryNotice = '';

    const pattern = locIdx % 5;

    if (pattern === 0) {
      // Pattern 0: Landmark & Geography First
      if (isGurugram) {
        courseOverview = `Conveniently situated near ${landmark}, SSSAM Academy's central facility in Old DLF Colony provides immersive ${cleanCourseName} training. Tailored for ${localHub}, this program focuses on real-world development toolchains, hands-on coding, and corporate mentorship. Learners from ${location.name} benefit from ${commuteEst}, with dedicated workstation labs and direct placement scheduling across Gurugram tech parks.`;
        deliveryNotice = `In-person classroom batches and high-speed workstation labs available daily at Sector 14 Gurugram, plus live interactive online backup.`;
      } else if (isNCR) {
        courseOverview = `Conveniently accessible near ${landmark}, SSSAM Academy’s ${cleanCourseName} provides a high-impact learning launchpad for residents in ${location.name} (${location.city}). Designed specifically for ${localHub}, our curriculum bridges practical industry tools with production projects. Candidates can reach our Sector 14 Gurugram center (${commuteEst}) for weekend project sprints, or participate in live interactive online batches with daily mentor support.`;
        deliveryNotice = `Live interactive online batches with recorded portal access, plus full access to our Sector 14 Gurugram physical lab (${commuteEst}).`;
      } else {
        courseOverview = `Centered around ${landmark} in ${location.city}, this ${cleanCourseName} enables ambitious learners to master high-demand skills without the burden of relocating. Structured for ${localHub}, instruction is delivered via interactive live virtual classrooms and collaborative code reviews. While physical labs are in Sector 14, Gurugram (${commuteEst}), ${location.city} students participate remotely and connect directly into Delhi NCR corporate hiring pipelines.`;
        deliveryNotice = `100% Instructor-led live online virtual batches with 1-on-1 mentor code reviews, digital study resources, and direct Delhi NCR placement support.`;
      }
    } else if (pattern === 1) {
      // Pattern 1: Audience & Local Community First
      if (isGurugram) {
        courseOverview = `For ${localHub} around ${landmark}, mastering ${cleanCourseName} at SSSAM Academy opens immediate pathways into Millennium City's tech ecosystem. Training is hosted at our M24 Old DLF Colony facility, featuring intensive live capstone projects and personalized code reviews. Residents from ${location.name} take advantage of ${commuteEst} to work directly on high-speed workstation labs with senior industry instructors.`;
        deliveryNotice = `In-person classroom batches and high-speed workstation labs available daily at Sector 14 Gurugram, plus live interactive online backup.`;
      } else if (isNCR) {
        courseOverview = `For ${localHub} based in ${location.name} (${location.city}) near ${landmark}, this ${cleanCourseName} delivers the practical edge required in today's job market. SSSAM Academy emphasizes industry-standard workflows, comprehensive portfolio development, and interview coaching. Learners take advantage of ${commuteEst} for in-person Saturday-Sunday project labs at Sector 14 Gurugram, alongside flexible weekday evening online sessions.`;
        deliveryNotice = `Live interactive online batches with recorded portal access, plus full access to our Sector 14 Gurugram physical lab (${commuteEst}).`;
      } else {
        courseOverview = `For ${localHub} in ${location.city} residing near ${landmark}, SSSAM Academy provides complete ${cleanCourseName} training through daily live virtual cohorts. The curriculum is built around real-world industry case studies, portfolio repositories, and structured mentor doubt sessions. Because physical classrooms are located in Sector 14, Gurugram (${commuteEst}), regional students learn remotely while gaining full access to our placement drives.`;
        deliveryNotice = `100% Instructor-led live online virtual batches with 1-on-1 mentor code reviews, digital study resources, and direct Delhi NCR placement support.`;
      }
    } else if (pattern === 2) {
      // Pattern 2: Commute & Transit Accessibility First
      if (isGurugram) {
        courseOverview = `Located within ${commuteEst}, students and professionals in ${location.name} near ${landmark} can easily access SSSAM Academy's premier ${cleanCourseName}. Specifically tailored for ${localHub}, our Old DLF Colony campus offers daily practical lab practice, production software stacks, and direct hiring connect with Gurugram MNCs.`;
        deliveryNotice = `In-person classroom batches and high-speed workstation labs available daily at Sector 14 Gurugram, plus live interactive online backup.`;
      } else if (isNCR) {
        courseOverview = `Conveniently accessible via ${commuteEst}, students and professionals in ${location.name} (${location.city}) near ${landmark} can easily master SSSAM Academy’s premier ${cleanCourseName}. Specifically designed for ${localHub}, this course combines practical classroom lab accelerators at our Sector 14 Gurugram facility with interactive online cohorts to ensure every learner builds a job-ready portfolio.`;
        deliveryNotice = `Live interactive online batches with recorded portal access, plus full access to our Sector 14 Gurugram physical lab (${commuteEst}).`;
      } else {
        courseOverview = `For learners situated near ${landmark} in ${location.city} (${commuteEst}), SSSAM Academy delivers its complete ${cleanCourseName} via instructor-led live virtual cohorts. Tailored for ${localHub}, the program combines real-time screen sharing, cloud sandbox labs, and dedicated placement support from our central Delhi NCR corporate network.`;
        deliveryNotice = `100% Instructor-led live online virtual batches with 1-on-1 mentor code reviews, digital study resources, and direct Delhi NCR placement support.`;
      }
    } else if (pattern === 3) {
      // Pattern 3: Industry Demand & Market Need First
      if (isGurugram) {
        courseOverview = `As corporate enterprises across Millennium City demand job-ready talent, SSSAM Academy delivers industry-aligned ${cleanCourseName} training to ${location.name} learners near ${landmark}. Geared towards ${localHub}, our Old DLF Colony center offers hands-on project sprints, modern toolchains, and ${commuteEst} with dedicated placement assistance.`;
        deliveryNotice = `In-person classroom batches and high-speed workstation labs available daily at Sector 14 Gurugram, plus live interactive online backup.`;
      } else if (isNCR) {
        courseOverview = `As corporate enterprises across Delhi NCR accelerate hiring for specialized roles, SSSAM Academy brings comprehensive ${cleanCourseName} training to ${location.name}, ${location.city}. Serving ${localHub} adjacent to ${landmark}, our program focuses on enterprise tools and portfolio building. Learners leverage ${commuteEst} to attend weekend workstation labs in Sector 14 Gurugram or join weekday interactive online sessions.`;
        deliveryNotice = `Live interactive online batches with recorded portal access, plus full access to our Sector 14 Gurugram physical lab (${commuteEst}).`;
      } else {
        courseOverview = `As demand for certified specialists expands nationwide, SSSAM Academy brings its acclaimed ${cleanCourseName} to ${location.city} aspirants based near ${landmark}. Ideal for ${localHub}, the course offers live interactive virtual sessions, GitHub project reviews, and career counseling. With physical labs based in Sector 14, Gurugram (${commuteEst}), learners enjoy full remote flexibility backed by active Delhi NCR hiring tie-ups.`;
        deliveryNotice = `100% Instructor-led live online virtual batches with 1-on-1 mentor code reviews, digital study resources, and direct Delhi NCR placement support.`;
      }
    } else {
      // Pattern 4: Direct Career Launch & Practical Execution First
      if (isGurugram) {
        courseOverview = `Build job-ready expertise in ${cleanCourseName} directly at SSSAM Academy's central Gurugram campus, situated in Old DLF Colony close to ${landmark}. Designed for ${localHub}, this course combines immersive coding assignments with direct mentor feedback. Candidates from ${location.name} enjoy ${commuteEst}, gaining immediate access to in-person workstation labs and corporate interview drives.`;
        deliveryNotice = `In-person classroom batches and high-speed workstation labs available daily at Sector 14 Gurugram, plus live interactive online backup.`;
      } else if (isNCR) {
        courseOverview = `Build job-ready expertise in ${cleanCourseName} with SSSAM Academy’s tailored program for learners in ${location.name} (${location.city}), situated near ${landmark}. Tailored for ${localHub}, the curriculum emphasizes practical code repositories, real-world deployment, and interview preparation. Students benefit from ${commuteEst} to access our Sector 14 Gurugram workstation labs on weekends, complemented by daily interactive live online cohorts.`;
        deliveryNotice = `Live interactive online batches with recorded portal access, plus full access to our Sector 14 Gurugram physical lab (${commuteEst}).`;
      } else {
        courseOverview = `Build job-ready expertise in ${cleanCourseName} from the convenience of ${location.city}, with specialized training for candidates near ${landmark}. Tailored for ${localHub}, the program provides live mentor-led sessions, comprehensive study notes, and portfolio guidance. Although our physical facility is in Sector 14, Gurugram (${commuteEst}), students learn through live virtual cohorts and participate in active Delhi NCR placement pipelines.`;
        deliveryNotice = `100% Instructor-led live online virtual batches with 1-on-1 mentor code reviews, digital study resources, and direct Delhi NCR placement support.`;
      }
    }

    const localContext = location.localContext || `${location.name} is an important commercial and educational center in ${location.city} with high demand for job-ready tech professionals.`;
    const commuteInfo = location.commute || `Easily accessible via local transit and metro connectivity to our Sector 14 Gurugram campus, or via interactive live online batches.`;
    const nearestMetro = location.nearestMetro || `${location.name} Station / Central Transit`;
    const jobMarket = location.jobMarket || `Leading MNCs, technology startups, and corporate consulting enterprises across Delhi NCR.`;

    // Build 4 dynamic FAQs: 3 course-specific + 1 location-specific
    const pageFaqs = [
      ...(course.faqs || [
        {
          question: `What are the eligibility requirements for the ${cleanCourseName}?`,
          answer: `There are no strict prerequisites. This course starts from foundational principles, making it accessible for beginners, college students, and working professionals looking to upskill.`
        },
        {
          question: `What practical projects will I build during the ${cleanCourseName}?`,
          answer: `You will build industry-grade capstone projects complete with code repositories, live deployment, and documentation that you can showcase during technical interviews.`
        },
        {
          question: `What career support and job roles are available after completing ${cleanCourseName}?`,
          answer: `SSSAM Academy provides 100% dedicated placement support, resume optimization, LinkedIn branding, and direct interview scheduling with top employers across Delhi NCR.`
        }
      ]),
      {
        question: `How can students from ${location.name}, ${location.city} attend ${cleanCourseName} classes?`,
        answer: location.localFaq || `Students from ${location.name} can choose between physical classroom batches at our Sector 14 Gurugram center or live interactive online batches with recorded sessions and 1-on-1 mentor doubt resolution.`
      }
    ];

    const faqsHtml = pageFaqs.map(faq => `
        <details class="faq-item" style="margin-bottom: 15px; padding: 18px 22px; border-radius: 10px; border: 1px solid rgba(0,0,0,0.1); background: var(--card-bg, #fff);">
          <summary style="font-weight: 600; font-size: 1.05rem; cursor: pointer; color: var(--text-color, #2d3748);">
            ${faq.question}
          </summary>
          <p style="margin-top: 12px; line-height: 1.7; color: #718096;">
            ${faq.answer}
          </p>
        </details>`).join('\n');

    const faqSchemaJson = JSON.stringify({
      "@context": "https://schema.org",
      "@type": "FAQPage",
      "mainEntity": pageFaqs.map(faq => ({
        "@type": "Question",
        "name": faq.question,
        "acceptedAnswer": {
          "@type": "Answer",
          "text": faq.answer
        }
      }))
    }, null, 2);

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
      .replace(/\{\{COURSE_OVERVIEW\}\}/g, courseOverview)
      .replace(/\{\{DELIVERY_MODE_NOTICE\}\}/g, deliveryNotice)
      .replace(/\{\{LOCAL_CONTEXT\}\}/g, localContext)
      .replace(/\{\{COMMUTE_INFO\}\}/g, commuteInfo)
      .replace(/\{\{NEAREST_METRO\}\}/g, nearestMetro)
      .replace(/\{\{JOB_MARKET\}\}/g, jobMarket)
      .replace(/\{\{FAQS_HTML\}\}/g, faqsHtml)
      .replace(/\{\{FAQ_SCHEMA_JSON\}\}/g, faqSchemaJson)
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
