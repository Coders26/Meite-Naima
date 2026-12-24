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

function getSocialIconSvg(network = '', url = '') {
  const key = `${network} ${url}`.toLowerCase();
  const base =
    'class="w-4 h-4 text-champagne shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';

  if (key.includes('linkedin')) {
    return `<svg ${base}><path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"/><rect width="4" height="12" x="2" y="9"/><circle cx="4" cy="4" r="2"/></svg>`;
  }
  if (key.includes('facebook') || key.includes('fb.com')) {
    return `<svg ${base}><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/></svg>`;
  }
  if (key.includes('instagram')) {
    return `<svg ${base}><rect width="20" height="20" x="2" y="2" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" x2="17.51" y1="6.5" y2="6.5"/></svg>`;
  }
  if (key.includes('twitter') || key.includes('x.com') || key === 'x') {
    return `<svg ${base}><path d="M4 4l16 16"/><path d="M20 4L4 20"/></svg>`;
  }
  if (key.includes('youtube') || key.includes('youtu.be')) {
    return `<svg ${base}><path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17"/><path d="m10 15 5-3-5-3z"/></svg>`;
  }
  if (key.includes('tiktok')) {
    return `<svg ${base}><path d="M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5"/></svg>`;
  }
  if (key.includes('whatsapp') || key.includes('wa.me')) {
    return `<svg ${base}><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>`;
  }
  return `<svg ${base}><circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/></svg>`;
}

function formatSocialLabel(network = '', url = '') {
  const cleanUrl = String(url || '').trim();
  const cleanNetwork = String(network || '').trim();
  if (cleanUrl) {
    return cleanUrl.replace(/^https?:\/\//i, '').replace(/\/$/, '');
  }
  return cleanNetwork || 'Lien';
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

  const sculptureThemes = [
    { outer: 'circle-sculpture-ribbed', inner: 'circle-sculpture-copper', badge: 'circle-sculpture-champagne', accentText: 'text-champagne' },
    { outer: 'circle-sculpture-champagne', inner: 'circle-sculpture-ribbed', badge: 'circle-sculpture-copper', accentText: 'text-ivory' },
    { outer: 'circle-sculpture-copper', inner: 'circle-sculpture-champagne', badge: 'circle-sculpture-ribbed', accentText: 'text-champagne' },
  ];

  const experiencesHtml = showExperiences
    ? `
    <section id="experiences" class="py-20 sm:py-24 px-5 sm:px-8 border-t border-champagne/15">
      <div class="max-w-6xl mx-auto space-y-16 sm:space-y-24">
        <div class="max-w-2xl space-y-2">
          <h2 class="text-champagne">Expériences &amp; Savoir-Faire</h2>
        </div>
        ${experiences
          .map((exp, idx) => {
            const role = escapeHtml(exp?.job_title || exp?.title || exp?.role || '');
            const company = escapeHtml(exp?.company || exp?.organization || '');
            const period = escapeHtml(exp?.period || exp?.dates || '');
            const desc = escapeHtml(exp?.description || '');
            const isEven = idx % 2 === 1;
            const theme = sculptureThemes[idx % sculptureThemes.length];
            const indexLabel = String(idx + 1).padStart(2, '0');
            const eyebrow = [company, period].filter(hasText).join(' · ');
            const centerMain = hasText(company) ? company : (hasText(role) ? role : `Étape ${indexLabel}`);
            const centerSub = hasText(period) ? period : `Axe ${indexLabel}`;
            const badgeText = hasText(role) ? role.split(' ').slice(0, 2).join(' ') : `Exp. ${indexLabel}`;

            return `
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div class="lg:col-span-6 ${isEven ? 'order-1 lg:order-2' : ''} space-y-3">
            ${hasText(eyebrow) ? `<p class="uppercase tracking-[0.2em] text-champagne">${eyebrow}</p>` : ''}
            ${hasText(role) ? `<h3 class="text-ivory leading-snug">${role}</h3>` : ''}
            ${hasText(desc) ? `<p class="text-ivory/80 leading-relaxed">${desc}</p>` : ''}
          </div>

          <div class="lg:col-span-6 ${isEven ? 'order-2 lg:order-1' : ''} flex justify-center">
            <div class="relative w-72 h-72 sm:w-80 sm:h-80 flex items-center justify-center select-none" aria-hidden="true">
              <span class="absolute ${isEven ? 'right-7' : 'left-7'} top-4 bottom-4 w-[1.5px] bg-gradient-to-b from-champagne/80 via-chromeGlow to-transparent"></span>
              <span class="absolute ${isEven ? 'right-[22px]' : 'left-[22px]'} bottom-10 w-3.5 h-3.5 rounded-full gold-metallic-surface shadow"></span>
              <span class="absolute ${isEven ? 'left-8' : 'right-8'} top-6 w-12 h-12 rounded-full border border-champagne/40 bg-espressoLight/60"></span>

              <div class="w-48 h-48 sm:w-56 sm:h-56 rounded-full ${theme.outer} border border-champagne/45 shadow-2xl flex items-center justify-center">
                <div class="w-36 h-36 sm:w-40 sm:h-40 rounded-full ${theme.inner} border border-champagne/55 flex flex-col items-center justify-center text-center px-4">
                  <span class="text-ivory leading-tight line-clamp-2">${centerMain}</span>
                  <span class="text-champagne mt-1 line-clamp-1">${centerSub}</span>
                </div>
              </div>

              <div class="absolute bottom-3 ${isEven ? 'left-5' : 'right-5'} w-24 h-24 rounded-full ${theme.badge} border border-champagne/60 flex items-center justify-center text-center p-2 shadow-xl">
                <span class="${theme.accentText} leading-tight line-clamp-2">${badgeText}</span>
              </div>
            </div>
          </div>
        </div>`;
          })
          .join('')}
      </div>
    </section>`
    : '';

  const servicesHtml = showServices
    ? `
    <section id="services" class="py-16 sm:py-24 px-5 sm:px-8 border-t border-champagne/15">
      <div class="max-w-6xl mx-auto space-y-10">
        <div class="max-w-2xl space-y-2">
          <h2 class="text-champagne">Services</h2>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
          ${services
            .map((srv, idx) => {
              const title = escapeHtml(srv.name || srv.title || '');
              const desc = escapeHtml(srv.description || '');
              const price = hasText(srv.price_display)
                ? escapeHtml(srv.price_display)
                : srv.price !== undefined && srv.price !== null && String(srv.price).trim() !== ''
                ? `${escapeHtml(String(srv.price))} FCFA`
                : '';
              return `
          <div class="model-service-card rounded-3xl p-7 flex flex-col justify-between space-y-6">
            <div class="space-y-3.5">
              <div class="gold-accent-bar"></div>
              ${hasText(title) ? `<h3 class="text-ivory leading-snug">${title}</h3>` : ''}
              ${hasText(desc) ? `<p class="text-ivory/80 leading-relaxed">${desc}</p>` : ''}
              ${hasText(price) ? `<p class="text-ivory/80">${price}</p>` : ''}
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

  const servicesJson = JSON.stringify(services || []).replace(/</g, '\\u003c');
  const projectsJson = JSON.stringify(projects || []).replace(/</g, '\\u003c');

  const projectsHtml = showProjects
    ? `
    <section id="realisations" class="py-16 sm:py-24 px-5 sm:px-8 border-t border-champagne/15">
      <div class="max-w-6xl mx-auto space-y-10">
        <div class="flex items-center justify-between gap-4">
          <div class="flex items-center gap-4">
            <h2 class="text-champagne">Réalisations</h2>
            <span id="realisation-counter" class="uppercase tracking-[0.2em] text-ivory/65">01 / ${String(projects.length).padStart(2, '0')}</span>
          </div>
        </div>
        <div id="realisations-stage" class="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center"></div>
      </div>
    </section>`
    : '';

  const skillsHtml = showSkills
    ? `
    <section id="competences" class="py-16 sm:py-20 px-5 sm:px-8 border-t border-champagne/15">
      <div class="max-w-6xl mx-auto space-y-8">
        <h2 class="text-champagne">Compétences</h2>
        <ul class="divide-y divide-champagne/15 border-y border-champagne/15">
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
          <li class="py-4 flex items-center justify-between gap-4">
            <span class="flex items-center gap-3.5 text-ivory">
              <span class="w-2.5 h-2.5 rounded-full gold-metallic-surface shrink-0"></span>
              <span>${sName}</span>
            </span>
            <span class="inline-flex items-center justify-center w-9 h-9 rounded-full border border-champagne/35 text-champagne shrink-0">${sLevel}</span>
          </li>`;
            })
            .filter(Boolean)
            .join('')}
        </ul>
      </div>
    </section>`
    : '';

  const educationsCertsHtml =
    showEducations || showCertifications
      ? `
    <section id="parcours-complementaire" class="py-16 sm:py-20 px-5 sm:px-8 border-t border-champagne/15">
      <div class="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-12">
        ${
          showEducations
            ? `
        <div class="space-y-5">
          <h2 class="text-champagne">Formations</h2>
          <ul class="divide-y divide-champagne/15 border-y border-champagne/15">
            ${educations
              .map((edu) => {
                const title = escapeHtml(edu?.degree || edu?.title || edu?.name || '');
                const school = escapeHtml(edu?.school || edu?.institution || '');
                const period = escapeHtml(edu?.period || edu?.year || '');
                return `
            <li class="py-4 flex items-start justify-between gap-4">
              <div class="flex items-start gap-3.5">
                <span class="mt-1.5 w-2.5 h-2.5 rounded-full border border-champagne/60 bg-champagne/20 shrink-0"></span>
                <div class="space-y-0.5">
                  ${hasText(title) ? `<h3 class="text-ivory">${title}</h3>` : ''}
                  ${hasText(school) ? `<p class="text-ivory/75">${school}</p>` : ''}
                </div>
              </div>
              ${hasText(period) ? `<span class="text-champagne shrink-0">${period}</span>` : ''}
            </li>`;
              })
              .join('')}
          </ul>
        </div>`
            : ''
        }
        ${
          showCertifications
            ? `
        <div class="space-y-5">
          <h2 class="text-champagne">Certifications</h2>
          <ul class="divide-y divide-champagne/15 border-y border-champagne/15">
            ${certifications
              .map((cert) => {
                const title = escapeHtml(cert?.name || cert?.title || '');
                const issuer = escapeHtml(cert?.issuer || cert?.organization || '');
                const date = escapeHtml(cert?.date || cert?.year || '');
                return `
            <li class="py-4 flex items-start justify-between gap-4">
              <div class="flex items-start gap-3.5">
                <span class="mt-1.5 w-2.5 h-2.5 rounded-full gold-metallic-surface shrink-0"></span>
                <div class="space-y-0.5">
                  ${hasText(title) ? `<h3 class="text-ivory">${title}</h3>` : ''}
                  ${hasText(issuer) ? `<p class="text-ivory/75">${issuer}</p>` : ''}
                </div>
              </div>
              ${hasText(date) ? `<span class="text-champagne shrink-0">${date}</span>` : ''}
            </li>`;
              })
              .join('')}
          </ul>
        </div>`
            : ''
        }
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
        <div class="max-w-2xl space-y-2">
          <h2 class="text-ivory">Blog</h2>
        </div>
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          <article class="lg:col-span-8 cat-panel rounded-3xl p-6 sm:p-8 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
            ${
              hasText(leadImg)
                ? `<div class="md:col-span-5 aspect-[4/5] rounded-2xl overflow-hidden border border-champagne/25 bg-velvet"><img src="${leadImg}" alt="${leadTitle}" class="w-full h-full object-cover"></div>`
                : ''
            }
            <div class="${hasText(leadImg) ? 'md:col-span-7' : 'md:col-span-12'} space-y-4">
              ${hasText(leadTitle) ? `<h3 class="text-ivory leading-snug">${leadTitle}</h3>` : ''}
              ${hasText(leadExcerpt) ? `<p class="text-ivory/80 leading-relaxed">${leadExcerpt}</p>` : ''}
              <div class="pt-2">
                <a href="${leadUrl}" class="btn-uniform">
                  <span>Lire l'article</span>
                  <i data-lucide="arrow-right" class="w-4 h-4"></i>
                </a>
              </div>
            </div>
          </article>
          <div class="lg:col-span-4 space-y-4">
            <p class="tracking-[0.2em] text-champagne">Articles suivants</p>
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
                  ${hasText(bTitle) ? `<h3 class="text-ivory leading-snug truncate">${bTitle}</h3>` : ''}
                  ${hasText(bDate) ? `<p class="text-ivory/65 truncate">${bDate}</p>` : ''}
                </div>
              </a>`;
                })
                .join('')}
            </div>
          </div>
        </div>
      </div>
    </section>`
    : '';

  const socialsListHtml = showSocials
    ? contact.socials
        .map((s) => {
          const iconSvg = getSocialIconSvg(s.network, s.url);
          const href = escapeHtml(s.url);
          const label = escapeHtml(formatSocialLabel(s.network, s.url));
          const titleAttr = escapeHtml(s.network || label);
          return `<div class="flex items-center gap-3">${iconSvg}<a href="${href}" target="_blank" rel="noopener noreferrer" title="${titleAttr}" class="hover:text-champagne transition break-all">${label}</a></div>`;
        })
        .join('\n')
    : '';

  const contactDetailsHtml = [
    showEmail
      ? `<div class="flex items-center gap-3"><i data-lucide="mail" class="w-4 h-4 text-champagne shrink-0"></i><a href="mailto:${escapeHtml(contact.email)}" class="hover:text-champagne transition">${escapeHtml(contact.email)}</a></div>`
      : '',
    showPhone
      ? `<div class="flex items-center gap-3"><i data-lucide="phone" class="w-4 h-4 text-champagne shrink-0"></i><a href="tel:${escapeHtml(contact.phone)}" class="hover:text-champagne transition">${escapeHtml(contact.phone)}</a></div>`
      : '',
    showAddress
      ? `<div class="flex items-center gap-3"><i data-lucide="map-pin" class="w-4 h-4 text-champagne shrink-0"></i><p>${escapeHtml(profile.address)}</p></div>`
      : '',
    showWhatsapp
      ? `<div class="flex items-center gap-3">${getSocialIconSvg('whatsapp', contact.whatsappLink)}<a href="${escapeHtml(contact.whatsappLink)}" target="_blank" rel="noopener noreferrer" class="hover:text-champagne transition break-all">${escapeHtml(formatSocialLabel('WhatsApp', contact.whatsappLink))}</a></div>`
      : '',
    socialsListHtml,
  ]
    .filter(Boolean)
    .join('\n');

  const navLinksHtml = [
    showExperiences ? `<a href="#experiences" class="hover:text-champagne transition">Expériences</a>` : '',
    showServices ? `<a href="#services" class="hover:text-champagne transition">Services</a>` : '',
    showProjects ? `<a href="#realisations" class="hover:text-champagne transition">Réalisations</a>` : '',
    showSkills ? `<a href="#competences" class="hover:text-champagne transition">Compétences</a>` : '',
    showPosts ? `<a href="#blog" class="hover:text-champagne transition">Blog</a>` : '',
    `<a href="#contact" class="hover:text-champagne transition">Contact</a>`,
  ]
    .filter(Boolean)
    .join('\n');

  const headerWhatsappHtml = showWhatsapp
    ? `<a href="${escapeHtml(contact.whatsappLink)}" target="_blank" rel="noopener noreferrer" class="btn-uniform">Whatsapp</a>`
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
            ivory: '#F8EFE8',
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
      color: #F8EFE8;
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
    }

    h2, h3, .typo-heading {
      font-size: 18px !important;
      font-weight: 500 !important;
      font-style: normal !important;
      line-height: 1.35;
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
      color: #F8EFE8 !important;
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

    .gold-metallic-surface {
      background: linear-gradient(
        135deg,
        #A67A38 0%,
        #E6C484 32%,
        #FFF4CC 52%,
        #C87544 78%,
        #8E5E27 100%
      );
    }

    .circle-sculpture-ribbed {
      background-image:
        repeating-linear-gradient(
          90deg,
          rgba(230, 196, 132, 0.15) 0px,
          rgba(230, 196, 132, 0.15) 2px,
          transparent 2px,
          transparent 7px
        ),
        linear-gradient(155deg, rgba(110, 35, 29, 0.86), rgba(76, 41, 28, 0.94));
    }

    .circle-sculpture-copper {
      background: linear-gradient(145deg, rgba(200, 117, 68, 0.45), rgba(76, 41, 28, 0.90));
    }

    .circle-sculpture-champagne {
      background: linear-gradient(145deg, rgba(230, 196, 132, 0.26), rgba(52, 27, 18, 0.90));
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
        <a href="#" class="inline-flex items-center leading-none text-ivory hover:text-champagne transition shrink-0">
          <span id="header-name" class="font-bold-force text-ivory">${escapeHtml(profile.fullName)}</span>
        </a>

        <nav class="hidden lg:flex items-center gap-8 leading-none text-ivory/75">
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
            <h1 id="hero-name" class="text-ivory">${escapeHtml(profile.fullName)}</h1>
            ${hasText(profile.headline) ? `<h2 class="text-champagne">${escapeHtml(profile.headline)}</h2>` : ''}
          </div>

          ${hasText(profile.bio) ? `<p id="hero-bio" class="text-ivory/80 leading-relaxed max-w-xl">${escapeHtml(profile.bio)}</p>` : ''}

          <div class="flex flex-wrap items-center gap-3 pt-1">
            <a href="#contact" class="btn-uniform">
              <span>Contacter</span>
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

    ${experiencesHtml}
    ${skillsHtml}
    ${educationsCertsHtml}
    ${servicesHtml}
    ${projectsHtml}
    ${blogHtml}

    <section id="contact" class="py-16 sm:py-20 px-5 sm:px-8 border-t border-champagne/15">
      <div class="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div class="lg:col-span-5 space-y-5">
          <p class="tracking-[0.22em] text-champagne">Contact</p>
          <h2 class="text-ivory leading-tight">${escapeHtml(profile.fullName)}</h2>
          ${
            contactDetailsHtml
              ? `<div class="space-y-3 text-ivory/80">${contactDetailsHtml}</div>`
              : ''
          }
        </div>

        <div class="lg:col-span-7">
          <form onsubmit="submitContactForm(event)" class="cat-panel rounded-3xl p-6 sm:p-8 space-y-4">
            <h3 class="text-ivory">Envoyer un message</h3>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label class="block tracking-[0.16em] text-champagne/85 mb-1.5">Votre nom *</label>
                <input id="contact-name" type="text" required placeholder="Nom ou organisation" class="w-full px-4 py-2.5 rounded-xl bg-velvet/80 border border-champagne/20 text-ivory placeholder-ivory/35 focus:border-champagne focus:outline-none">
              </div>
              <div>
                <label class="block tracking-[0.16em] text-champagne/85 mb-1.5">Téléphone *</label>
                <input id="contact-phone-input" type="text" required placeholder="+225..." class="w-full px-4 py-2.5 rounded-xl bg-velvet/80 border border-champagne/20 text-ivory placeholder-ivory/35 focus:border-champagne focus:outline-none">
              </div>
            </div>

            <div>
              <label class="block tracking-[0.16em] text-champagne/85 mb-1.5">Email</label>
              <input id="contact-email-input" type="email" placeholder="email@domaine.com" class="w-full px-4 py-2.5 rounded-xl bg-velvet/80 border border-champagne/20 text-ivory placeholder-ivory/35 focus:border-champagne focus:outline-none">
            </div>

            <div>
              <label class="block tracking-[0.16em] text-champagne/85 mb-1.5">Message *</label>
              <textarea id="contact-message" rows="4" required placeholder="Précisez votre demande..." class="w-full px-4 py-2.5 rounded-xl bg-velvet/80 border border-champagne/20 text-ivory placeholder-ivory/35 focus:border-champagne focus:outline-none"></textarea>
            </div>

            <button type="submit" class="btn-uniform">
              <span>Envoyer</span>
              <i data-lucide="send" class="w-3.5 h-3.5"></i>
            </button>
          </form>
        </div>
      </div>
    </section>

    <footer class="py-8 px-5 sm:px-8 border-t border-champagne/15 text-ivory/55">
      <div class="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
        <p>© <span id="current-year"></span> <span id="footer-name" class="text-ivory/85">${escapeHtml(profile.fullName)}</span></p>
      </div>
    </footer>
  </div>

  ${floatingWhatsappHtml}

  <div id="toast" class="fixed bottom-6 right-6 z-50 translate-y-24 opacity-0 transition-all duration-300 pointer-events-none">
    <div class="px-5 py-3.5 rounded-2xl bg-velvet/95 border border-champagne/45 text-ivory shadow-2xl flex items-center gap-3 max-w-sm backdrop-blur-md">
      <span class="w-2.5 h-2.5 rounded-full bg-champagne shrink-0 shadow-[0_0_10px_#E6C484]"></span>
      <p id="toast-text"></p>
    </div>
  </div>

  <script>
    lucide.createIcons();
    document.getElementById('current-year').textContent = new Date().getFullYear();

    const SERVICES_DATA = ${servicesJson};
    const PROJECTS_DATA = ${projectsJson};
    let activeRealisationIndex = 0;

    function selectSubject(index) {
      const srv = Array.isArray(SERVICES_DATA) ? SERVICES_DATA[index] : null;
      const textarea = document.getElementById('contact-message');
      if (!srv || !textarea) return;
      const label = srv.name || srv.title || '';
      if (label && !textarea.value.trim()) {
        textarea.value = \`Bonjour, je souhaite commander : \${label}.\`;
      }
      textarea.focus();
    }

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
          \${leadTitle ? \`<h3 class="text-ivory">\${leadTitle}</h3>\` : ''}
          \${leadDesc ? \`<p class="text-ivory/85 leading-relaxed">\${leadDesc}</p>\` : ''}
          \${
            total > 1
              ? \`<div class="pt-2">
                  <button type="button" onclick="nextRealisationCard()" class="btn-uniform">
                    <span>Voir la suite</span>
                    <i data-lucide="arrow-right" class="w-4 h-4"></i>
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
              \${leadTitle ? \`<h3 class="text-ivory truncate">\${leadTitle}</h3>\` : ''}
              \${leadDesc ? \`<p class="text-ivory/75 line-clamp-2">\${leadDesc}</p>\` : ''}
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
                    \${nextTitle ? \`<h3 class="text-ivory truncate">\${nextTitle}</h3>\` : ''}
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

export default async function handler(req, res) {
  const pk = process.env.IVOIRE_PRO_PK || DEFAULT_PK;
  const siteData = await loadIvoireSiteData(pk);
  const html = renderGabaritHtml(siteData);

  res.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate=600');
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.status(200).send(html);
}