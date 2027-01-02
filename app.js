
/* =========================================================
   KONFIGURASI SUPABASE
   Gunakan anon/publishable key, jangan gunakan service_role.
========================================================= */

const SUPABASE_URL = "https://ukbmzgrpwvtouvcucimb.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_qO1Z2AX8QPqa_4kdNz7F_g_NSDrXQ8g";

const configured =
  SUPABASE_URL.startsWith("https://") &&
  !SUPABASE_URL.includes("ISI_");

const db = configured
  ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  : null;


/* =========================================================
   DATA UTAMA
========================================================= */

let currentUser = null;
let members = [];
let branches = [];
let events = [];
let photos = [];
let spouseLinks = [];

const $ = s => document.querySelector(s);

const escapeHTML = s =>
  String(s ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[c]));

const dateText = d =>
  d
    ? new Date(d + "T00:00:00").toLocaleDateString("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric"
      })
    : "Tanggal belum diisi";


/* =========================================================
   NAVIGASI
========================================================= */

function go(view) {
  document.querySelectorAll(".view").forEach(x =>
    x.classList.toggle("active", x.id === "view-" + view)
  );

  document.querySelectorAll(".nav-link").forEach(x =>
    x.classList.toggle("active", x.dataset.view === view)
  );

  window.scrollTo({ top: 0, behavior: "smooth" });
}

document.querySelectorAll("[data-view]").forEach(b =>
  b.addEventListener("click", () => go(b.dataset.view))
);

document.querySelectorAll("[data-go]").forEach(b =>
  b.addEventListener("click", () => go(b.dataset.go))
);


/* =========================================================
   DATA CONTOH
========================================================= */

function demoData() {
  members = [
    {
      id: "demo1",
      full_name: "Contoh Leluhur",
      nickname: "",
      birth_date: null,
      death_date: null,
      life_status: "unknown",
      branch_id: "demo",
      biography: "Profil contoh. Ganti dengan data keluarga Anda.",
      photo_url: null,
      father_id: null,
      mother_id: null
    },
    {
      id: "demo2",
      full_name: "Contoh Anggota",
      nickname: "",
      birth_date: null,
      death_date: null,
      life_status: "living",
      branch_id: "demo",
      biography: "Tambahkan cerita kehidupan, pekerjaan, pendidikan, dan kenangan.",
      photo_url: null,
      father_id: "demo1",
      mother_id: null
    }
  ];

  branches = [{ id: "demo", name: "Cabang contoh" }];
  events = [];
  photos = [];
  spouseLinks = [];
}


/* =========================================================
   MEMUAT DATA SUPABASE
========================================================= */

async function loadData() {
  if (!db) {
    demoData();
    renderAll();
    return;
  }

  const [m, b, e, p, s] = await Promise.all([
    db.from("members").select("*").order("full_name"),
    db.from("branches").select("*").order("name"),
    db.from("events").select("*").order("event_date", { ascending: false }),
    db.from("gallery").select("*").order("created_at", { ascending: false }),
    db.from("spouse_links").select("*").order("marriage_order")
  ]);

  if (m.error || b.error || e.error || p.error || s.error) {
    console.error(m.error || b.error || e.error || p.error || s.error);
    showNotice("Gagal mengambil data keluarga.");
    return;
  }

  members = m.data || [];
  branches = b.data || [];
  events = e.data || [];
  photos = p.data || [];
  spouseLinks = s.data || [];

  renderAll();
}


/* =========================================================
   MENAMPILKAN SELURUH DATA
========================================================= */

function renderAll() {
  $("#stats").innerHTML = `
    <div class="stat">
      <strong>${members.length}</strong>
      <span>Anggota tercatat</span>
    </div>
    <div class="stat">
      <strong>${branches.length}</strong>
      <span>Cabang keluarga</span>
    </div>
    <div class="stat">
      <strong>${events.length}</strong>
      <span>Dokumentasi event</span>
    </div>
  `;

  $("#member-grid").innerHTML = members.map(m => `
    <article class="member-card">
      <div class="avatar">
        ${
          m.photo_url
            ? `<img class="avatar" src="${escapeHTML(m.photo_url)}" alt="">`
            : "♙"
        }
      </div>

      <div>
        <h3>${escapeHTML(m.full_name)}</h3>

        <p>
          ${
            m.birth_date
              ? dateText(m.birth_date)
              : (m.birth_year || "Tahun lahir belum diisi")
          }
          ${
            m.death_date
              ? dateText(m.death_date)
              : (m.death_year || "")
          }
        </p>

        <p>
          ${escapeHTML(
            branches.find(b => b.id === m.branch_id)?.name ||
            "Cabang belum ditentukan"
          )}
        </p>

        ${
          currentUser
            ? `
              <div class="form-actions">
                <button
                  type="button"
                  class="outline-btn"
                  data-edit-member="${escapeHTML(m.id)}"
                >Edit</button>

                <button
                  type="button"
                  class="outline-btn"
                  data-delete-member="${escapeHTML(m.id)}"
                >Hapus</button>
              </div>
            `
            : ""
        }
      </div>
    </article>
  `).join("") ||
    '<div class="empty-state">Belum ada anggota yang ditambahkan.</div>';

  const opts = branches.map(b => `
    <option value="${escapeHTML(b.id)}">
      ${escapeHTML(b.name)}
    </option>
  `).join("");

  $("#branch-filter").innerHTML =
    '<option value="">Semua cabang</option>' + opts;

  $("#tree-branch").innerHTML =
    '<option value="">Pilih cabang keluarga</option>' + opts;

  $("#event-list").innerHTML = events.map(e => `
    <article class="event-card">
      <div class="event-date">${dateText(e.event_date)}</div>
      <h3>${escapeHTML(e.title)}</h3>
      <p>${escapeHTML(e.location || "Lokasi belum ditentukan")}</p>
      <p>${escapeHTML(e.description || "")}</p>
    </article>
  `).join("") ||
    '<div class="empty-state">Belum ada event keluarga.</div>';

  $("#gallery-grid").innerHTML = photos.map(p => `
    <div class="gallery-item">
      ${
        p.image_url
          ? `<img src="${escapeHTML(p.image_url)}" alt="">`
          : ""
      }
      <span>${escapeHTML(p.caption || "Kenangan keluarga")}</span>
    </div>
  `).join("") ||
    '<div class="empty-state">Belum ada foto di galeri.</div>';

  renderTree();
}


/* =========================================================
   BAGAN SILSILAH KELUARGA
========================================================= */


function renderTree() {
  const id = $("#tree-branch").value;
  const area = $("#tree-area");

  if (!id) {
    area.innerHTML = '<div class="empty-state">Pilih cabang keluarga.</div>';
    return;
  }

  const list = members.filter(m => m.branch_id === id);

  if (!list.length) {
    area.innerHTML = '<div class="empty-state">Belum ada anggota.</div>';
    return;
  }

  const ids = new Set(list.map(m => m.id));
  const parent = new Map(list.map(m => [m.id, m.id]));

  function find(x) {
    while (parent.get(x) !== x) {
      x = parent.get(x);
    }
    return x;
  }

  const links = spouseLinks
    .filter(s => ids.has(s.husband_id) && ids.has(s.wife_id))
    .sort((a, b) =>
      (a.marriage_order || 1) - (b.marriage_order || 1)
    );

  // Satukan pasangan dalam satu kelompok keluarga.
  for (const s of links) {
    const a = find(s.husband_id);
    const b = find(s.wife_id);

    if (a !== b) {
      parent.set(b, a);
    }
  }

  const groups = new Map();

  for (const m of list) {
    const key = find(m.id);

    if (!groups.has(key)) {
      groups.set(key, {
        people: [],
        parents: new Set(),
        children: new Set()
      });
    }

    groups.get(key).people.push(m);
  }

  // Hubungan orang tua untuk menentukan kedalaman generasi.
  for (const m of list) {
    const child = find(m.id);

    for (const p of [m.father_id, m.mother_id]) {
      if (!p || !ids.has(p)) continue;

      const elder = find(p);

      if (elder !== child) {
        groups.get(elder).children.add(child);
        groups.get(child).parents.add(elder);
      }
    }
  }

  // Menentukan kedalaman generasi.
  const depthCache = new Map();

  function getDepth(key, path = new Set()) {
    if (depthCache.has(key)) return depthCache.get(key);
    if (path.has(key)) return 0;

    const nextPath = new Set(path);
    nextPath.add(key);

    let depth = 0;

    for (const p of groups.get(key).parents) {
      depth = Math.max(depth, getDepth(p, nextPath) + 1);
    }

    depthCache.set(key, depth);
    return depth;
  }

  // Urutan berdasarkan tahun/tanggal lahir.
  function birthOrder(key) {
    const people = groups.get(key).people;

    const dates = people
      .map(m =>
        m.birth_date ||
        (m.birth_year ? `${m.birth_year}-01-01` : "")
      )
      .filter(Boolean)
      .sort();

    return dates[0] || "9999-12-31";
  }

  // Membentuk kelompok generasi.
  const generations = new Map();

  for (const key of groups.keys()) {
    const depth = getDepth(key);

    if (!generations.has(depth)) {
      generations.set(depth, []);
    }

    generations.get(depth).push(key);
  }

  
  const depths = [...generations.keys()].sort((a, b) => a - b);

  // Urutkan cabang berdasarkan posisi orang tua sebenarnya.
  for (let i = 0; i < depths.length; i++) {
    const keys = generations.get(depths[i]);

    if (i === 0) {
      keys.sort((a, b) =>
        birthOrder(a).localeCompare(birthOrder(b))
      );
      continue;
    }

    const positions = new Map();
    let position = 0;

    // Catat posisi setiap orang, bukan kelompok keluarga.
    for (let j = 0; j < i; j++) {
      for (const key of generations.get(depths[j])) {
        for (const person of orderedPeople(key)) {
          positions.set(person.id, position++);
        }
        position += 0.5;
      }
    }

    function familyPosition(key) {
      const candidates = groups.get(key).people
        .map(m => {
          const parents = [
            positions.get(m.father_id),
            positions.get(m.mother_id)
          ].filter(p => p !== undefined);

          if (!parents.length) return null;

          return parents.reduce((a, b) => a + b, 0)
            / parents.length;
        })
        .filter(p => p !== null);

      return candidates.length
        ? Math.min(...candidates)
        : Number.MAX_SAFE_INTEGER;
    }

    keys.sort((a, b) =>
      familyPosition(a) - familyPosition(b) ||
      birthOrder(a).localeCompare(birthOrder(b))
    );
  }

  // Urutan anggota: suami, lalu istri sesuai urutan pernikahan.
  function orderedPeople(key) {
    const people = groups.get(key).people;
    const result = [];
    const used = new Set();

    const husbands = links.filter(s =>
      people.some(m => m.id === s.husband_id)
    );

    for (const s of husbands) {
      for (const personId of [s.husband_id, s.wife_id]) {
        const person = people.find(m => m.id === personId);

        if (person && !used.has(person.id)) {
          result.push(person);
          used.add(person.id);
        }
      }
    }

    for (const m of people) {
      if (!used.has(m.id)) {
        result.push(m);
      }
    }

    return result;
  }

  // Menampilkan tahun lahir dan meninggal.
  function yearText(m) {
    const birth = m.birth_date
      ? m.birth_date.slice(0, 4)
      : m.birth_year || "";

    const death = m.death_date
      ? m.death_date.slice(0, 4)
      : m.death_year || "";

    if (birth && death) return `${birth} – ${death}`;
    if (birth) return `${birth} –`;
    if (death) return `– ${death}`;

    return "";
  }

  // Kotak setiap anggota keluarga.
  function node(m) {
    return `
      <div class="tree-node" data-person-id="${escapeHTML(m.id)}">
        <b>${escapeHTML(m.full_name)}</b>
        <small>${escapeHTML(yearText(m))}</small>
      </div>
    `;
  }

  // Kotak satu keluarga.
  function drawFamily(key) {
    const people = orderedPeople(key);

    return `
      <div class="family-group" data-family-id="${escapeHTML(key)}">
        <div class="family-people">
          ${people.map(node).join("")}
        </div>
      </div>
    `;
  }

  // Membuat tampilan generasi.
  let html = `
    <div class="tree-canvas">
      <div class="tree-generations">
  `;

  for (const depth of depths) {
    const keys = generations.get(depth);

    html += `
      <div class="tree-level" data-depth="${depth}">
        ${keys.map(drawFamily).join("")}
      </div>
    `;
  }

  html += `
      </div>
      <svg class="tree-lines" aria-hidden="true"></svg>
    </div>
  `;

  area.innerHTML = html;

  // Menggambar garis berdasarkan posisi kotak sebenarnya.
  
  function drawLines() {
    const canvas = area.querySelector(".tree-canvas");
    const svg = area.querySelector(".tree-lines");

    if (!canvas || !svg) return;

    const rect = canvas.getBoundingClientRect();
    const width = canvas.scrollWidth;
    const height = canvas.scrollHeight;

    svg.setAttribute("width", width);
    svg.setAttribute("height", height);
    svg.setAttribute("viewBox", `0 0 ${width} ${height}`);

    function position(el) {
      const r = el.getBoundingClientRect();

      return {
        x: r.left - rect.left + r.width / 2,
        left: r.left - rect.left,
        right: r.right - rect.left,
        top: r.top - rect.top,
        bottom: r.bottom - rect.top,
        y: r.top - rect.top + r.height / 2
      };
    }

    const personNodes = new Map();
    const familyNodes = new Map();

    canvas.querySelectorAll(".tree-node").forEach(el => {
      personNodes.set(el.dataset.personId, el);
    });

    canvas.querySelectorAll(".family-group").forEach(el => {
      familyNodes.set(el.dataset.familyId, el);
    });

    const paths = [];

    function addPath(d, className) {
      paths.push(
        `<path d="${d}" class="${className}"/>`
      );
    }

    // Garis pasangan.
    for (const s of links) {
      const husband = personNodes.get(s.husband_id);
      const wife = personNodes.get(s.wife_id);

      if (!husband || !wife) continue;

      const a = position(husband);
      const b = position(wife);

      if (a.x < b.x) {
        addPath(
          `M ${a.right} ${a.y} H ${b.left}`,
          "line-spouse"
        );
      } else {
        addPath(
          `M ${b.right} ${b.y} H ${a.left}`,
          "line-spouse"
        );
      }
    }

    // Kelompok saudara berdasarkan ayah dan ibu.
    const siblingGroups = new Map();

    for (const child of list) {
      const fatherId = child.father_id || "";
      const motherId = child.mother_id || "";

      if (!fatherId && !motherId) continue;

      const signature = JSON.stringify([
        fatherId,
        motherId
      ]);

      if (!siblingGroups.has(signature)) {
        siblingGroups.set(signature, {
          fatherId,
          motherId,
          children: []
        });
      }

      siblingGroups.get(signature).children.push(child);
    }

    const routes = [];

    for (const group of siblingGroups.values()) {
      const parents = [
        personNodes.get(group.fatherId),
        personNodes.get(group.motherId)
      ].filter(Boolean).map(position);

      if (!parents.length) continue;

      const children = group.children
        .map(child => personNodes.get(child.id))
        .filter(Boolean)
        .map(position);

      if (!children.length) continue;

      const parentX =
        parents.reduce((sum, p) => sum + p.x, 0) /
        parents.length;

      const parentY = Math.max(
        ...parents.map(p => p.bottom)
      );

      const childTop = Math.min(
        ...children.map(c => c.top)
      );

      const left = Math.min(
        parentX,
        ...children.map(c => c.x)
      );

      const right = Math.max(
        parentX,
        ...children.map(c => c.x)
      );

      routes.push({
        parentX,
        parentY,
        childTop,
        left,
        right,
        children,
        lane: 0
      });
    }

    // Pisahkan jalur mendatar yang bertumpuk.
    routes.sort((a, b) =>
      a.parentY - b.parentY || a.left - b.left
    );

    const assigned = [];

    for (const route of routes) {
      let lane = 0;

      while (
        assigned.some(other =>
          other.parentY === route.parentY &&
          other.lane === lane &&
          route.left <= other.right + 12 &&
          route.right >= other.left - 12
        )
      ) {
        lane++;
      }

      route.lane = lane;
      assigned.push(route);
    }

    // Gambar jalur setiap pasangan orang tua.
    for (const route of routes) {
      const {
        parentX,
        parentY,
        childTop,
        left,
        right,
        children,
        lane
      } = route;

      const available = childTop - parentY;

      if (available <= 0) continue;

      const branchY =
        parentY + available * 0.25 +
        Math.min(lane * 10, available * 0.5);

      addPath(
        `M ${parentX} ${parentY}
         V ${branchY}
         M ${left} ${branchY}
         H ${right}`,
        "line-parent"
      );

      for (const child of children) {
        addPath(
          `M ${child.x} ${branchY}
           V ${child.top}`,
          "line-parent"
        );
      }
    }

    svg.innerHTML = paths.join("");
  }

  requestAnimationFrame(() => {
    drawLines();
    requestAnimationFrame(drawLines);
  });

  if (window.treeResizeObserver) {
    window.treeResizeObserver.disconnect();
  }

  window.treeResizeObserver = new ResizeObserver(drawLines);
  window.treeResizeObserver.observe(area);

  if (window.treeResizeHandler) {
    window.removeEventListener("resize", window.treeResizeHandler);
  }

  window.treeResizeHandler = drawLines;
  window.addEventListener("resize", window.treeResizeHandler);
}

/* =========================================================
   FILTER DAN PEMBERITAHUAN
========================================================= */

$("#tree-branch").addEventListener("change", renderTree);

$("#member-search").addEventListener("input", e => {
  const q = e.target.value.toLowerCase();

  document.querySelectorAll(".member-card").forEach(c => {
    c.style.display =
      c.textContent.toLowerCase().includes(q) ? "" : "none";
  });
});

$("#branch-filter").addEventListener("change", e => {
  const id = e.target.value;

  document.querySelectorAll(".member-card").forEach((c, i) => {
    c.style.display =
      !id || members[i]?.branch_id === id ? "" : "none";
  });
});

function showNotice(msg) {
  console.info(msg);
}


/* =========================================================
   MODAL DAN ADMIN
========================================================= */

function openModal(title, html) {
  $("#modal-title").textContent = title;
  $("#modal-content").innerHTML = html;
  $("#modal").showModal();
}

function requireAdmin() {
  if (!currentUser) {
    $("#auth-modal").showModal();
    return false;
  }

  return true;
}

$("#admin-button").addEventListener("click", async () => {
  if (currentUser) {
    if (confirm("Keluar dari akun admin?")) {
      await db.auth.signOut();
      currentUser = null;
      document.body.classList.remove("is-admin");
      $("#admin-button").textContent = "Masuk Admin";
    }
  } else {
    $("#auth-modal").showModal();
  }
});

$("#cancel-login").addEventListener("click", () =>
  $("#auth-modal").close()
);

$("#login-form").addEventListener("submit", async e => {
  e.preventDefault();

  if (!db) {
    $("#login-message").textContent =
      "Hubungkan Supabase terlebih dahulu. Lihat README.";
    return;
  }

  const { data, error } = await db.auth.signInWithPassword({
    email: $("#login-email").value,
    password: $("#login-password").value
  });

  if (error) {
    $("#login-message").textContent = error.message;
    return;
  }

  currentUser = data.user;
  document.body.classList.add("is-admin");
  $("#admin-button").textContent = "Keluar Admin";
  $("#auth-modal").close();

  await loadData();
});

async function refreshSession() {
  if (!db) return;

  const { data } = await db.auth.getSession();
  currentUser = data.session?.user || null;

  if (currentUser) {
    document.body.classList.add("is-admin");
    $("#admin-button").textContent = "Keluar Admin";
  }
}


/* =========================================================
   FORM ANGGOTA KELUARGA
========================================================= */

function memberForm(memberId = null) {
  if (!requireAdmin()) return;

  const m = memberId
    ? members.find(x => x.id === memberId)
    : null;

  if (memberId && !m) return;

  const options = selectedId => members.map(x => `
    <option value="${escapeHTML(x.id)}"
      ${x.id === selectedId ? "selected" : ""}>
      ${escapeHTML(x.full_name)}
    </option>
  `).join("");

  openModal(m ? "Edit anggota" : "Tambah anggota", `
    <form id="member-form" class="data-form">

      <label>Nama lengkap *
        <input
          name="full_name"
          required
          value="${escapeHTML(m?.full_name || "")}"
        >
      </label>

      <div class="form-row">
        <label>Nama panggilan
          <input
            name="nickname"
            value="${escapeHTML(m?.nickname || "")}"
          >
        </label>

        <label>Status kehidupan
          <select name="life_status">
            <option value="living"
              ${m?.life_status === "living" ? "selected" : ""}>
              Masih hidup
            </option>

            <option value="deceased"
              ${m?.life_status === "deceased" ? "selected" : ""}>
              Sudah meninggal
            </option>

            <option value="unknown"
              ${!m || m.life_status === "unknown" ? "selected" : ""}>
              Belum diketahui
            </option>
          </select>
        </label>
      </div>

      <div class="form-row">
        <label>Tahun lahir saja
          <input
            type="number"
            name="birth_year"
            min="1000"
            max="2100"
            placeholder="Contoh: 1945"
            value="${m?.birth_year || ""}"
          >
        </label>

        <label>Tahun meninggal saja
          <input
            type="number"
            name="death_year"
            min="1000"
            max="2100"
            placeholder="Contoh: 2010"
            value="${m?.death_year || ""}"
          >
        </label>
      </div>

      <div class="form-row">
        <label>Tempat lahir
          <input
            name="birth_place"
            value="${escapeHTML(m?.birth_place || "")}"
          >
        </label>

        <label>Tanggal lahir
          <input
            type="date"
            name="birth_date"
            value="${m?.birth_date || ""}"
          >
        </label>
      </div>

      <div class="form-row">
        <label>Tanggal meninggal
          <input
            type="date"
            name="death_date"
            value="${m?.death_date || ""}"
          >
        </label>

        <label>Cabang keluarga
          <select name="branch_id">
            ${branches.map(b => `
              <option value="${escapeHTML(b.id)}"
                ${b.id === m?.branch_id ? "selected" : ""}>
                ${escapeHTML(b.name)}
              </option>
            `).join("")}
          </select>
        </label>
      </div>

      <div class="form-row">
        <label>Ayah
          <select name="father_id">
            <option value="">Belum ditentukan</option>
            ${options(m?.father_id)}
          </select>
        </label>

        <label>Ibu
          <select name="mother_id">
            <option value="">Belum ditentukan</option>
            ${options(m?.mother_id)}
          </select>
        </label>
      </div>

      <label>Biografi / cerita kehidupan
        <textarea name="biography">${escapeHTML(m?.biography || "")}</textarea>
      </label>

      <label>Keterangan tambahan
        <textarea name="notes">${escapeHTML(m?.notes || "")}</textarea>
      </label>

      <label>Foto profil
        <input type="file" name="photo" accept="image/*">
      </label>

      <div class="form-actions">
        <button
          type="button"
          class="outline-btn"
          onclick="document.querySelector('#modal').close()"
        >Batal</button>

        <button class="primary-btn">
          ${m ? "Simpan perubahan" : "Simpan anggota"}
        </button>
      </div>

      <p class="form-message"></p>
    </form>
  `);

  const form = $("#member-form");

  const birthYear = form.elements.birth_year;
  const birthDate = form.elements.birth_date;
  const deathYear = form.elements.death_year;
  const deathDate = form.elements.death_date;

  function syncDates() {
    if (birthYear.value) {
      birthDate.value = "";
      birthDate.disabled = true;
    } else {
      birthDate.disabled = false;
    }

    if (deathYear.value) {
      deathDate.value = "";
      deathDate.disabled = true;
    } else {
      deathDate.disabled = false;
    }
  }

  birthYear.addEventListener("input", syncDates);
  deathYear.addEventListener("input", syncDates);

  syncDates();

  form.addEventListener("submit", saveMember);
  form.dataset.memberId = m?.id || "";
}


/* =========================================================
   MENYIMPAN ANGGOTA
========================================================= */

async function saveMember(e) {
  e.preventDefault();

  const f = e.currentTarget;
  const fd = new FormData(f);
  const photo = fd.get("photo");
  const memberId = f.dataset.memberId;

  let photo_url = memberId
    ? members.find(m => m.id === memberId)?.photo_url || null
    : null;

  if (photo?.size) {
    const path =
      `members/${crypto.randomUUID()}-${photo.name.replace(/[^a-zA-Z0-9.-]/g, "_")}`;

    const up = await db.storage
      .from("family-photos")
      .upload(path, photo);

    if (up.error) {
      f.querySelector(".form-message").textContent = up.error.message;
      return;
    }

    photo_url = db.storage
      .from("family-photos")
      .getPublicUrl(path).data.publicUrl;
  }

  const row = {
    full_name: fd.get("full_name"),
    nickname: fd.get("nickname"),
    life_status: fd.get("life_status"),
    birth_place: fd.get("birth_place"),
    birth_date: fd.get("birth_date") || null,
    death_date: fd.get("death_date") || null,
    birth_year: Number(fd.get("birth_year")) || null,
    death_year: Number(fd.get("death_year")) || null,
    branch_id: fd.get("branch_id") || null,
    father_id: fd.get("father_id") || null,
    mother_id: fd.get("mother_id") || null,
    biography: fd.get("biography"),
    notes: fd.get("notes"),
    photo_url
  };

  const result = memberId
    ? await db.from("members").update(row).eq("id", memberId)
    : await db.from("members").insert(row);

  if (result.error) {
    f.querySelector(".form-message").textContent = result.error.message;
    return;
  }

  $("#modal").close();
  await loadData();
}


/* =========================================================
   TOMBOL TAMBAH, EDIT, HAPUS ANGGOTA
========================================================= */

$("#add-member").addEventListener("click", () => memberForm());

$("#member-grid").addEventListener("click", async e => {
  const editButton = e.target.closest("[data-edit-member]");
  const deleteButton = e.target.closest("[data-delete-member]");

  if (editButton) {
    memberForm(editButton.dataset.editMember);
    return;
  }

  if (deleteButton) {
    if (!requireAdmin()) return;

    const id = deleteButton.dataset.deleteMember;
    const member = members.find(m => m.id === id);

    if (!member) return;

    const confirmed = confirm(
      `Yakin ingin menghapus anggota "${member.full_name}"?`
    );

    if (!confirmed) return;

    const { error } = await db
      .from("members")
      .delete()
      .eq("id", id);

    if (error) {
      alert("Gagal menghapus anggota: " + error.message);
      return;
    }

    alert("Anggota berhasil dihapus.");
    await loadData();
  }
});


/* =========================================================
   TAMBAH CABANG KELUARGA
========================================================= */

$("#add-branch").addEventListener("click", () => {
  if (!requireAdmin()) return;

  openModal("Tambah cabang keluarga", `
    <form id="branch-form" class="data-form">
      <label>Nama cabang *
        <input name="name" required placeholder="Contoh: Keturunan H. Ahmad">
      </label>

      <label>Keterangan
        <textarea name="description"></textarea>
      </label>

      <div class="form-actions">
        <button class="primary-btn">Simpan cabang</button>
      </div>

      <p class="form-message"></p>
    </form>
  `);

  $("#branch-form").addEventListener("submit", async e => {
    e.preventDefault();

    const fd = new FormData(e.currentTarget);

    const { error } = await db.from("branches").insert({
      name: fd.get("name"),
      description: fd.get("description")
    });

    if (error) {
      e.currentTarget.querySelector(".form-message").textContent =
        error.message;
      return;
    }

    $("#modal").close();
    await loadData();
  });
});


/* =========================================================
   TAMBAH EVENT KELUARGA
========================================================= */

$("#add-event").addEventListener("click", () => {
  if (!requireAdmin()) return;

  openModal("Tambah event keluarga", `
    <form id="event-form" class="data-form">
      <label>Nama acara *
        <input name="title" required>
      </label>

      <div class="form-row">
        <label>Tanggal
          <input type="date" name="event_date">
        </label>

        <label>Lokasi
          <input name="location">
        </label>
      </div>

      <label>Deskripsi
        <textarea name="description"></textarea>
      </label>

      <div class="form-actions">
        <button class="primary-btn">Simpan event</button>
      </div>

      <p class="form-message"></p>
    </form>
  `);

  $("#event-form").addEventListener("submit", async e => {
    e.preventDefault();

    const fd = new FormData(e.currentTarget);

    const { error } = await db.from("events").insert({
      title: fd.get("title"),
      event_date: fd.get("event_date") || null,
      location: fd.get("location"),
      description: fd.get("description")
    });

    if (error) {
      e.currentTarget.querySelector(".form-message").textContent =
        error.message;
      return;
    }

    $("#modal").close();
    await loadData();
  });
});


/* =========================================================
   TAMBAH FOTO GALERI
========================================================= */

$("#add-photo").addEventListener("click", () => {
  if (!requireAdmin()) return;

  openModal("Tambah foto galeri", `
    <form id="photo-form" class="data-form">
      <label>Keterangan foto
        <input name="caption">
      </label>

      <label>Foto *
        <input type="file" name="photo" accept="image/*" required>
      </label>

      <div class="form-actions">
        <button class="primary-btn">Unggah foto</button>
      </div>

      <p class="form-message"></p>
    </form>
  `);

  $("#photo-form").addEventListener("submit", async e => {
    e.preventDefault();

    const fd = new FormData(e.currentTarget);
    const file = fd.get("photo");

    const path =
      `gallery/${crypto.randomUUID()}-${file.name.replace(/[^a-zA-Z0-9.-]/g, "_")}`;

    const up = await db.storage
      .from("family-photos")
      .upload(path, file);

    if (up.error) {
      e.currentTarget.querySelector(".form-message").textContent =
        up.error.message;
      return;
    }

    const url = db.storage
      .from("family-photos")
      .getPublicUrl(path).data.publicUrl;

    const { error } = await db.from("gallery").insert({
      caption: fd.get("caption"),
      image_url: url
    });

    if (error) {
      e.currentTarget.querySelector(".form-message").textContent =
        error.message;
      return;
    }

    $("#modal").close();
    await loadData();
  });
});


/* =========================================================
   FORMULIR PERNIKAHAN DAN EDIT URUTAN ISTRI
========================================================= */

// Tombol tambah pernikahan.
const marriageButton = document.createElement("button");

marriageButton.type = "button";
marriageButton.className = "primary-btn";
marriageButton.textContent = "+ Tambah Pernikahan";

$("#add-member").insertAdjacentElement(
  "afterend",
  marriageButton
);

// Tombol edit urutan istri.
const editWifeOrderButton = document.createElement("button");

editWifeOrderButton.type = "button";
editWifeOrderButton.className = "outline-btn";
editWifeOrderButton.textContent = "⚙️ Edit Urutan Istri";

marriageButton.insertAdjacentElement(
  "afterend",
  editWifeOrderButton
);


/* =========================================================
   TAMBAH PERNIKAHAN
========================================================= */

marriageButton.addEventListener("click", () => {
  if (!requireAdmin()) return;

  const memberOptions = members.map(m => `
    <option value="${escapeHTML(m.id)}">
      ${escapeHTML(m.full_name)}
    </option>
  `).join("");

  openModal("Tambah Pernikahan", `
    <form id="marriage-form" class="data-form">

      <label>Nama Suami
        <select name="husband" id="husband-select" required>
          <option value="">Pilih suami</option>
          ${memberOptions}
        </select>
      </label>

      <label>Nama Istri
        <select name="wife" required>
          <option value="">Pilih istri</option>
          ${memberOptions}
        </select>
      </label>

      <div id="marriage-order-wrap" style="display:none;">
        <label>Urutan Pernikahan
          <input
            type="number"
            name="marriage_order"
            id="marriage-order"
            min="2"
            value="2"
          >
        </label>
      </div>

      <div class="form-actions">
        <button
          type="button"
          class="outline-btn"
          onclick="document.querySelector('#modal').close()"
        >Batal</button>

        <button type="submit" class="primary-btn">
          Simpan Pernikahan
        </button>
      </div>

      <p class="form-message"></p>
    </form>
  `);

  const husbandSelect = $("#husband-select");
  const orderWrap = $("#marriage-order-wrap");
  const orderInput = $("#marriage-order");

  husbandSelect.addEventListener("change", () => {
    const existingWives = spouseLinks.filter(
      s => s.husband_id === husbandSelect.value
    );

    if (existingWives.length === 0) {
      orderWrap.style.display = "none";
      orderInput.value = 1;
      orderInput.disabled = true;
    } else {
      orderWrap.style.display = "block";
      orderInput.disabled = false;

      orderInput.value =
        Math.max(
          ...existingWives.map(s =>
            Number(s.marriage_order) || 1
          )
        ) + 1;
    }
  });

  $("#marriage-form").addEventListener("submit", async e => {
    e.preventDefault();

    const form = e.currentTarget;
    const fd = new FormData(form);

    const husband = fd.get("husband");
    const wife = fd.get("wife");
    const message = form.querySelector(".form-message");

    if (husband === wife) {
      message.textContent =
        "Suami dan istri tidak boleh orang yang sama.";
      return;
    }

    const alreadyExists = spouseLinks.some(s =>
      s.husband_id === husband && s.wife_id === wife
    );

    if (alreadyExists) {
      message.textContent =
        "Hubungan pernikahan ini sudah tercatat.";
      return;
    }

    const [member_a, member_b] = [husband, wife].sort();

    const { error } = await db
      .from("spouse_links")
      .insert({
        member_a,
        member_b,
        husband_id: husband,
        wife_id: wife,
        marriage_order: Number(fd.get("marriage_order") || 1)
      });

    if (error) {
      message.textContent = error.message;
      return;
    }

    $("#modal").close();

    alert("Hubungan pernikahan berhasil disimpan.");

    await loadData();
  });
});


/* =========================================================
   EDIT URUTAN ISTRI
========================================================= */

editWifeOrderButton.addEventListener("click", () => {
  if (!requireAdmin()) return;

  const husbands = [
    ...new Set(spouseLinks.map(s => s.husband_id))
  ];

  if (!husbands.length) {
    alert("Belum ada data pernikahan.");
    return;
  }

  const husbandOptions = husbands.map(id => {
    const person = members.find(m => m.id === id);

    if (!person) return "";

    return `
      <option value="${escapeHTML(id)}">
        ${escapeHTML(person.full_name)}
      </option>
    `;
  }).join("");

  openModal("Edit Urutan Istri", `
    <form id="wife-order-form" class="data-form">

      <label>Pilih suami
        <select id="wife-order-husband" required>
          <option value="">Pilih nama suami</option>
          ${husbandOptions}
        </select>
      </label>

      <div id="wife-order-list">
        <p class="hint">
          Pilih nama suami untuk melihat daftar istrinya.
        </p>
      </div>

      <div class="form-actions">
        <button
          type="button"
          class="outline-btn"
          onclick="document.querySelector('#modal').close()"
        >Batal</button>

        <button type="submit" class="primary-btn">
          Simpan Urutan
        </button>
      </div>

      <p class="form-message"></p>
    </form>
  `);

  const husbandSelect = $("#wife-order-husband");
  const wifeList = $("#wife-order-list");
  const form = $("#wife-order-form");

  // Menampilkan daftar istri.
  husbandSelect.addEventListener("change", () => {
    const husbandId = husbandSelect.value;

    const wives = spouseLinks
      .filter(s => s.husband_id === husbandId)
      .sort((a, b) =>
        (a.marriage_order || 1) - (b.marriage_order || 1)
      );

    if (!wives.length) {
      wifeList.innerHTML =
        '<p class="hint">Belum ada istri tercatat.</p>';
      return;
    }

    wifeList.innerHTML = `
      <p class="hint">
        Atur nomor urutan setiap istri.
        Nomor harus berbeda dan dimulai dari 1.
      </p>

      ${wives.map(s => {
        const wife = members.find(m => m.id === s.wife_id);

        return `
          <label>
            ${escapeHTML(wife?.full_name || "Nama tidak ditemukan")}
            <input
              type="number"
              class="wife-order-input"
              data-wife-id="${escapeHTML(s.wife_id)}"
              min="1"
              step="1"
              required
              value="${Number(s.marriage_order) || 1}"
            >
          </label>
        `;
      }).join("")}
    `;
  });

  // Menyimpan urutan baru.
  form.addEventListener("submit", async e => {
    e.preventDefault();

    const husbandId = husbandSelect.value;
    const message = form.querySelector(".form-message");

    if (!husbandId) {
      message.textContent = "Pilih nama suami terlebih dahulu.";
      return;
    }

    const inputs = [
      ...form.querySelectorAll(".wife-order-input")
    ];

    if (!inputs.length) {
      message.textContent = "Daftar istri belum tersedia.";
      return;
    }

    const orders = inputs.map(input => ({
      wifeId: input.dataset.wifeId,
      order: Number(input.value)
    }));

    // Pastikan nomor urutan valid dan tidak sama.
    const numbers = orders.map(x => x.order);

    if (
      orders.some(x =>
        !Number.isInteger(x.order) || x.order < 1
      )
    ) {
      message.textContent =
        "Nomor urutan harus berupa bilangan bulat mulai dari 1.";
      return;
    }

    if (new Set(numbers).size !== numbers.length) {
      message.textContent =
        "Nomor urutan tidak boleh sama.";
      return;
    }

    // Simpan perubahan satu per satu.
    for (const item of orders) {
      const [member_a, member_b] = [
        husbandId,
        item.wifeId
      ].sort();

      const { error } = await db
        .from("spouse_links")
        .update({
          marriage_order: item.order
        })
        .eq("member_a", member_a)
        .eq("member_b", member_b);

      if (error) {
        message.textContent =
          "Gagal menyimpan urutan: " + error.message;
        return;
      }
    }

    $("#modal").close();

    alert("Urutan istri berhasil diperbarui.");

    await loadData();
  });
});

/* =========================================================
   MEMULAI APLIKASI
========================================================= */

(async () => {
  await refreshSession();
  await loadData();
})();
