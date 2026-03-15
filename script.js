/* ═══════════════════════════════════════════════
   ROYAL DASTARKHAN — MAIN JAVASCRIPT
   Three.js 3D Hero · GSAP Animations · Interactive Menu
   ═══════════════════════════════════════════════ */

'use strict';

// ════════════════════════════════════════════════
// GSAP + ScrollTrigger Registration
// ════════════════════════════════════════════════
gsap.registerPlugin(ScrollTrigger);

// ════════════════════════════════════════════════
// 1. THREE.JS HERO CANVAS — Floating Spice Particles
// ════════════════════════════════════════════════
(function initHeroThreeJS() {
  const canvas = document.getElementById('hero-canvas');
  if (!canvas || typeof THREE === 'undefined') return;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setClearColor(0x080604, 1);

  const scene = new THREE.Scene();

  // ===== Lighting =====

  // Soft ambient light
  const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
  scene.add(ambientLight);

  // Main spotlight from front
  const directionalLight = new THREE.DirectionalLight(0xffffff, 1);
  directionalLight.position.set(5, 5, 5);
  scene.add(directionalLight);

  // Warm golden fill light
  const warmLight = new THREE.PointLight(0xffcc88, 1.2, 10);
  warmLight.position.set(0, 2, 3);
  scene.add(warmLight);

  const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 100);
  camera.position.z = 3;

  // ─ Particles
  const PARTICLE_COUNT = 260;
  const positions = new Float32Array(PARTICLE_COUNT * 3);
  const scales = new Float32Array(PARTICLE_COUNT);
  const speeds = new Float32Array(PARTICLE_COUNT);
  const offsets = new Float32Array(PARTICLE_COUNT);

  for (let i = 0; i < PARTICLE_COUNT; i++) {
    positions[i * 3 + 0] = (Math.random() - 0.5) * 12;
    positions[i * 3 + 1] = (Math.random() - 0.5) * 8;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 5;
    scales[i] = Math.random() * 2.5 + 0.5;
    speeds[i] = Math.random() * 0.3 + 0.08;
    offsets[i] = Math.random() * Math.PI * 2;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aScale', new THREE.BufferAttribute(scales, 1));

  // Custom shader for golden glowing particles
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: renderer.getPixelRatio() },
    },
    vertexShader: `
      attribute float aScale;
      uniform float uTime;
      uniform float uPixelRatio;
      
      void main() {
        vec4 modelPos = modelMatrix * vec4(position, 1.0);
        modelPos.y += sin(uTime * 0.4 + position.x * 0.5) * 0.15;
        modelPos.x += cos(uTime * 0.3 + position.z * 0.4) * 0.1;
        
        vec4 viewPos = viewMatrix * modelPos;
        gl_Position  = projectionMatrix * viewPos;
        gl_PointSize = aScale * uPixelRatio * (40.0 / -viewPos.z);
      }
    `,
    fragmentShader: `
      void main() {
        vec2 uv = gl_PointCoord.xy - 0.5;
        float d = length(uv);
        if (d > 0.5) discard;
        
        float alpha = 1.0 - smoothstep(0.0, 0.5, d);
        alpha = pow(alpha, 1.5);
        
        // Gold color with subtle variation
        vec3 innerColor = vec3(0.98, 0.90, 0.55);
        vec3 outerColor = vec3(0.72, 0.50, 0.18);
        vec3 color = mix(outerColor, innerColor, alpha);
        
        gl_FragColor = vec4(color, alpha * 0.7);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const particles = new THREE.Points(geo, mat);
  scene.add(particles);

  // ─ Floating geometric ornaments (octahedra)
  const ornamentGeo = new THREE.OctahedronGeometry(0.08, 0);
  const ornamentMat = new THREE.MeshBasicMaterial({
    color: 0xC9A84C,
    wireframe: true,
    transparent: true,
    opacity: 0.35,
  });

  const ornaments = [];
  for (let i = 0; i < 12; i++) {
    const mesh = new THREE.Mesh(ornamentGeo, ornamentMat.clone());
    mesh.position.set(
      (Math.random() - 0.5) * 10,
      (Math.random() - 0.5) * 6,
      (Math.random() - 0.5) * 4
    );
    mesh.userData.speed = Math.random() * 0.5 + 0.2;
    mesh.userData.offset = Math.random() * Math.PI * 2;
    mesh.userData.rotSpeed = (Math.random() - 0.5) * 0.02;
    scene.add(mesh);
    ornaments.push(mesh);
  }

  // ─ Ambient fog-like plane
  const fogGeo = new THREE.PlaneGeometry(20, 12);
  const fogMat = new THREE.MeshBasicMaterial({
    color: 0x1A1208,
    transparent: true,
    opacity: 0.45,
  });
  const fogPlane = new THREE.Mesh(fogGeo, fogMat);
  fogPlane.position.z = -2;
  scene.add(fogPlane);

  // ─ Mouse parallax
  let mouseX = 0, mouseY = 0;
  let targetX = 0, targetY = 0;

  window.addEventListener('mousemove', (e) => {
    mouseX = (e.clientX / window.innerWidth - 0.5) * 0.8;
    mouseY = (e.clientY / window.innerHeight - 0.5) * 0.5;
  });

  // ─ Render loop
  let clock = { start: Date.now() };
  function animate() {
    requestAnimationFrame(animate);
    const elapsed = (Date.now() - clock.start) / 1000;

    mat.uniforms.uTime.value = elapsed;

    targetX += (mouseX - targetX) * 0.05;
    targetY += (mouseY - targetY) * 0.05;
    particles.rotation.y = targetX * 0.5;
    particles.rotation.x = -targetY * 0.3;

    ornaments.forEach((o) => {
      o.rotation.x += o.userData.rotSpeed;
      o.rotation.y += o.userData.rotSpeed * 1.3;
      o.position.y += Math.sin(elapsed * o.userData.speed + o.userData.offset) * 0.003;
    });

    renderer.render(scene, camera);
  }
  animate();

  // ─ Resize
  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    mat.uniforms.uPixelRatio.value = renderer.getPixelRatio();
  });
})();

// ════════════════════════════════════════════════
// 2. STEAM PARTICLES (CSS-based)
// ════════════════════════════════════════════════
(function initSteam() {
  const container = document.getElementById('steam-container');
  if (!container) return;

  function createSteam() {
    const p = document.createElement('div');
    p.classList.add('steam-particle');
    p.style.left = (20 + Math.random() * 60) + '%';
    p.style.width = (3 + Math.random() * 6) + 'px';
    p.style.height = p.style.width;
    const duration = 4 + Math.random() * 4;
    p.style.animationDuration = duration + 's';
    p.style.animationDelay = (Math.random() * 3) + 's';
    container.appendChild(p);
    setTimeout(() => p.remove(), (duration + 3) * 1000);
  }

  // Spawn bursts
  for (let i = 0; i < 15; i++) setTimeout(createSteam, i * 180);
  setInterval(createSteam, 400);
})();

// ════════════════════════════════════════════════
// 3. HERO ENTRANCE ANIMATION
// ════════════════════════════════════════════════
(function heroEntrance() {
  const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });

  // Set initial 3D tilt on the WRAPPER (not the h1) to avoid Chrome's
  // background-clip:text + 3D transform rendering bug
  gsap.set('#hero-title-3d-wrapper', { rotateX: 18, rotateY: -8, transformPerspective: 900, transformOrigin: 'center center' });

  tl.to('#hero-pre-title', { opacity: 1, y: 0, duration: 0.8, delay: 0.3 })
    .to('#hero-divider-top', { width: '300px', duration: 1.0 }, '-=0.3')
    .to('.hero-title-line1', { opacity: 1, y: 0, duration: 0.9 }, '-=0.6')
    .to('.hero-title-line2', { opacity: 1, y: 0, duration: 0.9 }, '-=0.6')
    // Settle the 3D tilt to a subtle resting angle (on wrapper)
    .to('#hero-title-3d-wrapper', { rotateX: 4, rotateY: -2, duration: 1.4, ease: 'power2.out' }, '-=0.8')
    .to('#hero-divider-bottom', { width: '300px', duration: 1.0 }, '-=1.0')
    .to('#hero-tagline', { opacity: 1, y: 0, duration: 0.8 }, '-=0.5')
    .to('#hero-sub-tagline', { opacity: 0.8, y: 0, duration: 0.7 }, '-=0.4')
    .to('#hero-buttons', { opacity: 1, y: 0, duration: 0.7 }, '-=0.3');
})();

// ════════════════════════════════════════════════
// 3B. HERO TITLE 3D MOUSE PARALLAX
// ════════════════════════════════════════════════
(function initHeroTitleParallax() {
  const heroSection = document.getElementById('hero');
  if (!heroSection) return;

  // Resting angles (set after entrance animation settles)
  const REST_X = 4, REST_Y = -2;
  const MAX_TILT = 6;
  let isHeroVisible = true;

  window.addEventListener('mousemove', (e) => {
    if (!isHeroVisible) return;
    const cx = window.innerWidth / 2;
    const cy = window.innerHeight / 2;
    const nx = (e.clientX - cx) / cx; // -1 to 1
    const ny = (e.clientY - cy) / cy; // -1 to 1

    const targetX = REST_X + (-ny * MAX_TILT);
    const targetY = REST_Y + (nx * MAX_TILT);

    gsap.to('#hero-title-3d-wrapper', {
      rotateX: targetX,
      rotateY: targetY,
      duration: 1.4,
      ease: 'power2.out',
      overwrite: 'auto',
    });
  });

  // Stop parallax when hero scrolls out of view
  ScrollTrigger.create({
    trigger: '#hero',
    start: 'top top',
    end: 'bottom top',
    onLeave: () => { isHeroVisible = false; },
    onEnterBack: () => { isHeroVisible = true; },
  });
})();

// ════════════════════════════════════════════════
// 4. NAVBAR SCROLL BEHAVIOR
// ════════════════════════════════════════════════
(function initNavbar() {
  const navbar = document.getElementById('navbar');
  const hamburger = document.getElementById('hamburger');
  const navLinks = document.getElementById('nav-links');

  ScrollTrigger.create({
    start: 80,
    onEnter: () => navbar.classList.add('scrolled'),
    onLeaveBack: () => navbar.classList.remove('scrolled'),
  });

  hamburger.addEventListener('click', () => {
    navLinks.classList.toggle('mobile-open');
  });

  navLinks.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', () => navLinks.classList.remove('mobile-open'));
  });
})();

// ════════════════════════════════════════════════
// 5. SCROLL REVEAL ANIMATIONS
// ════════════════════════════════════════════════
(function initReveal() {
  const revealEls = document.querySelectorAll('.reveal, .reveal-left, .reveal-right');

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const el = entry.target;
        const delay = el.dataset.delay || 0;
        setTimeout(() => el.classList.add('revealed'), parseFloat(delay) * 1000);
        observer.unobserve(el);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -60px 0px' });

  revealEls.forEach(el => observer.observe(el));

  // Staggered children reveal
  document.querySelectorAll('.about-stats .stat-item').forEach((el, i) => {
    el.style.transitionDelay = `${i * 0.15}s`;
  });
  document.querySelectorAll('.dish-card').forEach((el, i) => {
    el.style.transitionDelay = `${i * 0.1}s`;
  });
  document.querySelectorAll('.menu-item').forEach((el, i) => {
    el.style.transitionDelay = `${(i % 6) * 0.05}s`;
  });
})();

// ════════════════════════════════════════════════
// 6. COUNTER ANIMATION (About Section Stats)
// ════════════════════════════════════════════════
(function initCounters() {
  const counterEls = document.querySelectorAll('.stat-number[data-target]');
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const el = entry.target;
      const target = parseInt(el.dataset.target);
      const duration = 2000;
      const start = Date.now();

      function update() {
        const elapsed = Date.now() - start;
        const progress = Math.min(elapsed / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        el.textContent = Math.floor(eased * target).toLocaleString();
        if (progress < 1) requestAnimationFrame(update);
        else el.textContent = target.toLocaleString();
      }
      update();
      observer.unobserve(el);
    });
  }, { threshold: 0.5 });

  counterEls.forEach(el => observer.observe(el));
})();

// ════════════════════════════════════════════════
// 7. DISHES CAROUSEL
// ════════════════════════════════════════════════
(function initDishCarousel() {
  const carousel = document.getElementById('dishes-carousel');
  const prevBtn = document.getElementById('dish-prev');
  const nextBtn = document.getElementById('dish-next');
  const dotsWrap = document.getElementById('carousel-dots');
  if (!carousel) return;

  const cards = Array.from(carousel.querySelectorAll('.dish-card'));
  let current = 0;
  let cardsPerView = getCardsPerView();
  const total = Math.ceil(cards.length / cardsPerView);

  function getCardsPerView() {
    if (window.innerWidth < 640) return 1;
    if (window.innerWidth < 900) return 2;
    return 3;
  }

  // Build dots
  function buildDots() {
    dotsWrap.innerHTML = '';
    const count = Math.ceil(cards.length / getCardsPerView());
    for (let i = 0; i < count; i++) {
      const d = document.createElement('span');
      d.classList.add('carousel-dot');
      if (i === current) d.classList.add('active');
      d.addEventListener('click', () => goTo(i));
      dotsWrap.appendChild(d);
    }
  }

  function updateDots() {
    dotsWrap.querySelectorAll('.carousel-dot').forEach((d, i) => {
      d.classList.toggle('active', i === current);
    });
  }

  function goTo(index) {
    cardsPerView = getCardsPerView();
    const max = Math.ceil(cards.length / cardsPerView) - 1;
    current = Math.max(0, Math.min(index, max));
    const cardWidth = cards[0].offsetWidth + 24; // gap 1.5rem
    gsap.to(carousel, {
      x: -current * cardsPerView * cardWidth,
      duration: 0.7,
      ease: 'power3.out',
    });
    updateDots();
  }

  prevBtn.addEventListener('click', () => goTo(current - 1));
  nextBtn.addEventListener('click', () => goTo(current + 1));

  // Touch swipe
  let touchStartX = 0;
  carousel.addEventListener('touchstart', e => { touchStartX = e.touches[0].clientX; }, { passive: true });
  carousel.addEventListener('touchend', e => {
    const diff = touchStartX - e.changedTouches[0].clientX;
    if (Math.abs(diff) > 50) goTo(diff > 0 ? current + 1 : current - 1);
  });

  // 3D tilt on hover

  cards.forEach(card => {

    card.addEventListener("mousemove", (e) => {

      const rect = card.getBoundingClientRect();

      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      const centerX = rect.width / 2;
      const centerY = rect.height / 2;

      const rotateX = -(y - centerY) / 12;
      const rotateY = (x - centerX) / 12;

      gsap.to(card, {
        rotateX: rotateX,
        rotateY: rotateY,
        scale: 1.05,
        y: -10,
        duration: 0.25,
        ease: "power2.out",
        transformPerspective: 900,
        transformOrigin: "center"
      });

    });

    card.addEventListener("mouseleave", () => {

      gsap.to(card, {
        rotateX: 0,
        rotateY: 0,
        scale: 1,
        y: 0,
        duration: 0.6,
        ease: "power3.out"
      });

    });

  });


  window.addEventListener('resize', () => { buildDots(); goTo(current); });
  buildDots();
})();

// ════════════════════════════════════════════════
// 8. 3D BOOK MENU — Scroll-Controlled Page Turns
// ════════════════════════════════════════════════
(function initBookMenu() {
  const bookScene  = document.getElementById('book-menu-scene');
  const book       = document.getElementById('book');
  const frontCover = document.getElementById('front-cover');
  const scrollHint = document.getElementById('book-scroll-hint');
  const pageLabel  = document.getElementById('book-page-label');
  const prevBtn    = document.getElementById('book-prev-btn');
  const nextBtn    = document.getElementById('book-next-btn');
  if (!book || !frontCover) return;

  const spreads = Array.from(document.querySelectorAll('.book-spread'));
  const TOTAL_STEPS = spreads.length + 2; // open cover + 6 spreads + close cover
  // step 0 = book appears, step 1 = cover opens, steps 2-7 = page turns, step 8 = close
  let currentStep = 0;
  let isAnimating = false;
  let bookActive  = false;

  const PAGE_LABELS = [
    'The Royal Menu',
    'Opening the Book…',
    'Chapter I — Chef\'s Specials',
    'Chapter II — Vegetarian',
    'Chapter III — Mughal Meats',
    'Chapter IV — Biryani Chronicles',
    'Chapter V — Sweet Finale',
    'Chapter VI — Royal Beverages',
    'The Royal Dastarkhan',
  ];

  // Initial state — all spreads invisible, front cover on top
  spreads.forEach(s => { gsap.set(s, { rotateY: 0, zIndex: 5 }); });
  gsap.set(frontCover, { rotateY: 0, zIndex: 10 });

  function updateLabel(step) {
    const label = PAGE_LABELS[Math.min(step, PAGE_LABELS.length - 1)] || '';
    if (pageLabel) gsap.to(pageLabel, { opacity: 0, duration: 0.2, onComplete: () => {
      pageLabel.textContent = label;
      gsap.to(pageLabel, { opacity: 1, duration: 0.3 });
    }});
  }

  // Open cover (step 0→1)
  function openCover(done) {
    isAnimating = true;
    gsap.to(frontCover, {
      rotateY: -165,
      duration: 1.1,
      ease: 'power2.inOut',
      transformOrigin: 'left center',
      onComplete: () => { isAnimating = false; if(done) done(); },
    });
    // Subtle book tilt
    gsap.to(book, { rotateX: 5, rotateY: 2, duration: 1.0, ease: 'power2.inOut' });
  }

  // Close cover (for back navigation)
  function closeCover(done) {
    isAnimating = true;
    gsap.to(frontCover, {
      rotateY: 0,
      duration: 0.9,
      ease: 'power2.inOut',
      transformOrigin: 'left center',
      onComplete: () => { isAnimating = false; if(done) done(); },
    });
    gsap.to(book, { rotateX: 8, rotateY: -5, duration: 0.9, ease: 'power2.inOut' });
  }

  // Turn page forward (spreadIndex 0–5)
  function turnPageForward(spreadIndex, done) {
    isAnimating = true;
    const spread = spreads[spreadIndex];
    // Bring this spread above previous
    gsap.set(spread, { zIndex: 6 + spreadIndex });
    gsap.to(spread, {
      rotateY: -180,
      duration: 0.85,
      ease: 'power2.inOut',
      transformOrigin: 'left center',
      onComplete: () => { spread.classList.add('turned'); isAnimating = false; if(done) done(); },
    });
    // Page curl shadow
    gsap.to(book, {
      rotateY: 0 + (spreadIndex * 0.8),
      duration: 0.85,
      ease: 'power2.inOut',
    });
  }

  // Turn page backward
  function turnPageBackward(spreadIndex, done) {
    isAnimating = true;
    const spread = spreads[spreadIndex];
    gsap.to(spread, {
      rotateY: 0,
      duration: 0.85,
      ease: 'power2.inOut',
      transformOrigin: 'left center',
      onComplete: () => { spread.classList.remove('turned'); isAnimating = false; if(done) done(); },
    });
    gsap.to(book, {
      rotateY: -5 + (spreadIndex * 0.8),
      duration: 0.85,
      ease: 'power2.inOut',
    });
  }

  // Close book (after last spread)
  function closeBook(done) {
    isAnimating = true;
    gsap.to(frontCover, {
      rotateY: 0,
      duration: 1.0,
      ease: 'power2.inOut',
      transformOrigin: 'left center',
    });
    // Also un-turn all spreads quickly
    spreads.forEach((s, i) => {
      gsap.to(s, { rotateY: 0, duration: 0.5, delay: i * 0.04 });
      s.classList.remove('turned');
    });
    gsap.to(book, { rotateX: 8, rotateY: -5, duration: 1.0, ease: 'power2.inOut',
      onComplete: () => { isAnimating = false; if(done) done(); }
    });
  }

  function goForward() {
    if (isAnimating) return;
    if (currentStep === 0) {
      currentStep = 1;
      openCover();
      updateLabel(1);
    } else if (currentStep >= 1 && currentStep <= spreads.length) {
      const si = currentStep - 1;
      turnPageForward(si);
      currentStep++;
      updateLabel(currentStep);
    } else {
      // Last step — close and release pin
      closeBook(() => {
        bookActive = false;
        // Resume normal scroll
        st.disable();
        window.scrollBy(0, 1);
        setTimeout(() => st.enable(), 800);
      });
    }
  }

  function goBackward() {
    if (isAnimating || currentStep === 0) return;
    if (currentStep === 1) {
      closeCover();
      currentStep = 0;
      updateLabel(0);
    } else if (currentStep <= spreads.length + 1) {
      const si = currentStep - 2;
      if (si >= 0) { turnPageBackward(si); }
      currentStep--;
      updateLabel(currentStep);
    }
  }

  // Wheel interception
  let wheelAccum = 0;
  const WHEEL_THRESH = 80;

  function onWheel(e) {
    if (!bookActive) return;
    e.preventDefault();
    wheelAccum += e.deltaY;
    if (Math.abs(wheelAccum) >= WHEEL_THRESH) {
      if (wheelAccum > 0) goForward();
      else goBackward();
      wheelAccum = 0;
    }
  }

  // Touch scroll interception
  let touchStartY = 0;
  function onTouchStart(e) { touchStartY = e.touches[0].clientY; }
  function onTouchEnd(e) {
    if (!bookActive) return;
    const diff = touchStartY - e.changedTouches[0].clientY;
    if (Math.abs(diff) > 40) {
      if (diff > 0) goForward(); else goBackward();
    }
  }

  // Nav buttons
  if (prevBtn) prevBtn.addEventListener('click', goBackward);
  if (nextBtn) nextBtn.addEventListener('click', goForward);

  // GSAP ScrollTrigger pin
  const st = ScrollTrigger.create({
    trigger: '#menu',
    pin: true,
    start: 'top top',
    end: '+=3200',
    scrub: false,
    onEnter: () => {
      bookActive = true;
      if (scrollHint) {
        gsap.to(scrollHint, { opacity: 1, y: 0, duration: 0.6 });
        scrollHint.classList.add('visible');
      }
      // Animate book in
      gsap.from(book, { scale: 0.85, opacity: 0, duration: 0.8, ease: 'back.out(1.2)' });
      updateLabel(0);
    },
    onLeave: () => { bookActive = false; },
    onLeaveBack: () => {
      bookActive = false;
      if (currentStep > 0) { closeBook(); currentStep = 0; }
    },
    onEnterBack: () => { bookActive = true; },
  });

  // Attach wheel/touch listeners globally (prevent default only when active)
  window.addEventListener('wheel', onWheel, { passive: false });
  window.addEventListener('touchstart', onTouchStart, { passive: true });
  window.addEventListener('touchend', onTouchEnd, { passive: true });
})();

// OLD MENU DATA (kept as reference, no longer used)
const _UNUSED_MENU_DATA = {
  veg: [
    { name: 'Shahi Paneer', desc: 'Cottage cheese in rich tomato-cream-cashew gravy, flavoured with kewra water', price: '₹ 320', veg: true },
    { name: 'Malai Kofta', desc: 'Soft cottage cheese dumplings in velvety white makhani sauce', price: '₹ 290', veg: true },
    { name: 'Dal Makhani', desc: 'Slow-simmered black lentils, Amul butter, cream, smoked cumin — 18-hour process', price: '₹ 340', veg: true },
    { name: 'Nawabi Bhindi', desc: 'Crispy okra with onion, tomato, and royal masala, dry preparation', price: '₹ 260', veg: true },
    { name: 'Dahi Ke Kebab', desc: 'Hung curd and paneer patties with green chutney, lightly pan-fried', price: '₹ 280', veg: true },
    { name: 'Palak Lasooni', desc: 'Fresh spinach purée with garlic tadka, finished with cream and butter', price: '₹ 245', veg: true },
    { name: 'Aloo Dum Banarasi', desc: 'Baby potatoes slow-cooked in a spicy Banaras-style yoghurt gravy', price: '₹ 220', veg: true },
    { name: 'Peshwari Naan', desc: 'Butter naan stuffed with sweetened coconut and almond filling', price: '₹ 95', veg: true },
  ],
  nonveg: [
    { name: 'Butter Chicken', desc: 'Tandoori chicken in our signature tomato-cream sauce, mildly spiced', price: '₹ 420', veg: false },
    { name: 'Nihari Gosht', desc: 'Slow-braised lamb shank in bone marrow broth with whole spices — a Mughal treasure', price: '₹ 520', veg: false },
    { name: 'Mutton Rogan Josh', desc: 'Tender Kashmiri lamb in aromatic oil with dried red chillies and fennel', price: '₹ 490', veg: false },
    { name: 'Prawn Malabar Curry', desc: 'King prawns in coconut-tomato gravy with curry leaf tempering, South Indian style', price: '₹ 550', veg: false },
    { name: 'Chicken Qorma', desc: 'Mughal-style chicken in cashew-cream-saffron gravy — royal and delicate', price: '₹ 390', veg: false },
    { name: 'Galouti Kebab (Mutton)', desc: 'Melt-in-mouth patties of aged minced lamb with 100 spices, Lucknowi style', price: '₹ 460', veg: false },
    { name: 'Egg Shahi Curry', desc: 'Boiled eggs in a rich onion-tomato-coconut gravy with boiled egg halves', price: '₹ 260', veg: false },
    { name: 'Fish Amritsari', desc: 'Crispy fried Basa or Rohu fish with ajwain, ginger, green chutney', price: '₹ 350', veg: false },
  ],
  kebabs: [
    { name: 'Kakori Seekh Kebab', desc: 'Minced lamb with rose essence, raw papaya, pure ghee — grilled on charcoal', price: '₹ 560', veg: false },
    { name: 'Boti Kebab', desc: 'Cubed marinated lamb grilled in tandoor, garnished with chaat masala', price: '₹ 520', veg: false },
    { name: 'Murgh Malai Tikka', desc: 'Boneless chicken in cream, cheese, cardamom — snow-white smoky delicacy', price: '₹ 380', veg: false },
    { name: 'Shahi Paneer Tikka', desc: 'Cottage cheese in saffron-cashew marinade, tandoor-kissed with bell peppers', price: '₹ 420', veg: true },
    { name: 'Murgh Tangdi Kebab', desc: 'Whole chicken legs in a double marinade — smoky, juicy, and tender', price: '₹ 440', veg: false },
    { name: 'Mushroom Seekh Kebab', desc: 'Mixed mushrooms, cottage cheese, herbs — on charcoal skewer, velvety texture', price: '₹ 340', veg: true },
  ],
  biryani: [
    { name: 'Hyderabadi Dum Biryani (Mutton)', desc: 'Aged Basmati + marinated mutton, sealed dum, 22 spices, saffron milk', price: '₹ 680', veg: false },
    { name: 'Hyderabadi Dum Biryani (Chicken)', desc: 'Classic Hyderabadi preparation with tender chicken pieces and caramelized onions', price: '₹ 560', veg: false },
    { name: 'Awadhi Vegetable Biryani', desc: 'Mixed vegetables and paneer in Lucknowi-style fragrant rice', price: '₹ 420', veg: true },
    { name: 'Prawn Biryani', desc: 'Coastal-style biryani with tiger prawns, coconut, and coastal spices', price: '₹ 720', veg: false },
    { name: 'Egg Biryani', desc: 'Whole roasted eggs layered between saffron basmati rice', price: '₹ 340', veg: false },
    { name: 'Nizam\'s Grand Thali', desc: 'A royal 12-course spread — biryani, 3 curries, kebabs, raita, desserts', price: '₹ 1,200', veg: false },
  ],
  desserts: [
    { name: 'Shahi Tukda', desc: 'Royal fried bread pudding soaked in saffron rabri, garnished with silver leaf', price: '₹ 180', veg: true },
    { name: 'Phirni', desc: 'Chilled rice pudding with rose water and cardamom, served in earthen matkas', price: '₹ 150', veg: true },
    { name: 'Gulab Jamun (warm)', desc: 'Soft milk-solid dumplings in warm saffron-rose syrup, served with cream', price: '₹ 120', veg: true },
    { name: 'Rabri Faluda', desc: 'Rich condensed milk with rose syrup, falooda noodles, and basil seeds', price: '₹ 160', veg: true },
    { name: 'Kulfi Falooda', desc: 'Dense traditional Indian ice cream with pistachio, served with pink falooda', price: '₹ 175', veg: true },
    { name: 'Double Ka Meetha', desc: 'Hyderabadi bread halwa with khoya, dry fruits, and fragrant cardamom', price: '₹ 155', veg: true },
  ],
  drinks: [
    { name: 'Royal Saffron Lassi', desc: 'Thick yoghurt drink swirled with Kashmiri saffron and rose water', price: '₹ 120', veg: true },
    { name: 'Kesar Thandai', desc: 'Chilled milk with saffron, almonds, rose petals, fennel — Holi favourite', price: '₹ 110', veg: true },
    { name: 'Bel Sherbet', desc: 'Fresh wood-apple juice with jaggery and a pinch of rock salt', price: '₹ 90', veg: true },
    { name: 'Shahi Sharbat', desc: 'House special drink with watermelon, mint, kewra water, and balsamic reduction', price: '₹ 130', veg: true },
    { name: 'Masala Chai (Royal)', desc: 'House blend chai with saffron, cardamom, and a rose petal garnish', price: '₹ 80', veg: true },
    { name: 'Virgin Mojito Desi', desc: 'Lime, mint, black salt, jaljeera twist — refreshingly Indian', price: '₹ 100', veg: true },
  ],
};

/* initMenu() removed — replaced by initBookMenu() above */

// ════════════════════════════════════════════════
// 9. REVIEWS SLIDER
// ════════════════════════════════════════════════
(function initReviews() {
  const slider = document.getElementById('reviews-slider');
  const prevBtn = document.getElementById('review-prev');
  const nextBtn = document.getElementById('review-next');
  if (!slider) return;

  const cards = Array.from(slider.querySelectorAll('.review-card'));
  let current = 0;

  function getVisible() {
    if (window.innerWidth < 640) return 1;
    if (window.innerWidth < 900) return 2;
    return 3;
  }

  function goTo(idx) {
    const visible = getVisible();
    const max = Math.max(0, cards.length - visible);
    current = Math.max(0, Math.min(idx, max));
    const cardW = cards[0].offsetWidth + 24;
    gsap.to(slider, { x: -current * cardW, duration: 0.6, ease: 'power3.out' });
  }

  prevBtn.addEventListener('click', () => goTo(current - 1));
  nextBtn.addEventListener('click', () => goTo(current + 1));

  // Touch
  let startX = 0;
  slider.addEventListener('touchstart', e => { startX = e.touches[0].clientX; }, { passive: true });
  slider.addEventListener('touchend', e => {
    const diff = startX - e.changedTouches[0].clientX;
    if (Math.abs(diff) > 50) goTo(diff > 0 ? current + 1 : current - 1);
  });

  // Auto-advance
  let autoTimer = setInterval(() => goTo(current + 1 > cards.length - getVisible() ? 0 : current + 1), 5000);
  slider.addEventListener('mouseenter', () => clearInterval(autoTimer));
  slider.addEventListener('mouseleave', () => {
    autoTimer = setInterval(() => goTo(current + 1 > cards.length - getVisible() ? 0 : current + 1), 5000);
  });
})();

// ════════════════════════════════════════════════
// 10. GALLERY LIGHTBOX
// ════════════════════════════════════════════════
(function initGallery() {
  const lightbox = document.getElementById('lightbox');
  const lbImg = document.getElementById('lightbox-img');
  const lbCaption = document.getElementById('lightbox-caption');
  const lbClose = document.getElementById('lightbox-close');

  document.querySelectorAll('.gallery-item').forEach(item => {
    item.addEventListener('click', () => {
      const img = item.querySelector('img');
      const caption = item.querySelector('.gallery-overlay span');
      lbImg.src = img.src;
      lbImg.alt = img.alt;
      lbCaption.textContent = caption ? caption.textContent : '';
      lightbox.classList.add('open');
      document.body.style.overflow = 'hidden';
    });
  });

  function closeLightbox() {
    lightbox.classList.remove('open');
    document.body.style.overflow = '';
    setTimeout(() => { lbImg.src = ''; }, 300);
  }

  lbClose.addEventListener('click', closeLightbox);
  lightbox.addEventListener('click', e => { if (e.target === lightbox) closeLightbox(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeLightbox(); });
})();

// ════════════════════════════════════════════════
// 11. PARALLAX HERO SCROLL
// ════════════════════════════════════════════════
(function initParallax() {
  gsap.to('#hero-content', {
    y: 120,
    ease: 'none',
    scrollTrigger: {
      trigger: '#hero',
      start: 'top top',
      end: 'bottom top',
      scrub: 1.5,
    }
  });
  gsap.to('#hero-canvas', {
    y: 80,
    ease: 'none',
    scrollTrigger: {
      trigger: '#hero',
      start: 'top top',
      end: 'bottom top',
      scrub: 2,
    }
  });
})();

// ════════════════════════════════════════════════
// 12. GSAP SECTION ENTRANCE ANIMATIONS
// ════════════════════════════════════════════════
(function initGSAPAnimations() {
  // Floating animation for gallery items
  document.querySelectorAll('.gallery-item').forEach((item, i) => {
    gsap.from(item, {
      opacity: 0,
      scale: 0.92,
      y: 30,
      duration: 0.7,
      delay: (i % 4) * 0.1,
      ease: 'power2.out',
      scrollTrigger: {
        trigger: item,
        start: 'top 88%',
      }
    });
  });

  // Chef section entrance
  gsap.from('.chef-section', {
    opacity: 0,
    y: 50,
    duration: 1,
    ease: 'power3.out',
    scrollTrigger: { trigger: '.chef-section', start: 'top 80%' }
  });

  // Review cards stagger
  gsap.from('.review-card', {
    opacity: 0,
    x: 40,
    duration: 0.7,
    stagger: 0.12,
    ease: 'power2.out',
    scrollTrigger: { trigger: '#reviews', start: 'top 75%' }
  });

  // Footer logo reveal
  gsap.from('.footer-logo', {
    opacity: 0,
    y: 20,
    duration: 0.8,
    ease: 'power2.out',
    scrollTrigger: { trigger: '#footer', start: 'top 90%' }
  });
})();

// ════════════════════════════════════════════════
// 13. RESERVATION FORM
// ════════════════════════════════════════════════
(function initReservation() {
  const form = document.getElementById('reservation-form');
  const success = document.getElementById('reservation-success');
  const dateInput = document.getElementById('res-date');

  // Set min date to today
  if (dateInput) {
    const today = new Date().toISOString().split('T')[0];
    dateInput.min = today;
  }

  if (!form) return;

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const btn = document.getElementById('res-submit');

    // Simple validation
    let valid = true;
    form.querySelectorAll('[required]').forEach(field => {
      if (!field.value.trim()) {
        valid = false;
        gsap.fromTo(field, { x: -6 }, { x: 0, duration: 0.5, ease: 'elastic.out(1, 0.3)' });
        field.style.borderColor = '#cc3333';
        setTimeout(() => field.style.borderColor = '', 2000);
      }
    });
    if (!valid) return;

    // Animate button
    btn.innerHTML = '<span>Confirming...</span>';
    btn.disabled = true;
    gsap.to(btn, { scale: 0.97, duration: 0.2 });

    setTimeout(() => {
      gsap.to(form, {
        opacity: 0, y: -20, duration: 0.4, onComplete: () => {
          form.style.display = 'none';
          success.style.display = 'block';
          gsap.from(success, { opacity: 0, y: 30, duration: 0.6, ease: 'back.out(1.7)' });
        }
      });
      btn.disabled = false;
      btn.innerHTML = '<span>Confirm Reservation</span><span class="btn-ornament">✦</span>';
    }, 1800);
  });
})();

// ════════════════════════════════════════════════
// 14. DISH ORDER BUTTONS (Feedback)
// ════════════════════════════════════════════════
document.querySelectorAll('.dish-order-btn').forEach(btn => {
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    const orig = btn.textContent;
    btn.textContent = '✓ Added!';
    btn.style.background = 'var(--gold)';
    btn.style.color = 'var(--dark)';
    gsap.fromTo(btn, { scale: 0.9 }, { scale: 1, duration: 0.4, ease: 'back.out(2)' });
    setTimeout(() => {
      btn.textContent = orig;
      btn.style.background = '';
      btn.style.color = '';
    }, 1800);
  });
});

// ════════════════════════════════════════════════
// 15. ACTIVE NAV LINK ON SCROLL
// ════════════════════════════════════════════════
(function initActiveNav() {
  const sections = document.querySelectorAll('section[id]');
  const links = document.querySelectorAll('.nav-links a');

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        links.forEach(link => {
          link.style.color = '';
          if (link.getAttribute('href') === '#' + entry.target.id) {
            link.style.color = 'var(--gold)';
          }
        });
      }
    });
  }, { rootMargin: '-40% 0px -50% 0px' });

  sections.forEach(s => observer.observe(s));
})();

// ════════════════════════════════════════════════
// 16. SMOOTH SCROLL FOR ANCHOR LINKS
// ════════════════════════════════════════════════
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
  anchor.addEventListener('click', (e) => {
    const target = document.querySelector(anchor.getAttribute('href'));
    if (target) {
      e.preventDefault();
      const offset = 80;
      const top = target.getBoundingClientRect().top + window.scrollY - offset;
      gsap.to(window, { scrollTo: { y: top, autoKill: false }, duration: 1.2, ease: 'power3.inOut' });
    }
  });
});

// ════════════════════════════════════════════════
// 17. RESIZE HANDLER — Debounced
// ════════════════════════════════════════════════
let resizeTimer;
window.addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    ScrollTrigger.refresh();
  }, 250);
});

// ════════════════════════════════════════════════
// 18. PAGE LOAD COMPLETE
// ════════════════════════════════════════════════
window.addEventListener('load', () => {
  document.body.style.opacity = 1;
  ScrollTrigger.refresh();
  console.log('%c✦ Royal Dastarkhan ✦', 'color: #C9A84C; font-family: serif; font-size: 18px; font-weight: bold;');
  console.log('%cWhere every plate tells the story of a dynasty.', 'color: #9B8E7A; font-size: 12px;');
});
