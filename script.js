/**
 * Portfolio JavaScript — Abdelkader Elassali
 * Interactive 3D Three.js Constellation, Typewriter, Filters, Modal, and Navigation
 */

document.addEventListener('DOMContentLoaded', () => {

  /* ==========================================================================
     1. INTERACTIVE 3D CONSTELLATION BACKGROUND (THREE.JS / CANVAS FALLBACK)
     ========================================================================== */
  const canvas = document.getElementById('bg-canvas');
  let mouseX = 0, mouseY = 0;
  let targetX = 0, targetY = 0;
  const windowHalfX = window.innerWidth / 2;
  const windowHalfY = window.innerHeight / 2;

  document.addEventListener('mousemove', (e) => {
    mouseX = (e.clientX - windowHalfX) * 0.0006;
    mouseY = (e.clientY - windowHalfY) * 0.0006;
  });

  // Try initializing Three.js 3D Constellation
  if (typeof THREE !== 'undefined') {
    initThreeConstellation();
  } else {
    initCanvas2DFallback();
  }

  function initThreeConstellation() {
    try {
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 1, 2000);
      camera.position.z = 600;

      const renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setSize(window.innerWidth, window.innerHeight);

      const particleCount = window.innerWidth < 768 ? 70 : 130;
      const maxDistance = window.innerWidth < 768 ? 120 : 150;
      const positions = new Float32Array(particleCount * 3);
      const velocities = [];

      const range = 700;
      for (let i = 0; i < particleCount; i++) {
        positions[i * 3] = (Math.random() - 0.5) * range * 1.6;
        positions[i * 3 + 1] = (Math.random() - 0.5) * range;
        positions[i * 3 + 2] = (Math.random() - 0.5) * range;

        velocities.push({
          x: (Math.random() - 0.5) * 0.45,
          y: (Math.random() - 0.5) * 0.45,
          z: (Math.random() - 0.5) * 0.45
        });
      }

      // 1. Points Geometry
      const pointGeometry = new THREE.BufferGeometry();
      pointGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

      // Create glowing circular sprite
      const spriteCanvas = document.createElement('canvas');
      spriteCanvas.width = 32;
      spriteCanvas.height = 32;
      const ctx = spriteCanvas.getContext('2d');
      const gradient = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
      gradient.addColorStop(0, 'rgba(56, 189, 248, 1)');
      gradient.addColorStop(0.3, 'rgba(56, 189, 248, 0.7)');
      gradient.addColorStop(0.8, 'rgba(14, 165, 233, 0.15)');
      gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, 32, 32);

      const pointTexture = new THREE.CanvasTexture(spriteCanvas);
      const pointMaterial = new THREE.PointsMaterial({
        size: 9,
        map: pointTexture,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });

      const particleSystem = new THREE.Points(pointGeometry, pointMaterial);
      scene.add(particleSystem);

      // 2. Dynamic Connecting Lines
      const linePositions = new Float32Array(particleCount * particleCount * 6);
      const lineGeometry = new THREE.BufferGeometry();
      lineGeometry.setAttribute('position', new THREE.BufferAttribute(linePositions, 3));

      const lineMaterial = new THREE.LineBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.22,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });

      const lineMesh = new THREE.LineSegments(lineGeometry, lineMaterial);
      scene.add(lineMesh);

      window.addEventListener('resize', () => {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
      });

      function animate() {
        requestAnimationFrame(animate);

        // Smooth camera drift based on mouse
        targetX += (mouseX - targetX) * 0.05;
        targetY += (mouseY - targetY) * 0.05;
        camera.position.x += (targetX * 250 - camera.position.x) * 0.05;
        camera.position.y += (-targetY * 250 - camera.position.y) * 0.05;
        camera.lookAt(scene.position);

        // Slow automatic rotation
        particleSystem.rotation.y += 0.0006;
        lineMesh.rotation.y += 0.0006;

        // Update positions
        let lineIdx = 0;
        const pos = pointGeometry.attributes.position.array;

        for (let i = 0; i < particleCount; i++) {
          pos[i * 3] += velocities[i].x;
          pos[i * 3 + 1] += velocities[i].y;
          pos[i * 3 + 2] += velocities[i].z;

          // Boundary bouncing
          if (pos[i * 3] < -range * 0.9 || pos[i * 3] > range * 0.9) velocities[i].x *= -1;
          if (pos[i * 3 + 1] < -range * 0.55 || pos[i * 3 + 1] > range * 0.55) velocities[i].y *= -1;
          if (pos[i * 3 + 2] < -range * 0.55 || pos[i * 3 + 2] > range * 0.55) velocities[i].z *= -1;

          // Connect to nearby points
          for (let j = i + 1; j < particleCount; j++) {
            const dx = pos[i * 3] - pos[j * 3];
            const dy = pos[i * 3 + 1] - pos[j * 3 + 1];
            const dz = pos[i * 3 + 2] - pos[j * 3 + 2];
            const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);

            if (dist < maxDistance) {
              linePositions[lineIdx++] = pos[i * 3];
              linePositions[lineIdx++] = pos[i * 3 + 1];
              linePositions[lineIdx++] = pos[i * 3 + 2];

              linePositions[lineIdx++] = pos[j * 3];
              linePositions[lineIdx++] = pos[j * 3 + 1];
              linePositions[lineIdx++] = pos[j * 3 + 2];
            }
          }
        }

        pointGeometry.attributes.position.needsUpdate = true;
        lineGeometry.attributes.position.needsUpdate = true;
        lineGeometry.setDrawRange(0, lineIdx / 3);

        renderer.render(scene, camera);
      }

      animate();
    } catch (err) {
      console.warn('Three.js failed to initialize, falling back to 2D Canvas:', err);
      initCanvas2DFallback();
    }
  }

  function initCanvas2DFallback() {
    const ctx = canvas.getContext('2d');
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    window.addEventListener('resize', () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    });

    const particles = [];
    const count = window.innerWidth < 768 ? 45 : 85;

    for (let i = 0; i < count; i++) {
      particles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.5,
        vy: (Math.random() - 0.5) * 0.5,
        radius: Math.random() * 2 + 1.5
      });
    }

    function animate2D() {
      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;

        if (p.x < 0 || p.x > width) p.vx *= -1;
        if (p.y < 0 || p.y > height) p.vy *= -1;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = '#38bdf8';
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 8;
        ctx.fill();

        for (let j = i + 1; j < particles.length; j++) {
          const p2 = particles[j];
          const dx = p.x - p2.x;
          const dy = p.y - p2.y;
          const dist = Math.sqrt(dx * dx + dy * dy);

          if (dist < 130) {
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(p2.x, p2.y);
            ctx.strokeStyle = `rgba(56, 189, 248, ${0.2 * (1 - dist / 130)})`;
            ctx.lineWidth = 1;
            ctx.shadowBlur = 0;
            ctx.stroke();
          }
        }
      }

      requestAnimationFrame(animate2D);
    }
    animate2D();
  }


  /* ==========================================================================
     2. TYPEWRITER EFFECT FOR HERO SUBTITLE
     ========================================================================== */
  const typewriterEl = document.getElementById('typewriter-text');
  const roles = [
    'AI & Data Engineer',
    'LLM & Agentic RAG Engineer',
    'Multi-Agent Systems Engineer',
    'Machine Learning Specialist'
  ];

  let roleIdx = 0;
  let charIdx = 0;
  let isDeleting = false;
  let typeSpeed = 100;

  function typeRole() {
    const currentRole = roles[roleIdx];

    if (isDeleting) {
      typewriterEl.textContent = currentRole.substring(0, charIdx - 1);
      charIdx--;
      typeSpeed = 45;
    } else {
      typewriterEl.textContent = currentRole.substring(0, charIdx + 1);
      charIdx++;
      typeSpeed = 95;
    }

    if (!isDeleting && charIdx === currentRole.length) {
      isDeleting = true;
      typeSpeed = 1900; // Pause at end of word
    } else if (isDeleting && charIdx === 0) {
      isDeleting = false;
      roleIdx = (roleIdx + 1) % roles.length;
      typeSpeed = 350; // Pause before typing next word
    }

    setTimeout(typeRole, typeSpeed);
  }

  if (typewriterEl) {
    typeRole();
  }


  /* ==========================================================================
     3. STICKY NAVBAR & ACTIVE LINK TRACKING
     ========================================================================== */
  const navbar = document.getElementById('navbar');
  const navLinks = document.querySelectorAll('.nav-link');
  const sections = document.querySelectorAll('section[id]');

  window.addEventListener('scroll', () => {
    if (window.scrollY > 40) {
      navbar.classList.add('scrolled');
    } else {
      navbar.classList.remove('scrolled');
    }
  });

  const observerOptions = {
    root: null,
    rootMargin: '-25% 0px -55% 0px',
    threshold: 0
  };

  const navObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        const id = entry.target.getAttribute('id');
        navLinks.forEach((link) => {
          if (link.getAttribute('href') === `#${id}`) {
            link.classList.add('active');
          } else {
            link.classList.remove('active');
          }
        });
      }
    });
  }, observerOptions);

  sections.forEach((section) => navObserver.observe(section));


  /* ==========================================================================
     4. MOBILE MENU (HAMBURGER)
     ========================================================================== */
  const hamburger = document.getElementById('hamburger');
  const navLinksMenu = document.getElementById('nav-links');

  if (hamburger && navLinksMenu) {
    hamburger.addEventListener('click', () => {
      navLinksMenu.classList.toggle('open');
      hamburger.classList.toggle('active');
    });

    document.querySelectorAll('.nav-link').forEach((link) => {
      link.addEventListener('click', () => {
        navLinksMenu.classList.remove('open');
        hamburger.classList.remove('active');
      });
    });
  }


  /* ==========================================================================
     5. PROJECT CATEGORY FILTERING
     ========================================================================== */
  const filterBtns = document.querySelectorAll('.filter-btn');
  const projectCards = document.querySelectorAll('.project-card');

  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      filterBtns.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');

      const filter = btn.getAttribute('data-filter');

      projectCards.forEach((card) => {
        const category = card.getAttribute('data-category');
        if (filter === 'all' || category === filter) {
          card.classList.remove('hidden');
          card.style.opacity = '0';
          card.style.transform = 'translateY(15px)';
          setTimeout(() => {
            card.style.transition = 'opacity 0.4s ease, transform 0.4s ease';
            card.style.opacity = '1';
            card.style.transform = 'translateY(0)';
          }, 40);
        } else {
          card.classList.add('hidden');
        }
      });
    });
  });


  /* ==========================================================================
     6. FLOATING SCROLL TO TOP BUTTON
     ========================================================================== */
  const scrollTopBtn = document.getElementById('scrollTopBtn');

  if (scrollTopBtn) {
    window.addEventListener('scroll', () => {
      if (window.scrollY > 400) {
        scrollTopBtn.classList.add('visible');
      } else {
        scrollTopBtn.classList.remove('visible');
      }
    });

    scrollTopBtn.addEventListener('click', () => {
      window.scrollTo({
        top: 0,
        behavior: 'smooth'
      });
    });
  }


  /* ==========================================================================
     7. PROJECT STORY MODAL POPUP
     ========================================================================== */
  const projectStories = {
    token: {
      title: 'Token Efficient: Multi-Agent LLM System',
      category: 'Multi-Agent Systems & LLM Research',
      body: `
        <h4>The Challenge</h4>
        <p>Agents in a workflow often resend the same facts and reports at every step, which raises token cost. Summarizing can cut that cost, but it can also drop a constraint or change a number.</p>

        <h4>The Solution</h4>
        <p>A <strong>LangGraph</strong> workflow runs <strong>Llama 3</strong> locally with <strong>Ollama</strong>. Python compresses the context without using any LLM tokens, replaces some specialist calls with exact calculations, and validates each claim before the next agent sees it. The test case is choosing the cheapest eligible shipping quotation.</p>

        <h4>Results</h4>
        <ul>
          <li><strong>52% fewer tokens on average</strong> over six runs, from 43% to 57%.</li>
          <li><strong>18 of 18 decisions validated</strong> in that campaign.</li>
          <li><strong>147 automated tests</strong>, a FastAPI backend and a web dashboard to compare runs.</li>
        </ul>
        <img src="screenshots/real/token-tokens.jpg" alt="Token use by agent" loading="lazy" style="width: 100%; border-radius: 8px; margin-top: 0.6rem;"/>
      `,
      footer: `
        <a href="./rapport_last.pdf" target="_blank" rel="noopener noreferrer" class="btn btn-primary" style="padding: 0.5rem 1.2rem; font-size: 0.85rem;">View Report</a>
        <a href="https://github.com/abdelkaderelassali/Token-Efficient-Multi-Agent" target="_blank" rel="noopener noreferrer" class="btn btn-secondary" style="padding: 0.5rem 1.2rem; font-size: 0.85rem;">GitHub Repo ↗</a>
      `
    },

    retainiq: {
      title: 'RetainIQ: Churn Prediction Platform',
      category: 'Big Data & Machine Learning',
      body: `
        <h4>The Challenge</h4>
        <p>A retention team cannot call every customer. It needs to know who is likely to leave in the next 30 days, which action to take, and how to stay within budget.</p>

        <h4>The Solution</h4>
        <p>New rows flow from PostgreSQL through <strong>Debezium</strong> and <strong>Kafka</strong> to <strong>Spark</strong>, then into a <strong>Delta Lake</strong> lakehouse (Bronze, Silver, Gold) with 22 quality checks. Three Spark MLlib models are compared, <strong>Airflow</strong> runs the pipeline, <strong>MLflow</strong> tracks the models and <strong>Grafana</strong> monitors it.</p>

        <h4>Results</h4>
        <ul>
          <li><strong>ROC AUC of 0.84</strong> on the test period, measured on synthetic data.</li>
          <li><strong>10 million rows in 500 seconds</strong>, from Bronze to scores, on one machine.</li>
          <li><strong>5.5 seconds</strong> median delay from PostgreSQL to Bronze.</li>
          <li>React dashboard and a local AI assistant that answers in French.</li>
        </ul>
        <img src="screenshots/real/retainiq-decision.jpg" alt="RetainIQ decision center" loading="lazy" style="width: 100%; border-radius: 8px; margin-top: 0.6rem;"/>
      `,
      footer: `
        <a href="./rapport_retainiq.pdf" target="_blank" rel="noopener noreferrer" class="btn btn-primary" style="padding: 0.5rem 1.2rem; font-size: 0.85rem;">View Report</a>
        <a href="https://github.com/abdelkaderelassali/Retainiq" target="_blank" rel="noopener noreferrer" class="btn btn-secondary" style="padding: 0.5rem 1.2rem; font-size: 0.85rem;">GitHub Repo ↗</a>
      `
    },

    smartreco: {
      title: 'SmartReco: Recommendations & AI Shopping Assistant',
      category: 'Deep Learning & Recommendation Systems',
      body: `
        <h4>The Challenge</h4>
        <p>Shoppers struggle to find the right product in a large catalogue, and a new visitor has no history to base recommendations on.</p>

        <h4>The Solution</h4>
        <p>Similar products come from <strong>TF-IDF</strong>, personal picks from <strong>SVD</strong>, and a popularity score covers new visitors. <strong>ResNet50</strong> finds products from a photo. A local <strong>Qwen 2.5</strong> assistant searches, compares and adds to the cart through tool calls, so products and prices come from the database.</p>

        <h4>Results</h4>
        <ul>
          <li><strong>83% relevant results</strong> in the top 5 for image search, against 19% at random. A result counts as relevant when it is in the same category (94 images).</li>
          <li><strong>79% relevant results</strong> in the top 5 for similar products.</li>
          <li>React and Flask app with cart, orders and an admin area.</li>
        </ul>
        <img src="screenshots/real/smartreco-visual.jpg" alt="Image search results in SmartReco" loading="lazy" style="width: 100%; border-radius: 8px; margin-top: 0.6rem;"/>
      `,
      footer: `
        <a href="./rapport_smartreco_2026.pdf" target="_blank" rel="noopener noreferrer" class="btn btn-primary" style="padding: 0.5rem 1.2rem; font-size: 0.85rem;">View Report</a>
        <a href="https://github.com/abdelkaderelassali/Shop-Smarter-with-AI-Logic" target="_blank" rel="noopener noreferrer" class="btn btn-secondary" style="padding: 0.5rem 1.2rem; font-size: 0.85rem;">GitHub Repo ↗</a>
      `
    },

    autoinspect: {
      title: 'AutoInspect AI: Car Body Quality Control',
      category: 'Computer Vision & Explainable AI',
      body: `
        <h4>The Challenge</h4>
        <p>Checking car body parts by eye is tiring and subjective, and the size of a defect is hard to measure.</p>

        <h4>The Solution</h4>
        <p>A pre-trained <strong>YOLO</strong> segmentation model outlines each defect, and <strong>PatchCore</strong>, fitted on defect-free parts, flags anything unusual. <strong>Grad-CAM and LayerCAM</strong> heatmaps show what the model looked at. A rule engine then returns compliant, non-compliant or manual review.</p>

        <h4>Results</h4>
        <ul>
          <li><strong>1.4 to 2.7 seconds per image</strong> on CPU for the full pipeline.</li>
          <li><strong>18 of 18 automated tests</strong> passing.</li>
          <li>React dashboard with history, operator review and PDF inspection sheets.</li>
        </ul>
        <img src="screenshots/real/autoinspect-dashboard.jpg" alt="AutoInspect AI quality dashboard" loading="lazy" style="width: 100%; border-radius: 8px; margin-top: 0.6rem;"/>
      `,
      footer: `
        <a href="./rapport_autoinspect.pdf" target="_blank" rel="noopener noreferrer" class="btn btn-primary" style="padding: 0.5rem 1.2rem; font-size: 0.85rem;">View Report</a>
        <a href="https://github.com/abdelkaderelassali/autoinspect-ai-" target="_blank" rel="noopener noreferrer" class="btn btn-secondary" style="padding: 0.5rem 1.2rem; font-size: 0.85rem;">GitHub Repo ↗</a>
      `
    },

    pitchvision: {
      title: 'PitchVision: Football Video Analysis',
      category: 'Computer Vision & Video Tracking',
      body: `
        <h4>The Challenge</h4>
        <p>Amateur clubs film their matches but get no measurements from the video. Professional tracking systems need several cameras and a large budget.</p>

        <h4>The Solution</h4>
        <p>Pre-trained <strong>YOLO</strong> models and <strong>ByteTrack</strong> follow the players and the ball. A <strong>homography</strong> converts pixels into metres on the pitch, and classic image processing refines the pitch lines, camera motion and ball position.</p>

        <h4>Results</h4>
        <ul>
          <li>Distance, top speed and sprints for each player, plus formations and passes.</li>
          <li>2D and 3D replay with an offside line drawn on the video.</li>
          <li><strong>39 automated tests</strong> passing.</li>
        </ul>
        <img src="screenshots/real/pitchvision-tactics.jpg" alt="PitchVision tactics page" loading="lazy" style="width: 100%; border-radius: 8px; margin-top: 0.6rem;"/>
      `,
      footer: `
        <a href="./rapport_pitchvision.pdf" target="_blank" rel="noopener noreferrer" class="btn btn-primary" style="padding: 0.5rem 1.2rem; font-size: 0.85rem;">View Report</a>
      `
    },

    logistics: {
      title: 'Smart Logistics: Multi-Agent Assistant',
      category: 'Multi-Agent Systems & RAG',
      body: `
        <h4>The Challenge</h4>
        <p>Planning a delivery means combining truck capacity, maintenance, road rules and city access hours, often spread across internal documents.</p>

        <h4>The Solution</h4>
        <p><strong>LangGraph</strong> runs four agents in sequence. A RAG pipeline with <strong>LlamaIndex</strong> and <strong>ChromaDB</strong> gives them the relevant internal rules.</p>

        <h4>Results</h4>
        <ul>
          <li><strong>Four agents</strong>: research, analysis, validation and writing.</li>
          <li>React and Leaflet map with estimated distance, time, fuel and toll cost.</li>
          <li>FastAPI backend with Groq for LLM inference.</li>
        </ul>
      `,
      footer: `
        <a href="https://github.com/abdelkaderelassali/logistics-ai" target="_blank" rel="noopener noreferrer" class="btn btn-secondary" style="padding: 0.5rem 1.2rem; font-size: 0.85rem;">GitHub Repo ↗</a>
      `
    },

    press: {
      title: 'NewsLake: Press Data Pipeline',
      category: 'Big Data & Streaming ETL',
      body: `
        <h4>The Challenge</h4>
        <p>News sites publish far too many articles to follow by hand, in different formats and languages.</p>

        <h4>The Solution</h4>
        <p>Python scrapers send articles from sources such as Hespress and BBC News to <strong>Kafka</strong>. <strong>Airflow</strong> runs the hourly pipeline that cleans the data in <strong>MinIO</strong> and loads it into <strong>PostgreSQL</strong> for <strong>Metabase</strong> dashboards.</p>

        <h4>Results</h4>
        <ul>
          <li>Three quality gates: title, date and content length. Rejected articles are kept apart, not lost.</li>
          <li>Dashboards for trending topics, top keywords and articles per source.</li>
          <li>The whole platform runs with Docker Compose.</li>
        </ul>
        <img src="screenshots/real/newslake-airflow.jpg" alt="NewsLake pipeline in Airflow" loading="lazy" style="width: 100%; border-radius: 8px; margin-top: 0.6rem;"/>
      `,
      footer: `
        <a href="./presentation_press_bigdata.pdf" target="_blank" rel="noopener noreferrer" class="btn btn-primary" style="padding: 0.5rem 1.2rem; font-size: 0.85rem;">View Slides</a>
        <a href="https://github.com/abdelkaderelassali/project_archi" target="_blank" rel="noopener noreferrer" class="btn btn-secondary" style="padding: 0.5rem 1.2rem; font-size: 0.85rem;">GitHub Repo ↗</a>
      `
    },

    moodle: {
      title: 'Moodle Learning Platform',
      category: 'Deployment · 1st Prize Winner',
      body: `
        <h4>The Challenge</h4>
        <p>The EMSI Summer Internship Competition ran from July to September 2025. The project was to put an online learning platform in place.</p>

        <h4>The Solution</h4>
        <p>Deployed and configured <strong>Moodle</strong> to manage online courses.</p>

        <h4>Results</h4>
        <ul>
          <li><strong>1st Prize</strong> at the EMSI Summer Internship Competition.</li>
        </ul>
      `,
      footer: `
      `
    }
  };

  const storyModal = document.getElementById('storyModal');
  const modalCloseBtn = document.getElementById('modalCloseBtn');
  const modalTitle = document.getElementById('modalTitle');
  const modalCategory = document.getElementById('modalCategory');
  const modalBody = document.getElementById('modalBody');
  const modalFooter = document.getElementById('modalFooter');

  function openStoryModal(projectId) {
    const data = projectStories[projectId];
    if (!data) return;

    modalTitle.textContent = data.title;
    modalCategory.textContent = data.category;
    modalBody.innerHTML = data.body;
    modalFooter.innerHTML = data.footer;

    storyModal.classList.add('active');
    storyModal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  function closeStoryModal() {
    storyModal.classList.remove('active');
    storyModal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  document.querySelectorAll('.btn-story').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const proj = btn.getAttribute('data-project');
      openStoryModal(proj);
    });
  });

  if (modalCloseBtn) {
    modalCloseBtn.addEventListener('click', closeStoryModal);
  }

  if (storyModal) {
    storyModal.addEventListener('click', (e) => {
      if (e.target === storyModal) {
        closeStoryModal();
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && storyModal.classList.contains('active')) {
        closeStoryModal();
      }
    });
  }

});
