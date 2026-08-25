const fs = require('fs');
const path = require('path');

const coursesDir = path.join(__dirname, '../frontend/courses');
const outputFile = path.join(__dirname, 'data/courses.json');

const files = fs.readdirSync(coursesDir).filter(f => f.endsWith('.html') && !f.includes('-in-delhi-') && !f.includes('-sector-'));

console.log(`Found ${files.length} existing course brochure files.`);

const courses = [];

files.forEach(file => {
  const content = fs.readFileSync(path.join(coursesDir, file), 'utf8');
  
  // Extract course slug base
  // e.g. python-course-in-gurugram.html -> python-course
  // e.g. aws-cloud-course-gurugram.html -> aws-cloud-course
  let baseSlug = file.replace(/\.html$/, '')
                     .replace(/-in-gurugram$/, '')
                     .replace(/-gurugram$/, '')
                     .replace(/-course$/, '')
                     .replace(/-in-gurgaon$/, '')
                     .replace(/-gurgaon$/, '');
  
  // Extract Title
  let titleMatch = content.match(/<title>([^<]+)<\/title>/i);
  let title = titleMatch ? titleMatch[1].replace(/\|.*$/i, '').replace(/in Gurugram.*$/i, '').trim() : baseSlug.replace(/-/g, ' ');
  
  // Extract Heading 1
  let h1Match = content.match(/<h1[^>]*>([^<]+)<\/h1>/i);
  let courseName = h1Match ? h1Match[1].replace(/in Gurugram.*$/i, '').replace(/Course.*$/i, '').trim() : title;
  if (!courseName) courseName = title;
  
  // Format clean course name
  if (!courseName.toLowerCase().includes('course') && !courseName.toLowerCase().includes('training')) {
    courseName = courseName + ' Course';
  }

  // Extract Hero Image
  let imgMatch = content.match(/<div class="hero-split-image"[^>]*>[\s\S]*?<img src="([^"]+)"/i) ||
                 content.match(/<img[^>]+src="([^"]+courses\/[^"]+)"/i);
  let image = imgMatch ? imgMatch[1].replace(/^\.\.\//, '') : 'assets/courses/python-fullstack.webp';
  if (image.startsWith('/')) image = image.slice(1);

  // Extract Hero Subtitle / Overview
  let subtitleMatch = content.match(/<p class="hero-subtitle"[^>]*>([\s\S]*?)<\/p>/i);
  let overview = subtitleMatch ? subtitleMatch[1].replace(/in Gurugram/gi, '').replace(/in Old DLF Sector 14/gi, '').trim() : '';

  // Extract Syllabus Modules
  let modules = [];
  let moduleRegex = /<div class="accordion-item"[\s\S]*?<button class="accordion-header"[^>]*>([\s\S]*?)<\/button>[\s\S]*?<div class="accordion-content"[^>]*>([\s\S]*?)<\/div>/gi;
  let mMatch;
  while ((mMatch = moduleRegex.exec(content)) !== null) {
    let modTitle = mMatch[1].replace(/<[^>]+>/g, '').trim();
    let modContent = mMatch[2].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    if (modTitle && modContent) {
      modules.push({ title: modTitle, content: modContent });
    }
  }

  if (modules.length === 0) {
    // Default curriculum fallback if course had alternate markup
    modules = [
      { title: "Module 1: Fundamentals & Core Concepts", content: `Introduction to ${courseName}, essential principles, development environment setup, and fundamental architecture.` },
      { title: "Module 2: Practical Implementation & Labs", content: "Hands-on coding exercises, real-world scenario handling, and deep dive into industry-standard tools." },
      { title: "Module 3: Advanced Topics & Optimization", content: "Advanced techniques, performance optimization, best practices, security considerations, and enterprise patterns." },
      { title: "Module 4: Capstone Live Industry Project", content: "End-to-end live capstone project development, portfolio creation, interview Q&A, and certification exam preparation." }
    ];
  }

  // Determine Category
  let category = "Software & IT Training";
  let slugLower = baseSlug.toLowerCase();
  if (slugLower.includes('data') || slugLower.includes('ai') || slugLower.includes('ml') || slugLower.includes('power-bi') || slugLower.includes('sql') || slugLower.includes('analytics')) {
    category = "Data Science & AI";
  } else if (slugLower.includes('cloud') || slugLower.includes('aws') || slugLower.includes('azure') || slugLower.includes('devops') || slugLower.includes('cyber') || slugLower.includes('ethical') || slugLower.includes('linux') || slugLower.includes('ccna')) {
    category = "Cloud & Cyber Security";
  } else if (slugLower.includes('marketing') || slugLower.includes('seo') || slugLower.includes('graphic') || slugLower.includes('ui-ux') || slugLower.includes('video')) {
    category = "Design & Digital Marketing";
  } else if (slugLower.includes('tally') || slugLower.includes('excel') || slugLower.includes('mis') || slugLower.includes('basic') || slugLower.includes('adca') || slugLower.includes('sap')) {
    category = "Accounting & Office Productivity";
  } else {
    category = "Programming & Web Development";
  }

  courses.push({
    slug: baseSlug + '-course',
    rawSlug: baseSlug,
    name: courseName.trim(),
    category: category,
    duration: slugLower.includes('fullstack') || slugLower.includes('data-science') || slugLower.includes('adca') ? '6 Months' : '3 Months',
    mode: 'Classroom & Online Live Interactive',
    image: image,
    overview: overview || `Master ${courseName} with comprehensive hands-on training, industry-relevant live projects, expert mentorship, and 100% job placement assistance from SSSAM Academy.`,
    modules: modules.slice(0, 6)
  });
});

fs.writeFileSync(outputFile, JSON.stringify(courses, null, 2));
console.log(`Successfully extracted and compiled ${courses.length} courses into ${outputFile}`);
