const API_BASE = 'https://ivoire.pro/api/v1/site';
const DEFAULT_PK = 'ivp_pk_r6aVuj7PHUiDPBFTWPTGOYDdhKfxFxXlz6cxQMj7';

function escapeHtml(value = '') {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function hasText(val) {
  return typeof val === 'string' && val.trim().length > 0;
}

function isNonEmptyArray(arr) {
  return Array.isArray(arr) && arr.length > 0;
}

function normalizeArray(payload, fallback = []) {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.items)) return payload.items;
  if (Array.isArray(payload?.data)) return payload.data;
  return fallback;
}

function normalizeSocials(rawSocials) {
  if (!rawSocials) return [];
  if (Array.isArray(rawSocials)) {
    return rawSocials
      .map((item) => ({
        network: String(item?.network || item?.name || item?.label || '').trim(),
        url: String(item?.url || item?.link || '').trim(),
      }))
      .filter((item) => hasText(item.url));
  }
  if (typeof rawSocials === 'object') {
    return Object.entries(rawSocials)
      .map(([network, url]) => ({
        network: String(network || '').trim(),
        url: typeof url === 'string' ? url.trim() : String(url?.url || '').trim(),
      }))
      .filter((item) => hasText(item.url));
  }
  return [];
}

function formatPriceFcfa(srv) {
  if (hasText(srv?.price_display)) return srv.price_display.trim();
  if (srv?.price !== undefined && srv?.price !== null && String(srv.price).trim() !== '') {
    const raw = String(srv.price).trim();
    return /fcfa/i.test(raw) ? raw : `${raw} FCFA`;
  }
  return '';
}

async function fetchEndpoint(path, pk) {
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      headers: {
        Authorization: `Bearer ${pk}`,
        Accept: 'application/json',
      },
    });
    if (!res.ok) return null;
    const json = await res.json();
    return json && json.data !== undefined ? json.data : json;
  } catch {
    return null;
  }
}

async function loadIvoireSiteData(pk) {
  const [
    profilePayload,
    servicesData,
    projectsData,
    postsData,
    skillsData,
    experiencesData,
    educationsData,
    certificationsData,
  ] = await Promise.all([
    fetchEndpoint('/profile', pk),
    fetchEndpoint('/services', pk),
    fetchEndpoint('/projects', pk),
    fetchEndpoint('/posts?per_page=6', pk),
    fetchEndpoint('/skills', pk),
    fetchEndpoint('/experiences', pk),
    fetchEndpoint('/educations', pk),
    fetchEndpoint('/certifications', pk),
  ]);

  const rawProfile = profilePayload?.profile || {};
  const rawContact = profilePayload?.contact || {};
  const rawSettings = profilePayload?.settings || {};

  const fullName = hasText(rawProfile.full_name) ? rawProfile.full_name.trim() : 'Naima MÉITÉ';
  const headline = hasText(rawProfile.headline)
    ? rawProfile.headline.trim()
    : 'Prothésiste dentaire / PDG de Signal’Etik';
  const bio = hasText(rawProfile.bio)
    ? rawProfile.bio.trim()
    : 'Parce qu’une bonne commutation est essentielle au bon fonctionnement de tout système, SIGNAL’ETIK vous propose différents outils pour facilite la diffusion de vos informations avec un Support de Communication en aluminium tel que la carte de visite NFC, plaque de porte, chevalet, kakémono, tableau d’affichage, totem et caisson lumineux, etc…. Gadgets tel que le flocage de t-shirt, de casquette, sac cabas, stylos, pins, clé USB, mug. Nous proposons également des agendas personnalisés, calendriers, semainiers, tapis de souris et bien d’autre chose SIGNAL’ETIK dispense également de la Fourniture de bureau, rame de papier, stylo, crayon, trombone, etc. Enfin nous intervenons également dans Evènementiel avec l’organisation de manifestation, de projet artistique, culturel, salon d’exposition.';

  const address = rawProfile.location?.address || rawProfile.location?.city || '';
  const photoUrl = hasText(rawProfile.photo_url)
    ? rawProfile.photo_url.trim()
    : 'https://ivoire.pro/storage/159/01KHK6GX2NHAJ57D4FEEAQ31P9.jpeg';
  const cvUrl = hasText(rawProfile.cv_url) ? rawProfile.cv_url.trim() : '';

  const email = hasText(rawContact.email) ? rawContact.email.trim() : '';
  const phone = hasText(rawContact.phone) ? rawContact.phone.trim() : '';
  const whatsappLink = hasText(rawContact.whatsapp_link) ? rawContact.whatsapp_link.trim() : '';
  const pageUrl = hasText(rawContact.page_url) ? rawContact.page_url.trim() : 'https://naima.ivoire.pro';
  const socials = normalizeSocials(rawContact.socials);
  const accentColor = hasText(rawSettings.accent_color) ? rawSettings.accent_color.trim() : '';

  const services = normalizeArray(servicesData, normalizeArray(profilePayload?.services, []));
  const projects = normalizeArray(projectsData, []);
  const posts = normalizeArray(postsData, []);
  const skills = normalizeArray(skillsData, normalizeArray(profilePayload?.skills, []));
  const experiences = normalizeArray(experiencesData, []);
  const educations = normalizeArray(educationsData, []);
  const certifications = normalizeArray(certificationsData, []);

  return {
    pk,
    profile: { fullName, headline, bio, address, photoUrl, cvUrl, pageUrl, accentColor },
    contact: { email, phone, whatsappLink, socials },
    services,
    projects,
    posts,
    skills,
    experiences,
    educations,
    certifications,
  };
}

function renderLlmsTxt(site) {
  const { profile, contact, services, projects, experiences, educations, certifications, posts } = site;
  const lines = [
    `# ${profile.fullName}`,
    `> ${profile.headline}`,
    '',
    profile.bio,
    '',
    `- URL: ${profile.pageUrl}`,
    ...(hasText(profile.address) ? [`- Localisation: ${profile.address}`] : []),
    ...(hasText(contact.email) ? [`- Email: ${contact.email}`] : []),
    ...(hasText(contact.phone) ? [`- Téléphone: ${contact.phone}`] : []),
    ...(hasText(contact.whatsappLink) ? [`- WhatsApp: ${contact.whatsappLink}`] : []),
  ];

  if (isNonEmptyArray(services)) {
    lines.push('', '## Services & Tarifs');
    for (const s of services) {
      const name = s?.name || s?.title || 'Service';
      const price = formatPriceFcfa(s);
      const desc = s?.description ? ` — ${s.description}` : '';
      lines.push(`- ${name}${price ? ` (${price})` : ''}${desc}`);
    }
  }

  if (isNonEmptyArray(projects)) {
    lines.push('', '## Réalisations');
    for (const p of projects) {
      lines.push(`- ${p?.title || p?.name || 'Projet'}${p?.description ? ` — ${p.description}` : ''}`);
    }
  }

  if (isNonEmptyArray(experiences)) {
    lines.push('', '## Savoir-Faire');
    for (const exp of experiences) {
      const role = exp?.job_title || exp?.title || exp?.role || 'Expérience';
      const company = exp?.company || exp?.organization || '';
      const period = exp?.period || exp?.dates || '';
      lines.push(`- ${role}${company ? ` @ ${company}` : ''}${period ? ` (${period})` : ''}`);
    }
  }

  if (isNonEmptyArray(educations)) {
    lines.push('', '## Formations');
    for (const edu of educations) {
      lines.push(`- ${edu?.degree || edu?.title || edu?.name || 'Formation'}${edu?.school || edu?.institution ? ` — ${edu.school || edu.institution}` : ''}`);
    }
  }

  if (isNonEmptyArray(certifications)) {
    lines.push('', '## Certifications');
    for (const c of certifications) {
      lines.push(`- ${c?.name || c?.title || 'Certification'}${c?.issuer || c?.organization ? ` — ${c.issuer || c.organization}` : ''}`);
    }
  }

  if (isNonEmptyArray(posts)) {
    lines.push('', '## Blog');
    for (const post of posts) {
      lines.push(`- ${post?.title || 'Article'}${post?.url ? `: ${post.url}` : ''}`);
    }
  }

  return lines.join('\n');
}

function renderGabaritHtml(site) {
  const {
    pk,
    profile,
    contact,
    services,
    projects,
    posts,
    skills,
    experiences,
    educations,
    certifications,
  } = site;

  const showServices = isNonEmptyArray(services);
  const showProjects = isNonEmptyArray(projects);
  const showPosts = isNonEmptyArray(posts);
  const showSkills = isNonEmptyArray(skills);
  const showExperiences = isNonEmptyArray(experiences);
  const showEducations = isNonEmptyArray(educations);
  const showCertifications = isNonEmptyArray(certifications);
  const showSocials = isNonEmptyArray(contact.socials);
  const showCv = hasText(profile.cvUrl);
  const showWhatsapp = hasText(contact.whatsappLink);
  const showPhone = hasText(contact.phone);
  const showEmail = hasText(contact.email);
  const showAddress = hasText(profile.address);

  const schemaObj = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: profile.fullName,
    jobTitle: profile.headline,
    description: profile.bio,
    inLanguage: 'fr',
    url: profile.pageUrl,
    image: profile.photoUrl,
  };

  if (showAddress) {
    schemaObj.address = {
      '@type': 'PostalAddress',
      addressLocality: profile.address,
      addressCountry: 'CI',
    };
  }

  if (showSocials) {
    schemaObj.sameAs = contact.socials.map((s) => s.url);
  }

  const servicesHtml = showServices
    ? `
    <section id="services" class="py-16 sm:py-24 px-5 sm:px-8 border-t border-champagne/15">
      <div class="max-w-6xl mx-auto space-y-10">
        <h2 class="text-champagne">Services &amp; Tarifs</h2>
        <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
          ${services
            .map((srv, idx) => {
              const title = escapeHtml(srv.name || srv.title || '');
              const desc = escapeHtml(srv.description || '');
              const price = escapeHtml(formatPriceFcfa(srv));
              return `
          <div class="model-service-card rounded-3xl p-7 flex flex-col justify-between space-y-6">
            <div class="space-y-3.5">
              <div class="gold-accent-bar"></div>
              ${hasText(title) ? `<h3 class="text-champagne leading-snug">${title}</h3>` : ''}
              ${hasText(desc) ? `<p class="text-champagne/85 leading-relaxed">${desc}</p>` : ''}
              ${hasText(price) ? `<p class="text-champagne font-medium pt-1">${price}</p>` : ''}
            </div>
            <div class="pt-3 border-t border-champagne/15">
              <a href="#contact" onclick="selectSubject(${idx})" class="service-cta-link">
                <span>Commander</span>
                <i data-lucide="arrow-right" class="w-4 h-4 shrink-0"></i>
              </a>
            </div>
          </div>`;
            })
            .join('')}
        </div>
      </div>
    </section>`
    : '';

  const projectsJson = JSON.stringify(projects || []).replace(/</g, '\\u003c');

  const projectsHtml = showProjects
    ? `
    <section id="realisations" class="py-16 sm:py-24 px-5 sm:px-8 border-t border-champagne/15">
      <div class="max-w-6xl mx-auto space-y-10">
        <div class="flex items-center justify-between gap-4">
          <div class="flex items-center gap-4">
            <h2 class="text-champagne">Réalisations</h2>
            <span id="realisation-counter" class="tracking-[0.2em] text-champagne/75">01 / ${String(projects.length).padStart(2, '0')}</span>
          </div>
        </div>
        <div id="realisations-stage" class="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center"></div>
      </div>
    </section>`
    : '';

  const experiencesHtml = showExperiences
    ? `
    <section id="savoir-faire" class="py-16 sm:py-24 px-5 sm:px-8 border-t border-champagne/15">
      <div class="max-w-6xl mx-auto space-y-10">
        <h2 class="text-champagne">Savoir-Faire</h2>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          ${experiences
            .map((exp) => {
              const role = escapeHtml(exp?.job_title || exp?.title || exp?.role || '');
              const company = escapeHtml(exp?.company || exp?.organization || '');
              const period = escapeHtml(exp?.period || exp?.dates || '');
              const desc = escapeHtml(exp?.description || '');
              return `
          <article class="cat-panel rounded-3xl p-6 space-y-3">
            <div class="flex flex-wrap items-center justify-between gap-2">
              ${hasText(company) ? `<p class="tracking-[0.14em] text-champagne">${company}</p>` : ''}
              ${hasText(period) ? `<span class="text-champagne/75">${period}</span>` : ''}
            </div>
            ${hasText(role) ? `<h3 class="text-champagne leading-snug">${role}</h3>` : ''}
            ${hasText(desc) ? `<p class="text-champagne/85 leading-relaxed">${desc}</p>` : ''}
          </article>`;
            })
            .join('')}
        </div>
      </div>
    </section>`
    : '';

  const skillsHtml = showSkills
    ? `
    <section id="competences" class="py-16 sm:py-24 px-5 sm:px-8 border-t border-champagne/15">
      <div class="max-w-6xl mx-auto space-y-8">
        <h2 class="text-champagne">Compétences</h2>
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          ${skills
            .map((skill, idx) => {
              const sName =
                typeof skill === 'string'
                  ? escapeHtml(skill)
                  : escapeHtml(skill?.name || skill?.title || '');
              const sLevel =
                typeof skill === 'object' && skill !== null && hasText(skill.level)
                  ? escapeHtml(skill.level)
                  : String(idx + 1).padStart(2, '0');
              if (!hasText(sName)) return '';
              return `
          <div class="rounded-2xl border border-champagne/20 bg-velvet/70 px-4 py-3 flex items-center justify-between gap-3">
            <span class="text-champagne/90">${sName}</span>
            <span class="text-champagne shrink-0">${sLevel}</span>
          </div>`;
            })
            .filter(Boolean)
            .join('')}
        </div>
      </div>
    </section>`
    : '';

  const educationsHtml = showEducations
    ? `
    <section id="formations" class="py-16 sm:py-20 px-5 sm:px-8 border-t border-champagne/15">
      <div class="max-w-6xl mx-auto space-y-6">
        <h2 class="text-champagne">Formations</h2>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          ${educations
            .map((edu) => {
              const title = escapeHtml(edu?.degree || edu?.title || edu?.name || '');
              const school = escapeHtml(edu?.school || edu?.institution || '');
              const period = escapeHtml(edu?.period || edu?.year || '');
              return `
          <div class="rounded-2xl border border-champagne/20 bg-velvet/70 p-4 space-y-1">
            <div class="flex items-center justify-between gap-2">
              ${hasText(title) ? `<h3 class="text-champagne">${title}</h3>` : ''}
              ${hasText(period) ? `<span class="text-champagne/80 shrink-0">${period}</span>` : ''}
            </div>
            ${hasText(school) ? `<p class="text-champagne/80">${school}</p>` : ''}
          </div>`;
            })
            .join('')}
        </div>
      </div>
    </section>`
    : '';

  const certificationsHtml = showCertifications
    ? `
    <section id="certifications" class="py-16 sm:py-20 px-5 sm:px-8 border-t border-champagne/15">
      <div class="max-w-6xl mx-auto space-y-6">
        <h2 class="text-champagne">Certifications</h2>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          ${certifications
            .map((cert) => {
              const title = escapeHtml(cert?.name || cert?.title || '');
              const issuer = escapeHtml(cert?.issuer || cert?.organization || '');
              const date = escapeHtml(cert?.date || cert?.year || '');
              return `
          <div class="rounded-2xl border border-champagne/20 bg-velvet/70 p-4 space-y-1">
            <div class="flex items-center justify-between gap-2">
              ${hasText(title) ? `<h3 class="text-champagne">${title}</h3>` : ''}
              ${hasText(date) ? `<span class="text-champagne/80 shrink-0">${date}</span>` : ''}
            </div>
            ${hasText(issuer) ? `<p class="text-champagne/80">${issuer}</p>` : ''}
          </div>`;
            })
            .join('')}
        </div>
      </div>
    </section>`
    : '';

  const leadPost = posts[0] || {};
  const leadTitle = escapeHtml(leadPost.title || '');
  const leadExcerpt = escapeHtml(leadPost.excerpt || leadPost.summary || '');
  const leadImg = escapeHtml(leadPost.featured_image_thumb || leadPost.featured_image || '');
  const leadUrl = escapeHtml(leadPost.url || '#contact');
  const nextPosts = posts.slice(1);

  const blogHtml = showPosts
    ? `
    <section id="blog" class="py-16 sm:py-24 px-5 sm:px-8 border-t border-champagne/15">
      <div class="max-w-6xl mx-auto space-y-10">
        <h2 class="text-champagne">Blog</h2>
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          <article class="lg:col-span-8 cat-panel rounded-3xl p-6 sm:p-8 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
            ${
              hasText(leadImg)
                ? `<div class="md:col-span-5 aspect-[4/5] rounded-2xl overflow-hidden border border-champagne/25 bg-velvet"><img src="${leadImg}" alt="${leadTitle}" class="w-full h-full object-cover"></div>`
                : ''
            }
            <div class="${hasText(leadImg) ? 'md:col-span-7' : 'md:col-span-12'} space-y-4">
              ${hasText(leadTitle) ? `<h3 class="text-champagne leading-snug">${leadTitle}</h3>` : ''}
              ${hasText(leadExcerpt) ? `<p class="text-champagne/85 leading-relaxed">${leadExcerpt}</p>` : ''}
              <div class="pt-2">
                <a href="${leadUrl}" class="btn-uniform">
                  <span>Lire l'article</span>
                </a>
              </div>
            </div>
          </article>
          ${
            isNonEmptyArray(nextPosts)
              ? `
          <div class="lg:col-span-4 space-y-4">
            <h3 class="text-champagne">Articles suivants</h3>
            <div class="space-y-3">
              ${nextPosts
                .map((post, idx) => {
                  const bTitle = escapeHtml(post.title || '');
                  const bDate = escapeHtml(post.published_at || post.created_at || post.excerpt || post.summary || '');
                  const bImg = escapeHtml(post.featured_image_thumb || post.featured_image || '');
                  const bUrl = escapeHtml(post.url || '#blog');
                  return `
              <a href="${bUrl}" class="cat-panel rounded-2xl p-3.5 flex items-center gap-4 ${idx === 0 ? 'border-champagne/70' : ''}">
                ${
                  hasText(bImg)
                    ? `<div class="w-16 h-16 rounded-xl overflow-hidden border border-champagne/25 bg-velvet shrink-0"><img src="${bImg}" alt="${bTitle}" class="w-full h-full object-cover"></div>`
                    : ''
                }
                <div class="min-w-0 space-y-1">
                  ${hasText(bTitle) ? `<h3 class="text-champagne leading-snug truncate">${bTitle}</h3>` : ''}
                  ${hasText(bDate) ? `<p class="text-champagne/75 truncate">${bDate}</p>` : ''}
                </div>
              </a>`;
                })
                .join('')}
            </div>
          </div>`
              : ''
          }
        </div>
      </div>
    </section>`
    : '';

  const contactSocialsHtml = showSocials
    ? `
        <div class="flex flex-wrap items-center gap-3 pt-2">
          ${contact.socials
            .map((s) => {
              const label = escapeHtml(s.network || 'Lien');
              const href = escapeHtml(s.url);
              return `<a href="${href}" target="_blank" rel="noopener noreferrer" class="underline underline-offset-4 text-champagne hover:text-champagneDeep transition">${label}</a>`;
            })
            .join('\n')}
        </div>`
    : '';

  const contactDetailsHtml = [
    showEmail
      ? `<div class="flex items-center gap-3"><i data-lucide="mail" class="w-4 h-4 text-champagne shrink-0"></i><a href="mailto:${escapeHtml(contact.email)}" class="hover:text-champagneDeep transition">${escapeHtml(contact.email)}</a></div>`
      : '',
    showPhone
      ? `<div class="flex items-center gap-3"><i data-lucide="phone" class="w-4 h-4 text-champagne shrink-0"></i><a href="tel:${escapeHtml(contact.phone)}" class="hover:text-champagneDeep transition">${escapeHtml(contact.phone)}</a></div>`
      : '',
    showAddress
      ? `<div class="flex items-center gap-3"><i data-lucide="map-pin" class="w-4 h-4 text-champagne shrink-0"></i><p>${escapeHtml(profile.address)}</p></div>`
      : '',
  ]
    .filter(Boolean)
    .join('\n');

  const navLinksHtml = [
    showServices ? `<a href="#services" class="hover:text-champagne transition">Services</a>` : '',
    showProjects ? `<a href="#realisations" class="hover:text-champagne transition">Réalisations</a>` : '',
    showExperiences ? `<a href="#savoir-faire" class="hover:text-champagne transition">Savoir-Faire</a>` : '',
    showSkills ? `<a href="#competences" class="hover:text-champagne transition">Compétences</a>` : '',
    showEducations ? `<a href="#formations" class="hover:text-champagne transition">Formations</a>` : '',
    showCertifications ? `<a href="#certifications" class="hover:text-champagne transition">Certifications</a>` : '',
    showPosts ? `<a href="#blog" class="hover:text-champagne transition">Blog</a>` : '',
    `<a href="#contact" class="hover:text-champagne transition">Contact</a>`,
  ]
    .filter(Boolean)
    .join('\n');

  const headerWhatsappHtml = showWhatsapp
    ? `<a href="${escapeHtml(contact.whatsappLink)}" target="_blank" rel="noopener noreferrer" class="btn-uniform">WhatsApp</a>`
    : '';

  const floatingWhatsappHtml = showWhatsapp
    ? `<a href="${escapeHtml(contact.whatsappLink)}" target="_blank" rel="noopener noreferrer" aria-label="WhatsApp" class="fixed bottom-6 right-6 z-40 btn-uniform shadow-2xl"><i data-lucide="message-circle" class="w-4 h-4"></i><span>WhatsApp</span></a>`
    : '';

  const heroCvHtml = showCv
    ? `<a href="${escapeHtml(profile.cvUrl)}" target="_blank" rel="noopener noreferrer" class="btn-uniform"><span>Télécharger le CV</span></a>`
    : '';

  return `<!DOCTYPE html>
<html lang="fr" class="scroll-smooth">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(profile.fullName)} — ${escapeHtml(profile.headline)}</title>
  <meta name="description" content="${escapeHtml(profile.bio.slice(0, 155))}">
  <link rel="canonical" href="${escapeHtml(profile.pageUrl.endsWith('/') ? profile.pageUrl : `${profile.pageUrl}/`)}">

  <script type="application/ld+json">
${JSON.stringify(schemaObj, null, 4)}
  </script>

  <link rel="stylesheet" href="https://fonts.googleapis.com/css?family=Montserrat:300,400,500,600,700&display=swap">
  <script src="https://cdn.tailwindcss.com"></script>
  <script src="https://unpkg.com/lucide@latest"></script>

  <script>
    tailwind.config = {
      theme: {
        extend: {
          colors: {
            espresso: '#341B12',
            espressoLight: '#4C291C',
            velvet: '#24120C',
            champagne: '#E6C484',
            champagneDeep: '#C59D56',
            obsidian: '#24120C',
            chromeGlow: '#E29563',
            ivory: '#E6C484',
            copper: '#C87544',
            copperGlow: '#E29563',
            burgundy: '#6E231D',
            burgundyGlow: '#913027',
          },
          fontFamily: {
            serif: ['"Montserrat"', 'sans-serif'],
            sans: ['"Montserrat"', 'sans-serif'],
          }
        }
      }
    }
  </script>

  <style>
    :root {
      --mx: 50%;
      --my: 35%;
      --cat-angle: 118deg;
      --cat-shift: 50%;
      ${hasText(profile.accentColor) ? `--accent-override: ${escapeHtml(profile.accentColor)};` : ''}
    }

    *, *::before, *::after {
      font-family: "Montserrat", sans-serif !important;
      font-style: normal !important;
    }

    body {
      font-family: "Montserrat", sans-serif;
      font-size: 13px !important;
      font-weight: 400 !important;
      font-style: normal !important;
      line-height: 1.6;
      background-color: #341B12;
      color: #E6C484;
      overflow-x: hidden;
    }

    p, span, div, a, li, label, input, select, textarea, button {
      font-size: 13px !important;
      font-style: normal !important;
    }

    p, span, div, a, li, label, input, select, textarea {
      font-weight: 400 !important;
    }

    .font-bold-force,
    #header-name {
      font-weight: 700 !important;
    }

    h1, .typo-titre {
      font-size: 24px !important;
      font-weight: 700 !important;
      font-style: normal !important;
      line-height: 1.25;
      color: #E6C484;
    }

    h2, h3, .typo-heading {
      font-size: 18px !important;
      font-weight: 500 !important;
      font-style: normal !important;
      line-height: 1.35;
      color: #E6C484;
    }

    .btn-uniform {
      position: relative;
      overflow: hidden;
      font-family: "Montserrat", sans-serif !important;
      font-size: 13px !important;
      font-weight: 500 !important;
      line-height: 1.2 !important;
      padding: 11px 16px !important;
      border: 1px solid rgba(230, 196, 132, 0.55) !important;
      border-radius: 15px !important;
      background-color: #4C291C !important;
      color: #E6C484 !important;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      text-decoration: none;
      box-shadow: 0 6px 18px -6px rgba(20, 9, 5, 0.62);
      transition: color 0.3s ease, border-color 0.3s ease, background-color 0.3s ease;
    }

    .btn-uniform > * {
      position: relative;
      z-index: 1;
    }

    .btn-uniform::before {
      content: "";
      position: absolute;
      inset: 0;
      background-color: #E6C484;
      transform: translateX(-100%);
      transition: transform 0.3s cubic-bezier(0.22, 1, 0.36, 1);
      z-index: 0;
      pointer-events: none;
    }

    .btn-uniform:hover::before,
    .btn-uniform.is-active::before {
      transform: translateX(0);
    }

    .btn-uniform:hover,
    .btn-uniform.is-active {
      color: #341B12 !important;
      border-color: #E6C484 !important;
    }

    .btn-contact-pill {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 10px;
      padding: 11px 20px !important;
      border-radius: 9999px !important;
      border: 1px solid rgba(230, 196, 132, 0.65) !important;
      background-color: #24120C !important;
      color: #E6C484 !important;
      font-weight: 500 !important;
      text-decoration: none;
      transition: background-color 0.25s ease, color 0.25s ease, border-color 0.25s ease;
    }

    .btn-contact-pill:hover {
      background-color: #E6C484 !important;
      color: #24120C !important;
      border-color: #E6C484 !important;
    }

    .service-cta-link {
      display: inline-flex;
      align-items: center;
      justify-content: space-between;
      width: 100%;
      font-family: "Montserrat", sans-serif !important;
      font-size: 13px !important;
      font-weight: 400 !important;
      line-height: 1.4 !important;
      color: #E6C484 !important;
      text-decoration: none;
      transition: color 0.25s ease;
    }

    .service-cta-link span,
    .service-cta-link svg {
      font-family: "Montserrat", sans-serif !important;
      font-size: 13px !important;
      font-weight: 400 !important;
      color: #E6C484 !important;
      transition: transform 0.25s ease, color 0.25s ease;
    }

    .service-cta-link:hover,
    .service-cta-link:hover span,
    .service-cta-link:hover svg {
      color: #C59D56 !important;
    }

    .service-cta-link:hover svg {
      transform: translateX(4px);
    }

    .editorial-portrait-frame {
      position: relative;
      background: linear-gradient(160deg, rgba(76, 41, 28, 0.88), rgba(36, 18, 12, 0.95));
      border: 1px solid rgba(230, 196, 132, 0.25);
      box-shadow: 0 24px 50px -20px rgba(20, 9, 5, 0.75);
    }

    .editorial-accent-circle {
      background: radial-gradient(circle at 35% 35%, rgba(226, 149, 99, 0.26), rgba(200, 117, 68, 0.10) 72%, transparent 100%);
      border: 1px solid rgba(230, 196, 132, 0.28);
    }

    .cat-eyes-backdrop {
      position: fixed;
      inset: 0;
      z-index: 0;
      pointer-events: none;
      background:
        radial-gradient(
          ellipse 62% 24% at var(--mx) var(--my),
          rgba(228, 144, 92, 0.34) 0%,
          rgba(196, 112, 64, 0.18) 45%,
          rgba(122, 43, 35, 0.10) 72%,
          transparent 100%
        ),
        linear-gradient(
          var(--cat-angle),
          rgba(36, 18, 12, 0.92) 0%,
          rgba(76, 41, 28, 0.84) calc(var(--cat-shift) - 18%),
          rgba(220, 132, 80, 0.26) var(--cat-shift),
          rgba(76, 41, 28, 0.84) calc(var(--cat-shift) + 18%),
          rgba(36, 18, 12, 0.94) 100%
        );
      transition: background 0.08s linear;
    }

    .velvet-grain {
      position: fixed;
      inset: 0;
      z-index: 1;
      pointer-events: none;
      opacity: 0.045;
      background-image: radial-gradient(#E29563 0.65px, transparent 0.65px);
      background-size: 18px 18px;
    }

    .cat-panel {
      position: relative;
      background: linear-gradient(145deg, rgba(84, 46, 31, 0.72), rgba(36, 18, 12, 0.84));
      backdrop-filter: blur(16px);
      -webkit-backdrop-filter: blur(16px);
      border: 1px solid rgba(218, 130, 78, 0.30);
      box-shadow: 0 24px 60px -15px rgba(20, 9, 5, 0.62), inset 0 1px 0 rgba(226, 149, 99, 0.22);
      overflow: hidden;
      transition: border-color 0.4s ease, transform 0.4s cubic-bezier(0.22, 1, 0.36, 1);
    }

    .cat-panel::before {
      content: "";
      position: absolute;
      inset: 0;
      pointer-events: none;
      background: radial-gradient(
        circle 280px at var(--local-x, 50%) var(--local-y, 50%),
        rgba(226, 149, 99, 0.22),
        transparent 75%
      );
      opacity: 0;
      transition: opacity 0.35s ease;
    }

    .cat-panel:hover {
      border-color: rgba(226, 149, 99, 0.58);
    }

    .cat-panel:hover::before {
      opacity: 1;
    }

    .model-service-card {
      position: relative;
      background: linear-gradient(155deg, rgba(84, 46, 31, 0.76), rgba(36, 18, 12, 0.88));
      backdrop-filter: blur(16px);
      -webkit-backdrop-filter: blur(16px);
      border: 1px solid rgba(230, 196, 132, 0.40);
      box-shadow: 0 18px 42px -18px rgba(20, 9, 5, 0.65);
      transition: border-color 0.35s ease, transform 0.35s cubic-bezier(0.22, 1, 0.36, 1);
    }

    .model-service-card:hover {
      border-color: rgba(230, 196, 132, 0.78);
      transform: translateY(-3px);
    }

    .gold-accent-bar {
      width: 44px;
      height: 4px;
      border-radius: 9999px;
      background: linear-gradient(90deg, #B5863C 0%, #E6C484 55%, #FFF3C4 100%);
    }

    .slider-card-primary {
      background: linear-gradient(160deg, rgba(84, 46, 31, 0.88), rgba(36, 18, 12, 0.96));
      border: 1px solid rgba(230, 196, 132, 0.45);
      box-shadow: 0 26px 55px -18px rgba(20, 9, 5, 0.82);
    }

    .slider-card-secondary {
      background: linear-gradient(160deg, rgba(84, 46, 31, 0.72), rgba(36, 18, 12, 0.90));
      border: 1px solid rgba(230, 196, 132, 0.28);
      transition: transform 0.25s ease, border-color 0.25s ease, background-color 0.25s ease;
    }

    .slider-card-secondary:hover {
      transform: translateY(-3px);
      border-color: rgba(230, 196, 132, 0.75);
      background: linear-gradient(160deg, rgba(84, 46, 31, 0.90), rgba(36, 18, 12, 0.95));
    }
  </style>
</head>
<body class="antialiased selection:bg-champagne selection:text-espresso">

  <div class="cat-eyes-backdrop" id="cat-backdrop"></div>
  <div class="velvet-grain"></div>
  <canvas id="magnetic-glitter-canvas" class="fixed inset-0 z-[1] pointer-events-none"></canvas>

  <div class="relative z-10">

    <header class="sticky top-0 z-40 border-b border-champagne/15 bg-espresso/75 backdrop-blur-xl">
      <div class="max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
        <a href="#" class="inline-flex items-center leading-none text-champagne hover:text-champagneDeep transition shrink-0">
          <span id="header-name" class="font-bold-force text-champagne">${escapeHtml(profile.fullName)}</span>
        </a>

        <nav class="hidden lg:flex items-center gap-8 leading-none text-champagne/80">
          ${navLinksHtml}
        </nav>

        <div class="flex items-center gap-2 shrink-0">
          ${headerWhatsappHtml}
        </div>
      </div>
    </header>

    <section class="pt-10 pb-16 sm:pt-14 sm:pb-24 px-5 sm:px-8">
      <div class="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">

        <div class="lg:col-span-7 space-y-5">
          <div class="space-y-1">
            <h1 id="hero-name" class="text-champagne">${escapeHtml(profile.fullName)}</h1>
            ${hasText(profile.headline) ? `<p class="text-champagne/90">${escapeHtml(profile.headline)}</p>` : ''}
          </div>

          ${hasText(profile.bio) ? `<p id="hero-bio" class="text-champagne/85 leading-relaxed max-w-xl">${escapeHtml(profile.bio)}</p>` : ''}

          <div class="flex flex-wrap items-center gap-3 pt-1">
            <a href="#contact" class="btn-contact-pill">
              <span>Contact</span>
              <i data-lucide="wifi" class="w-4 h-4 rotate-90 shrink-0"></i>
            </a>
            ${heroCvHtml}
          </div>
        </div>

        ${
          hasText(profile.photoUrl)
            ? `
        <div class="lg:col-span-5 flex justify-center">
          <div class="relative w-full max-w-[340px] sm:max-w-[370px] aspect-[4/5] rounded-3xl editorial-portrait-frame overflow-hidden p-4 flex items-end justify-center">
            <div class="w-56 h-56 sm:w-64 sm:h-64 rounded-full editorial-accent-circle absolute top-10 right-[-24px] pointer-events-none"></div>
            <div class="w-40 h-40 rounded-full border border-champagne/15 absolute bottom-12 left-[-26px] pointer-events-none"></div>
            <div class="relative z-10 w-full h-full rounded-2xl overflow-hidden border border-champagne/20 bg-espressoLight/60">
              <img
                id="hero-portrait"
                src="${escapeHtml(profile.photoUrl)}"
                alt="${escapeHtml(profile.fullName)}"
                class="w-full h-full object-cover object-top transition-transform duration-500 hover:scale-[1.02]"
              />
            </div>
          </div>
        </div>`
            : ''
        }

      </div>
    </section>

    ${servicesHtml}
    ${projectsHtml}
    ${experiencesHtml}
    ${skillsHtml}
    ${educationsHtml}
    ${certificationsHtml}
    ${blogHtml}

    <section id="contact" class="py-16 sm:py-20 px-5 sm:px-8 border-t border-champagne/15">
      <div class="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div class="lg:col-span-5 space-y-5">
          <h2 class="text-champagne">Contact</h2>
          <p class="text-champagne/90 leading-tight">${escapeHtml(profile.fullName)}</p>
          ${
            contactDetailsHtml
              ? `<div class="space-y-3 text-champagne/85">${contactDetailsHtml}</div>`
              : ''
          }
          ${contactSocialsHtml}
        </div>

        <div class="lg:col-span-7">
          <form onsubmit="submitContactForm(event)" class="cat-panel rounded-3xl p-6 sm:p-8 space-y-4">
            <h3 class="text-champagne">Envoyer un message</h3>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label class="block text-champagne/90 mb-1.5">Votre Nom *</label>
                <input id="contact-name" type="text" required placeholder="Nom ou organisation" class="w-full px-4 py-2.5 rounded-xl bg-velvet/80 border border-champagne/20 text-champagne placeholder-champagne/40 focus:border-champagne focus:outline-none">
              </div>
              <div>
                <label class="block text-champagne/90 mb-1.5">Téléphone *</label>
                <input id="contact-phone-input" type="text" required placeholder="+225..." class="w-full px-4 py-2.5 rounded-xl bg-velvet/80 border border-champagne/20 text-champagne placeholder-champagne/40 focus:border-champagne focus:outline-none">
              </div>
            </div>

            <div>
              <label class="block text-champagne/90 mb-1.5">Email</label>
              <input id="contact-email-input" type="email" placeholder="email@domaine.com" class="w-full px-4 py-2.5 rounded-xl bg-velvet/80 border border-champagne/20 text-champagne placeholder-champagne/40 focus:border-champagne focus:outline-none">
            </div>

            <div>
              <label class="block text-champagne/90 mb-1.5">Message *</label>
              <textarea id="contact-message" rows="4" required placeholder="Précisez votre demande..." class="w-full px-4 py-2.5 rounded-xl bg-velvet/80 border border-champagne/20 text-champagne placeholder-champagne/40 focus:border-champagne focus:outline-none"></textarea>
            </div>

            <button type="submit" class="btn-uniform">
              <span>Envoyer</span>
            </button>
          </form>
        </div>
      </div>
    </section>

    <footer class="py-8 px-5 sm:px-8 border-t border-champagne/15 text-champagne/70">
      <div class="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
        <p>© <span id="current-year"></span> <span id="footer-name" class="text-champagne">${escapeHtml(profile.fullName)}</span></p>
      </div>
    </footer>
  </div>

  ${floatingWhatsappHtml}

  <div id="toast" class="fixed bottom-6 right-6 z-50 translate-y-24 opacity-0 transition-all duration-300 pointer-events-none">
    <div class="px-5 py-3.5 rounded-2xl bg-velvet/95 border border-champagne/45 text-champagne shadow-2xl flex items-center gap-3 max-w-sm backdrop-blur-md">
      <span class="w-2.5 h-2.5 rounded-full bg-champagne shrink-0 shadow-[0_0_10px_#E6C484]"></span>
      <p id="toast-text"></p>
    </div>
  </div>

  <script>
    lucide.createIcons();
    document.getElementById('current-year').textContent = new Date().getFullYear();

    const PROJECTS_DATA = ${projectsJson};
    let activeRealisationIndex = 0;

    function escapeClientHtml(value = '') {
      return String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    }

    function nextRealisationCard() {
      if (!Array.isArray(PROJECTS_DATA) || PROJECTS_DATA.length <= 1) return;
      activeRealisationIndex = (activeRealisationIndex + 1) % PROJECTS_DATA.length;
      renderRealisations();
    }

    function renderRealisations() {
      const stage = document.getElementById('realisations-stage');
      const counter = document.getElementById('realisation-counter');
      if (!stage || !Array.isArray(PROJECTS_DATA) || PROJECTS_DATA.length === 0) return;

      const total = PROJECTS_DATA.length;
      const lead = PROJECTS_DATA[activeRealisationIndex] || PROJECTS_DATA[0];
      const next = total > 1 ? PROJECTS_DATA[(activeRealisationIndex + 1) % total] : null;

      if (counter) {
        counter.textContent = \`\${String(activeRealisationIndex + 1).padStart(2, '0')} / \${String(total).padStart(2, '0')}\`;
      }

      const leadTitle = escapeClientHtml(lead.title || lead.name || '');
      const leadDesc = escapeClientHtml(lead.description || '');
      const leadImg = escapeClientHtml(lead.cover_url || lead.image_url || '');

      const nextTitle = next ? escapeClientHtml(next.title || next.name || '') : '';
      const nextImg = next ? escapeClientHtml(next.cover_url || next.image_url || '') : '';

      stage.innerHTML = \`
        <div class="lg:col-span-5 space-y-4">
          \${leadTitle ? \`<h3 class="text-champagne">\${leadTitle}</h3>\` : ''}
          \${leadDesc ? \`<p class="text-champagne/85 leading-relaxed">\${leadDesc}</p>\` : ''}
          \${
            total > 1
              ? \`<div class="pt-2">
                  <button type="button" onclick="nextRealisationCard()" class="btn-uniform">
                    <span>Voir la suite</span>
                  </button>
                </div>\`
              : ''
          }
        </div>

        <div class="lg:col-span-7 \${next ? 'grid grid-cols-12 gap-5 items-center' : ''}">
          <div class="\${next ? 'col-span-7' : ''} slider-card-primary rounded-3xl p-6 h-[360px] sm:h-[390px] flex flex-col justify-between overflow-hidden">
            \${
              leadImg
                ? \`<div class="aspect-[4/3] rounded-2xl overflow-hidden border border-champagne/25 bg-velvet"><img src="\${leadImg}" alt="\${leadTitle}" class="w-full h-full object-cover"></div>\`
                : ''
            }
            <div class="space-y-2 pt-3">
              \${leadTitle ? \`<h3 class="text-champagne truncate">\${leadTitle}</h3>\` : ''}
              \${leadDesc ? \`<p class="text-champagne/80 line-clamp-2">\${leadDesc}</p>\` : ''}
            </div>
          </div>

          \${
            next
              ? \`<div
                  onclick="nextRealisationCard()"
                  role="button"
                  tabindex="0"
                  title="Cliquer pour afficher la réalisation suivante"
                  class="col-span-5 slider-card-secondary rounded-3xl p-4 h-[285px] sm:h-[310px] flex flex-col justify-between overflow-hidden cursor-pointer"
                >
                  \${
                    nextImg
                      ? \`<div class="aspect-[4/3] rounded-2xl overflow-hidden border border-champagne/25 bg-velvet"><img src="\${nextImg}" alt="\${nextTitle}" class="w-full h-full object-cover"></div>\`
                      : ''
                  }
                  <div class="space-y-1 pt-2">
                    \${nextTitle ? \`<h3 class="text-champagne truncate">\${nextTitle}</h3>\` : ''}
                  </div>
                </div>\`
              : ''
          }
        </div>
      \`;

      lucide.createIcons();
    }

    renderRealisations();

    const root = document.documentElement;
    let targetX = window.innerWidth * 0.5;
    let targetY = window.innerHeight * 0.35;
    let currentX = targetX;
    let currentY = targetY;

    function updatePointerTarget(x, y) {
      targetX = x;
      targetY = y;
    }

    window.addEventListener('mousemove', (e) => updatePointerTarget(e.clientX, e.clientY), { passive: true });
    window.addEventListener('touchmove', (e) => {
      if (e.touches[0]) updatePointerTarget(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: true });

    document.querySelectorAll('.cat-panel').forEach(panel => {
      panel.addEventListener('mousemove', (e) => {
        const rect = panel.getBoundingClientRect();
        panel.style.setProperty('--local-x', \`\${e.clientX - rect.left}px\`);
        panel.style.setProperty('--local-y', \`\${e.clientY - rect.top}px\`);
      });
    });

    const canvas = document.getElementById('magnetic-glitter-canvas');
    const ctx = canvas.getContext('2d');
    let particles = [];

    function resizeCanvas() {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      const count = Math.min(70, Math.floor((canvas.width * canvas.height) / 23000));
      particles = Array.from({ length: count }, (_, i) => ({
        baseX: Math.random() * canvas.width,
        baseY: Math.random() * canvas.height,
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        size: Math.random() * 1.5 + 0.5,
        phase: Math.random() * Math.PI * 2,
        speed: Math.random() * 0.015 + 0.006,
        isCopper: i % 2 === 0,
      }));
    }

    window.addEventListener('resize', resizeCanvas);
    resizeCanvas();

    function animateMagneticLoop() {
      currentX += (targetX - currentX) * 0.08;
      currentY += (targetY - currentY) * 0.08;

      const pctX = (currentX / window.innerWidth) * 100;
      const pctY = (currentY / window.innerHeight) * 100;
      const angle = 110 + (pctX - 50) * 0.28;

      root.style.setProperty('--mx', \`\${pctX.toFixed(2)}%\`);
      root.style.setProperty('--my', \`\${pctY.toFixed(2)}%\`);
      root.style.setProperty('--cat-shift', \`\${pctX.toFixed(2)}%\`);
      root.style.setProperty('--cat-angle', \`\${angle.toFixed(2)}deg\`);

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const p of particles) {
        p.phase += p.speed;
        const dx = currentX - p.baseX;
        const dy = currentY - p.baseY;
        const dist = Math.hypot(dx, dy);
        const magnetRadius = 230;

        let pullX = 0;
        let pullY = 0;
        let proximityGlow = 0;

        if (dist < magnetRadius && dist > 1) {
          const force = (1 - dist / magnetRadius);
          pullX = (dx / dist) * force * 24;
          pullY = (dy / dist) * force * 24;
          proximityGlow = force * 0.65;
        }

        const driftX = Math.sin(p.phase) * 8;
        const driftY = Math.cos(p.phase * 0.8) * 8;

        p.x += (p.baseX + pullX + driftX - p.x) * 0.07;
        p.y += (p.baseY + pullY + driftY - p.y) * 0.07;

        const alpha = Math.min(0.85, 0.14 + Math.abs(Math.sin(p.phase)) * 0.25 + proximityGlow);
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size + proximityGlow * 0.85, 0, Math.PI * 2);
        ctx.fillStyle = p.isCopper
          ? \`rgba(226, 149, 99, \${alpha.toFixed(3)})\`
          : \`rgba(230, 196, 132, \${alpha.toFixed(3)})\`;
        ctx.fill();
      }

      requestAnimationFrame(animateMagneticLoop);
    }
    requestAnimationFrame(animateMagneticLoop);

    let toastTimer;
    function showToast(msg) {
      const toast = document.getElementById('toast');
      document.getElementById('toast-text').textContent = msg;
      toast.classList.remove('translate-y-24', 'opacity-0');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => toast.classList.add('translate-y-24', 'opacity-0'), 3500);
    }

    async function submitContactForm(e) {
      e.preventDefault();
      const payload = {
        name: document.getElementById('contact-name').value.trim(),
        phone: document.getElementById('contact-phone-input').value.trim(),
        email: document.getElementById('contact-email-input').value.trim() || undefined,
        message: document.getElementById('contact-message').value.trim(),
      };

      try {
        const res = await fetch('https://ivoire.pro/api/v1/site/contact', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': 'Bearer ${escapeHtml(pk)}'
          },
          body: JSON.stringify(payload)
        });
        if (res.ok) {
          showToast('Message transmis avec succès.');
          e.target.reset();
        } else {
          showToast('Vérifiez les champs puis réessayez.');
        }
      } catch {
        showToast('Erreur réseau lors de l’envoi.');
      }
    }

    navigator.sendBeacon(
      'https://ivoire.pro/api/v1/site/events?pk=${encodeURIComponent(pk)}',
      new Blob([JSON.stringify({ type: 'view' })], { type: 'application/json' })
    );
  </script>
</body>
</html>`;
}

function isLlmsTxtRequest(req) {
  const url = String(req?.url || req?.originalUrl || '');
  return url === '/llms.txt' || url.endsWith('/llms.txt') || req?.query?.llms === '1';
}

export default async function handler(req, res) {
  const pk = process.env.IVOIRE_PRO_PK || DEFAULT_PK;
  const siteData = await loadIvoireSiteData(pk);

  if (isLlmsTxtRequest(req)) {
    const llms = renderLlmsTxt(siteData);
    res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=3600');
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.status(200).send(llms);
    return;
  }

  const html = renderGabaritHtml(siteData);
  res.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate=600');
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.status(200).send(html);
}